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

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1.0, Math.max(0.0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3.0 - 2.0 * t);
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
 * Generates separate Wall Stone Maps and Portrait Relief Maps for any studio portrait.
 * Automatically normalizes grey/vignetted studio backdrops (like Kay Tse) onto a pure-black (0.0)
 * reference field so the background is 100% flat stone wall with zero rectangular frame artifacts.
 */
export function generatePortraitReliefMaps(
  imageUrl = '/images/eason-portrait.jpg',
  width = 1200,
  height = 800
): Promise<ReliefMaps> {
  const cacheKey = `${imageUrl}|v5-smooth-sculpture`;
  const cached = reliefCache.get(cacheKey);
  if (cached) return cached;

  const promise = buildPortraitReliefMaps(imageUrl, width, height);
  reliefCache.set(cacheKey, promise);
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

  const padX = Math.round(width * 0.08);
  const padY = Math.round(height * 0.06);
  const drawW = width - padX * 2;
  const drawH = Math.round(height - padY * 1.5);

  // Step 0: Draw source portrait into a working canvas of size (width x height) with black padding
  const workCanvas = document.createElement('canvas');
  workCanvas.width = width;
  workCanvas.height = height;
  const workCtx = workCanvas.getContext('2d')!;
  workCtx.fillStyle = '#000000';
  workCtx.fillRect(0, 0, width, height);
  workCtx.drawImage(img, padX, padY, drawW, drawH);

  const workImgData = workCtx.getImageData(0, 0, width, height);
  const wData = workImgData.data;

  // Measure corner background Inside the drawn image region to check if it has a non-black studio backdrop
  let cornerSum = 0;
  let cornerCount = 0;
  for (let sy = padY + 6; sy < padY + 30; sy += 4) {
    for (const sx of [padX + 10, padX + 24, padX + drawW - 24, padX + drawW - 10]) {
      const idx = (sy * width + sx) * 4;
      cornerSum += (wData[idx] + wData[idx + 1] + wData[idx + 2]) / 3;
      cornerCount++;
    }
  }
  const avgCornerLum = cornerSum / Math.max(1, cornerCount);
  const hasStudioBackdrop = avgCornerLum > 12;

  // If the portrait has a non-black studio backdrop (e.g. Kay Tse's grey backdrop or AGA's slate-blue backdrop),
  // mat out the row-vignetted backdrop to pure black (0, 0, 0) BEFORE any blur passes so there is ZERO rectangular frame!
  if (hasStudioBackdrop) {
    const leftBgR = new Float32Array(height);
    const leftBgG = new Float32Array(height);
    const leftBgB = new Float32Array(height);
    const rightBgR = new Float32Array(height);
    const rightBgG = new Float32Array(height);
    const rightBgB = new Float32Array(height);

    // Sample left and right backdrop strips for each row y inside the drawn image
    for (let y = padY; y < padY + drawH; y++) {
      let lR = 0, lG = 0, lB = 0, lCnt = 0;
      let rR = 0, rG = 0, rB = 0, rCnt = 0;
      for (let dx = 6; dx <= 34; dx += 4) {
        const lx = padX + dx;
        const rx = padX + drawW - 1 - dx;
        const lIdx = (y * width + lx) * 4;
        const rIdx = (y * width + rx) * 4;
        lR += wData[lIdx];
        lG += wData[lIdx + 1];
        lB += wData[lIdx + 2];
        lCnt++;
        rR += wData[rIdx];
        rG += wData[rIdx + 1];
        rB += wData[rIdx + 2];
        rCnt++;
      }
      leftBgR[y] = lR / lCnt;
      leftBgG[y] = lG / lCnt;
      leftBgB[y] = lB / lCnt;
      rightBgR[y] = rR / rCnt;
      rightBgG[y] = rG / rCnt;
      rightBgB[y] = rB / rCnt;
    }

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        if (x < padX || x >= padX + drawW || y < padY || y >= padY + drawH) {
          wData[idx] = 0;
          wData[idx + 1] = 0;
          wData[idx + 2] = 0;
          wData[idx + 3] = 255;
          continue;
        }

        const r = wData[idx];
        const g = wData[idx + 1];
        const b = wData[idx + 2];

        // Horizontally interpolate the exact studio backdrop color at (x, y) to cancel studio vignette!
        const tX = (x - padX) / Math.max(1, drawW - 1);
        const bgR = leftBgR[y] * (1.0 - tX) + rightBgR[y] * tX;
        const bgG = leftBgG[y] * (1.0 - tX) + rightBgG[y] * tX;
        const bgB = leftBgB[y] * (1.0 - tX) + rightBgB[y] * tX;

        const dr = r - bgR;
        const dg = g - bgG;
        const db = b - bgB;
        const colorDist = Math.sqrt(dr * dr + dg * dg + db * db);

        // Compare pixel chroma & warmness RELATIVE to the local row backdrop so both neutral-grey (Kay)
        // and colored slate-blue (AGA) backdrops evaluate to ~0 on the background while preserving dark hair/hats!
        const chroma = Math.max(r, g, b) - Math.min(r, g, b);
        const bgChroma = Math.max(bgR, bgG, bgB) - Math.min(bgR, bgG, bgB);
        const chromaDiff = Math.abs(chroma - bgChroma);
        const warmnessOverBg = Math.max(0, (r - b) - (bgR - bgB));

        const fgSignal = colorDist + chromaDiff * 0.85 + warmnessOverBg * 0.6;
        const alpha = smoothstep(12.0, 26.0, fgSignal);

        // Softly feather the left, right, and top margins of the drawn rect just in case
        const edgeDistX = Math.min(x - padX, padX + drawW - 1 - x);
        const edgeDistY = y - padY;
        const borderFeather =
          smoothstep(0, 36, edgeDistX) * smoothstep(0, 28, edgeDistY);

        const finalAlpha = alpha * borderFeather;

        // Convert subject luminance so dark hats & chestnut hair still have positive 3D volume above the 0.0 wall,
        // and compress bright white clothing/cuffs slightly so the artist's face remains the sculptural centerpiece
        const rawLum = r * 0.38 + g * 0.48 + b * 0.14;
        const compressedLum =
          rawLum > 195
            ? 195 + (rawLum - 195) * 0.45
            : 52 + rawLum * 0.73;

        const outVal = Math.round(compressedLum * finalAlpha);
        wData[idx] = outVal;
        wData[idx + 1] = outVal;
        wData[idx + 2] = outVal;
        wData[idx + 3] = 255;
      }
    }
    workCtx.putImageData(workImgData, 0, 0);
  }

  // 1. Fine-scale canvas (background is now guaranteed #000000 for ALL artists!)
  const fineCanvas = document.createElement('canvas');
  fineCanvas.width = width;
  fineCanvas.height = height;
  const fineCtx = fineCanvas.getContext('2d')!;
  fineCtx.fillStyle = '#000000';
  fineCtx.fillRect(0, 0, width, height);
  fineCtx.filter = 'blur(1.6px)';
  fineCtx.drawImage(workCanvas, 0, 0);
  const finePixels = fineCtx.getImageData(0, 0, width, height).data;

  // 2. Mid-scale canvas
  const midCanvas = document.createElement('canvas');
  midCanvas.width = width;
  midCanvas.height = height;
  const midCtx = midCanvas.getContext('2d')!;
  midCtx.fillStyle = '#000000';
  midCtx.fillRect(0, 0, width, height);
  midCtx.filter = 'blur(11px)';
  midCtx.drawImage(workCanvas, 0, 0);
  const midPixels = midCtx.getImageData(0, 0, width, height).data;

  // 3. Macro silhouette cushion canvas (against pure #000000 background)
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const maskCtx = maskCanvas.getContext('2d')!;
  maskCtx.fillStyle = '#000000';
  maskCtx.fillRect(0, 0, width, height);
  maskCtx.drawImage(workCanvas, 0, 0);
  const maskImgData = maskCtx.getImageData(0, 0, width, height);
  const mData = maskImgData.data;

  for (let i = 0; i < mData.length; i += 4) {
    const val = Math.max(mData[i], mData[i + 1], mData[i + 2]);
    const fg = Math.min(255, Math.max(0, (val - 10) * 9.5));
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
      const clampedDetail = Math.max(-0.08, Math.min(0.18, rawDetail));
      const liftedMid = Math.pow(Math.max(0.0, lMid), 0.64);

      const darkRegionWeight = 1.0 - Math.min(1.0, lMid * 2.0);
      const sculpturalDetail =
        clampedDetail * 0.38 + Math.abs(clampedDetail) * darkRegionWeight * 0.40;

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
