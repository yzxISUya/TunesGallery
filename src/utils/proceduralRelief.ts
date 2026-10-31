import * as THREE from 'three';

function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;

  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uy = fy * fy * (3.0 - 2.0 * fy);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves = 4): number {
  let value = 0.0;
  let amplitude = 0.5;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * smoothNoise(x, y);
    x *= 2.02;
    y *= 2.03;
    amplitude *= 0.5;
  }
  return value;
}

export interface ReliefMaps {
  portraitNormalMap: THREE.DataTexture;
  wallNormalMap: THREE.DataTexture;
  heightMap: THREE.DataTexture;
  veinMap: THREE.DataTexture;
  aspect: number;
}

// Cache generated relief maps by imageUrl so switching artists horizontally is instant!
const reliefCache = new Map<string, Promise<ReliefMaps>>();

/**
 * Generates separate Wall Stone Maps and Portrait Relief Maps directly from the original portrait
 * at its native aspect ratio (zero artificial margins, zero stretching/compression, zero background matting).
 */
export function generatePortraitReliefMaps(
  imageUrl = '/images/eason-portrait.jpg',
  targetWidth = 1280
): Promise<ReliefMaps> {
  const cacheKey = `${imageUrl}|v6-native-cover`;
  const cached = reliefCache.get(cacheKey);
  if (cached) return cached;

  const promise = buildPortraitReliefMaps(imageUrl, targetWidth);
  reliefCache.set(cacheKey, promise);
  return promise;
}

async function buildPortraitReliefMaps(
  imageUrl: string,
  targetWidth: number
): Promise<ReliefMaps> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = (err) => reject(err);
    el.src = imageUrl;
  });

  // Preserve 100% of the uploaded image's native aspect ratio (zero stretch / squish)
  const nativeAspect =
    img.naturalWidth > 0 && img.naturalHeight > 0
      ? img.naturalWidth / img.naturalHeight
      : 16 / 9;
  const width = targetWidth;
  const height = Math.max(360, Math.round(width / nativeAspect));

  // Draw source portrait full-bleed (0 margins, 0 background matting)
  const workCanvas = document.createElement('canvas');
  workCanvas.width = width;
  workCanvas.height = height;
  const workCtx = workCanvas.getContext('2d')!;
  workCtx.drawImage(img, 0, 0, width, height);

  // 1. Fine-scale canvas (captures eyes, eyelashes, hair strands, lips, jewelry)
  const fineCanvas = document.createElement('canvas');
  fineCanvas.width = width;
  fineCanvas.height = height;
  const fineCtx = fineCanvas.getContext('2d')!;
  fineCtx.filter = 'blur(1.6px)';
  fineCtx.drawImage(workCanvas, 0, 0);
  const finePixels = fineCtx.getImageData(0, 0, width, height).data;

  // 2. Mid-scale canvas (captures facial bone structure, nose bridge, cheeks, drapery folds)
  const midCanvas = document.createElement('canvas');
  midCanvas.width = width;
  midCanvas.height = height;
  const midCtx = midCanvas.getContext('2d')!;
  midCtx.filter = 'blur(11px)';
  midCtx.drawImage(workCanvas, 0, 0);
  const midPixels = midCtx.getImageData(0, 0, width, height).data;

  // 3. Macro-scale canvas (broad sculptural volume)
  const macroCanvas = document.createElement('canvas');
  macroCanvas.width = width;
  macroCanvas.height = height;
  const macroCtx = macroCanvas.getContext('2d')!;
  macroCtx.filter = 'blur(28px)';
  macroCtx.drawImage(workCanvas, 0, 0);
  const macroPixels = macroCtx.getImageData(0, 0, width, height).data;

  const wallHeightData = new Float32Array(width * height);
  const portraitHeightData = new Float32Array(width * height);
  const veinData = new Float32Array(width * height);

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const idx = y * width + x;
      const pIdx = idx * 4;

      const lFine =
        (finePixels[pIdx] * 0.38 + finePixels[pIdx + 1] * 0.48 + finePixels[pIdx + 2] * 0.14) / 255.0;
      const lMid =
        (midPixels[pIdx] * 0.38 + midPixels[pIdx + 1] * 0.48 + midPixels[pIdx + 2] * 0.14) / 255.0;
      const lMacro =
        (macroPixels[pIdx] * 0.38 + macroPixels[pIdx + 1] * 0.48 + macroPixels[pIdx + 2] * 0.14) / 255.0;

      const rawDetail = lFine - lMid;
      const clampedDetail = Math.max(-0.08, Math.min(0.18, rawDetail));
      const midVolume = lMid - lMacro;
      const liftedMid = Math.pow(Math.max(0.0, lMid), 0.72);

      const darkRegionWeight = 1.0 - Math.min(1.0, lMid * 2.0);
      const sculpturalDetail =
        clampedDetail * 0.42 +
        Math.abs(clampedDetail) * darkRegionWeight * 0.40 +
        midVolume * 0.55;

      const rawPortrait =
        lMacro * 0.26 +
        liftedMid * 0.52 +
        sculpturalDetail;

      // Pure stone wall texture
      const aspectU = u * nativeAspect;
      const plasterMacro = fbm(aspectU * 5.5 + 1.3, v * 5.5 + 2.7, 4) * 0.032;
      const plasterMid = fbm(aspectU * 19.0, v * 19.0, 3) * 0.015;
      const plasterFine = fbm(aspectU * 56.0, v * 56.0, 2) * 0.008;

      const warpX = fbm(aspectU * 3.5, v * 3.5, 3) * 0.3;
      const warpY = fbm(aspectU * 3.5 + 5.2, v * 3.5 + 1.4, 3) * 0.3;
      const n1 = Math.abs(smoothNoise((aspectU + warpX) * 4.8, (v + warpY) * 4.8) * 2.0 - 1.0);
      const n2 = Math.abs(smoothNoise((aspectU - warpY) * 9.5, (v + warpX) * 9.5) * 2.0 - 1.0);

      const primaryCrack = Math.exp(-n1 * 48.0);
      const secondaryVein = Math.exp(-n2 * 28.0) * 0.38;
      const faceDistance = Math.hypot(u - 0.52, v - 0.35);
      const crackSuppression = Math.min(1.0, Math.max(0.12, (faceDistance - 0.16) * 3.2));
      veinData[idx] = Math.min(1.0, (primaryCrack + secondaryVein) * crackSuppression);

      const wallH = plasterMacro + plasterMid + plasterFine - primaryCrack * 0.018 * crackSuppression;
      wallHeightData[idx] = wallH;

      const pH = Math.max(0.0, rawPortrait * 0.85);
      portraitHeightData[idx] = Math.min(1.0, pH);
    }
  }

  const portraitNormalBytes = new Uint8Array(width * height * 4);
  const wallNormalBytes = new Uint8Array(width * height * 4);
  const heightBytes = new Uint8Array(width * height * 4);
  const veinBytes = new Uint8Array(width * height * 4);

  const portraitNormalStrength = 14.5;
  const wallNormalStrength = 8.0;

  for (let y = 0; y < height; y++) {
    const flippedY = height - 1 - y;
    const ym1 = Math.max(0, flippedY - 1);
    const yp1 = Math.min(height - 1, flippedY + 1);

    for (let x = 0; x < width; x++) {
      const xm1 = Math.max(0, x - 1);
      const xp1 = Math.min(width - 1, x + 1);

      const hL = wallHeightData[flippedY * width + xm1] + portraitHeightData[flippedY * width + xm1];
      const hR = wallHeightData[flippedY * width + xp1] + portraitHeightData[flippedY * width + xp1];
      const hD = wallHeightData[yp1 * width + x] + portraitHeightData[yp1 * width + x];
      const hU = wallHeightData[ym1 * width + x] + portraitHeightData[ym1 * width + x];
      const hC = portraitHeightData[flippedY * width + x];

      const dx = (hL - hR) * portraitNormalStrength;
      const dy = (hD - hU) * portraitNormalStrength;
      const len = Math.sqrt(dx * dx + dy * dy + 1.0);

      const wL = wallHeightData[flippedY * width + xm1];
      const wR = wallHeightData[flippedY * width + xp1];
      const wD = wallHeightData[yp1 * width + x];
      const wU = wallHeightData[ym1 * width + x];

      const wdx = (wL - wR) * wallNormalStrength;
      const wdy = (wD - wU) * wallNormalStrength;
      const wlen = Math.sqrt(wdx * wdx + wdy * wdy + 1.0);

      const outIdx = (y * width + x) * 4;
      portraitNormalBytes[outIdx] = Math.floor(((dx / len) * 0.5 + 0.5) * 255);
      portraitNormalBytes[outIdx + 1] = Math.floor(((dy / len) * 0.5 + 0.5) * 255);
      portraitNormalBytes[outIdx + 2] = Math.floor(((1.0 / len) * 0.5 + 0.5) * 255);
      portraitNormalBytes[outIdx + 3] = 255;

      wallNormalBytes[outIdx] = Math.floor(((wdx / wlen) * 0.5 + 0.5) * 255);
      wallNormalBytes[outIdx + 1] = Math.floor(((wdy / wlen) * 0.5 + 0.5) * 255);
      wallNormalBytes[outIdx + 2] = Math.floor(((1.0 / wlen) * 0.5 + 0.5) * 255);
      wallNormalBytes[outIdx + 3] = 255;

      const hByte = Math.floor(hC * 255);
      heightBytes[outIdx] = hByte;
      heightBytes[outIdx + 1] = hByte;
      heightBytes[outIdx + 2] = hByte;
      heightBytes[outIdx + 3] = 255;

      const vByte = Math.floor(veinData[flippedY * width + x] * 255);
      veinBytes[outIdx] = vByte;
      veinBytes[outIdx + 1] = vByte;
      veinBytes[outIdx + 2] = vByte;
      veinBytes[outIdx + 3] = 255;
    }
  }

  const makeTex = (bytes: Uint8Array) => {
    const tex = new THREE.DataTexture(bytes, width, height, THREE.RGBAFormat);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    portraitNormalMap: makeTex(portraitNormalBytes),
    wallNormalMap: makeTex(wallNormalBytes),
    heightMap: makeTex(heightBytes),
    veinMap: makeTex(veinBytes),
    aspect: width / height,
  };
}
