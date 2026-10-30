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
 * Generates separate Wall Stone Maps and Portrait Relief Maps for any studio portrait
 * (supports both pure-black backgrounds like Eason Chan and studio-grey backgrounds like Kay Tse).
 */
export function generatePortraitReliefMaps(
  imageUrl = '/images/eason-portrait.jpg',
  width = 1200,
  height = 800
): Promise<ReliefMaps> {
  const cached = reliefCache.get(imageUrl);
  if (cached) return cached;

  const promise = buildPortraitReliefMaps(imageUrl, width, height);
  reliefCache.set(imageUrl, promise);
  return promise;
}

async function buildPortraitReliefMaps(
  imageUrl: string,
  width: number,
  height: number
): Promise<ReliefMaps> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = (err) => reject(err);
    el.src = imageUrl;
  });

  const padX = width * 0.08;
  const padY = height * 0.06;
  const drawW = width - padX * 2;
  const drawH = height - padY * 1.5;

  // Sample original image to detect studio background color (top-left & top-right corners)
  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = width;
  rawCanvas.height = height;
  const rawCtx = rawCanvas.getContext('2d')!;
  rawCtx.drawImage(img, 0, 0, width, height);
  const samplePixels = rawCtx.getImageData(0, 0, width, height).data;

  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  let sampleCount = 0;
  for (let sy = 4; sy < 28; sy += 4) {
    for (const sx of [8, 20, width - 20, width - 8]) {
      const sIdx = (sy * width + sx) * 4;
      bgR += samplePixels[sIdx];
      bgG += samplePixels[sIdx + 1];
      bgB += samplePixels[sIdx + 2];
      sampleCount++;
    }
  }
  bgR /= sampleCount;
  bgG /= sampleCount;
  bgB /= sampleCount;
  const bgFillStyle = `rgb(${Math.round(bgR)}, ${Math.round(bgG)}, ${Math.round(bgB)})`;
  const isLightBackdrop = (bgR + bgG + bgB) / 3 > 50;

  // 1. Fine-scale canvas
  const fineCanvas = document.createElement('canvas');
  fineCanvas.width = width;
  fineCanvas.height = height;
  const fineCtx = fineCanvas.getContext('2d')!;
  fineCtx.fillStyle = bgFillStyle;
  fineCtx.fillRect(0, 0, width, height);
  fineCtx.filter = 'blur(1.6px)';
  fineCtx.drawImage(img, padX, padY, drawW, drawH);
  const finePixels = fineCtx.getImageData(0, 0, width, height).data;

  // 2. Mid-scale canvas
  const midCanvas = document.createElement('canvas');
  midCanvas.width = width;
  midCanvas.height = height;
  const midCtx = midCanvas.getContext('2d')!;
  midCtx.fillStyle = bgFillStyle;
  midCtx.fillRect(0, 0, width, height);
  midCtx.filter = 'blur(11px)';
  midCtx.drawImage(img, padX, padY, drawW, drawH);
  const midPixels = midCtx.getImageData(0, 0, width, height).data;

  // 3. Macro silhouette cushion canvas (universal background matting via chroma + color distance)
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const maskCtx = maskCanvas.getContext('2d')!;
  maskCtx.fillStyle = bgFillStyle;
  maskCtx.fillRect(0, 0, width, height);
  maskCtx.drawImage(img, padX, padY, drawW, drawH);
  const maskImgData = maskCtx.getImageData(0, 0, width, height);
  const mData = maskImgData.data;

  for (let i = 0; i < mData.length; i += 4) {
    const r = mData[i];
    const g = mData[i + 1];
    const b = mData[i + 2];

    // Euclidean distance from sampled studio backdrop + chroma saturation boost (captures brown/black hair on grey backdrop!)
    const dr = r - bgR;
    const dg = g - bgG;
    const db = b - bgB;
    const colorDist = Math.sqrt(dr * dr + dg * dg + db * db);
    const saturation = Math.max(r, g, b) - Math.min(r, g, b);

    const metric = isLightBackdrop ? colorDist + saturation * 0.85 : Math.max(r, g, b);
    const threshold = isLightBackdrop ? 13.0 : 11.0;
    const scale = isLightBackdrop ? 8.0 : 9.5;

    const fg = Math.min(255, Math.max(0, (metric - threshold) * scale));
    mData[i] = fg;
    mData[i + 1] = fg;
    mData[i + 2] = fg;
    mData[i + 3] = 255;
  }
  maskCtx.putImageData(maskImgData, 0, 0);

  const macroCanvas = document.createElement('canvas');
  macroCanvas.width = width;
  macroCanvas.height = height;
  const macroCtx = macroCanvas.getContext('2d')!;
  macroCtx.filter = 'blur(26px)';
  macroCtx.drawImage(maskCanvas, 0, 0);
  const macroPixels = macroCtx.getImageData(0, 0, width, height).data;

  const softMaskCanvas = document.createElement('canvas');
  softMaskCanvas.width = width;
  softMaskCanvas.height = height;
  const softMaskCtx = softMaskCanvas.getContext('2d')!;
  softMaskCtx.filter = 'blur(6px)';
  softMaskCtx.drawImage(maskCanvas, 0, 0);
  const softMaskPixels = softMaskCtx.getImageData(0, 0, width, height).data;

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

      const macroCushion = macroPixels[pIdx] / 255.0;
      const fgMask = softMaskPixels[pIdx] / 255.0;

      const rawDetail = lFine - lMid;
      // Compress bright white dress highlights slightly on light-backdrop portraits so face & dress stay balanced
      const toneExponent = isLightBackdrop ? 0.72 : 0.64;
      const liftedMid = Math.pow(Math.max(0.0, lMid), toneExponent);

      const darkRegionWeight = 1.0 - Math.min(1.0, lMid * 2.0);
      const sculpturalDetail =
        rawDetail * 0.40 + Math.abs(rawDetail) * darkRegionWeight * 0.42;

      const rawPortrait =
        macroCushion * 0.34 +
        liftedMid * 0.48 +
        sculpturalDetail;

      const bottomEdgeFade =
        y > height * 0.88 ? Math.max(0, 1.0 - (y - height * 0.88) / (height * 0.11)) : 1.0;

      // Pure stone wall texture
      const aspectU = u * (width / height);
      const plasterMacro = fbm(aspectU * 5.5 + 1.3, v * 5.5 + 2.7, 4) * 0.032;
      const plasterMid = fbm(aspectU * 19.0, v * 19.0, 3) * 0.015;
      const plasterFine = fbm(aspectU * 56.0, v * 56.0, 2) * 0.008;

      const warpX = fbm(aspectU * 3.5, v * 3.5, 3) * 0.3;
      const warpY = fbm(aspectU * 3.5 + 5.2, v * 3.5 + 1.4, 3) * 0.3;
      const n1 = Math.abs(smoothNoise((aspectU + warpX) * 4.8, (v + warpY) * 4.8) * 2.0 - 1.0);
      const n2 = Math.abs(smoothNoise((aspectU - warpY) * 9.5, (v + warpX) * 9.5) * 2.0 - 1.0);

      const primaryCrack = Math.exp(-n1 * 48.0);
      const secondaryVein = Math.exp(-n2 * 28.0) * 0.38;
      const faceDistance = Math.hypot(u - 0.52, v - 0.32);
      const crackSuppression = Math.min(1.0, Math.max(0.12, (faceDistance - 0.16) * 3.2));
      veinData[idx] = Math.min(1.0, (primaryCrack + secondaryVein) * crackSuppression);

      const wallH = plasterMacro + plasterMid + plasterFine - primaryCrack * 0.018 * crackSuppression;
      wallHeightData[idx] = wallH;

      const pH = Math.max(0.0, rawPortrait * fgMask * bottomEdgeFade * 0.85);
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
