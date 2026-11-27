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
  portraitNormalMap: THREE.Texture;
  wallNormalMap: THREE.Texture;
  heightMap: THREE.Texture;
  shadowHeightMap: THREE.DataTexture;
  cavityMap: THREE.Texture;
  veinMap: THREE.Texture;
  aspect: number;
}

// Global shared stone wall normal & vein maps (singleton generated once in 5ms)
let sharedWallCache: { wallNormal: THREE.DataTexture; vein: THREE.DataTexture } | null = null;

function getSharedWallMaps(size = 512): { wallNormal: THREE.DataTexture; vein: THREE.DataTexture } {
  if (sharedWallCache) return sharedWallCache;

  const wallNormalBytes = new Uint8Array(size * size * 4);
  const veinBytes = new Uint8Array(size * size * 4);
  const wallHeight = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;

      const pMacro = fbm(u * 5.5 + 1.3, v * 5.5 + 2.7, 4) * 0.032;
      const pMid = fbm(u * 19.0, v * 19.0, 3) * 0.015;
      const pFine = fbm(u * 56.0, v * 56.0, 2) * 0.008;

      const warpX = fbm(u * 3.5, v * 3.5, 3) * 0.3;
      const warpY = fbm(u * 3.5 + 5.2, v * 3.5 + 1.4, 3) * 0.3;
      const n1 = Math.abs(smoothNoise((u + warpX) * 4.8, (v + warpY) * 4.8) * 2.0 - 1.0);
      const n2 = Math.abs(smoothNoise((u - warpY) * 9.5, (v + warpX) * 9.5) * 2.0 - 1.0);

      const primaryCrack = Math.exp(-n1 * 48.0);
      const secondaryVein = Math.exp(-n2 * 28.0) * 0.38;

      const veinVal = Math.min(1.0, primaryCrack + secondaryVein);
      wallHeight[idx] = pMacro + pMid + pFine - primaryCrack * 0.018;

      const vByte = Math.floor(veinVal * 255);
      const bIdx = idx * 4;
      veinBytes[bIdx] = vByte;
      veinBytes[bIdx + 1] = vByte;
      veinBytes[bIdx + 2] = vByte;
      veinBytes[bIdx + 3] = 255;
    }
  }

  const wallStrength = 8.0;
  for (let y = 0; y < size; y++) {
    const ym1 = (y - 1 + size) % size;
    const yp1 = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm1 = (x - 1 + size) % size;
      const xp1 = (x + 1) % size;

      const wL = wallHeight[y * size + xm1];
      const wR = wallHeight[y * size + xp1];
      const wD = wallHeight[yp1 * size + x];
      const wU = wallHeight[ym1 * size + x];

      const wdx = (wL - wR) * wallStrength;
      const wdy = (wD - wU) * wallStrength;
      const wlen = Math.sqrt(wdx * wdx + wdy * wdy + 1.0);

      const outIdx = (y * size + x) * 4;
      wallNormalBytes[outIdx] = Math.floor(((wdx / wlen) * 0.5 + 0.5) * 255);
      wallNormalBytes[outIdx + 1] = Math.floor(((wdy / wlen) * 0.5 + 0.5) * 255);
      wallNormalBytes[outIdx + 2] = Math.floor(((1.0 / wlen) * 0.5 + 0.5) * 255);
      wallNormalBytes[outIdx + 3] = 255;
    }
  }

  const makeDataTex = (bytes: Uint8Array) => {
    const tex = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  };

  sharedWallCache = {
    wallNormal: makeDataTex(wallNormalBytes),
    vein: makeDataTex(veinBytes),
  };
  return sharedWallCache;
}

// Global texture cache for material presets
const materialTextureCache = new Map<string, THREE.Texture>();

export function getMaterialTexture(url: string): THREE.Texture {
  if (!url || !url.trim()) {
    const blankKey = '__blank_neutral_texture__';
    const cachedBlank = materialTextureCache.get(blankKey);
    if (cachedBlank) return cachedBlank;
    const data = new Uint8Array([128, 128, 128, 255]);
    const blankTex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    blankTex.wrapS = THREE.RepeatWrapping;
    blankTex.wrapT = THREE.RepeatWrapping;
    blankTex.needsUpdate = true;
    materialTextureCache.set(blankKey, blankTex);
    return blankTex;
  }

  const cached = materialTextureCache.get(url);
  if (cached) return cached;

  const tex = textureLoader.load(
    url,
    (loadedTex) => {
      loadedTex.wrapS = THREE.RepeatWrapping;
      loadedTex.wrapT = THREE.RepeatWrapping;
      loadedTex.minFilter = THREE.LinearMipmapLinearFilter;
      loadedTex.magFilter = THREE.LinearFilter;
      loadedTex.generateMipmaps = true;
      loadedTex.anisotropy = 4;
      loadedTex.needsUpdate = true;
    },
    undefined,
    () => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
  );

  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;

  materialTextureCache.set(url, tex);
  return tex;
}

export function getSharedMicroPlasterTexture(): THREE.Texture {
  return getMaterialTexture('/textures/plaster-grain.jpg');
}

const textureLoader = new THREE.TextureLoader();
const reliefCache = new Map<string, Promise<ReliefMaps>>();

function loadTextureAsync(url: string, withMipmaps = false): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    textureLoader.load(
      url,
      (tex) => {
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        if (withMipmaps) {
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = true;
        } else {
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
        }
        resolve(tex);
      },
      undefined,
      (err) => reject(err)
    );
  });
}

/**
 * Builds a compact 512px single-channel R16F (HalfFloat) pre-filtered height texture (~288 KB vs 9.5 MB)
 * dedicated to raymarched soft self-shadowing.
 * - Uses nearest-neighbor 2x canvas readback so packed (R, G) 16-bit byte pairs are never corrupted by canvas blending.
 * - Box-filters 2x2 decoded 16-bit heights into HalfFloat and flips Y rows to match TextureLoader's flipY=true.
 * - Fits completely inside GPU L1/L2 cache, eliminating texture cache thrashing under IGN jitter.
 */
function buildShadowHeightTexture(heightTex: THREE.Texture, targetWidth = 512): THREE.DataTexture {
  const img = heightTex.image as HTMLImageElement | undefined;
  const srcW = img?.naturalWidth || img?.width || 0;
  const srcH = img?.naturalHeight || img?.height || 0;

  if (!img || srcW <= 0 || srcH <= 0 || typeof document === 'undefined') {
    const fallback = new Uint16Array([THREE.DataUtils.toHalfFloat(0)]);
    const tex = new THREE.DataTexture(fallback, 1, 1, THREE.RedFormat, THREE.HalfFloatType);
    tex.needsUpdate = true;
    return tex;
  }

  const sw = Math.min(targetWidth, srcW);
  const sh = Math.max(64, Math.round((sw * srcH) / srcW));
  const sampleW = Math.min(srcW, sw * 2);
  const sampleH = Math.min(srcH, sh * 2);

  const canvas = document.createElement('canvas');
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  if (!ctx) {
    const fallback = new Uint16Array([THREE.DataUtils.toHalfFloat(0)]);
    const tex = new THREE.DataTexture(fallback, 1, 1, THREE.RedFormat, THREE.HalfFloatType);
    tex.needsUpdate = true;
    return tex;
  }

  // Nearest-neighbor preserves exact (R_high, G_low) 16-bit integer pairs before float averaging
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, sampleW, sampleH);
  const rgba = ctx.getImageData(0, 0, sampleW, sampleH).data;

  const halfData = new Uint16Array(sw * sh);
  const inv65535 = 1.0 / 65535.0;
  const stepX = sampleW / sw;
  const stepY = sampleH / sh;

  for (let y = 0; y < sh; y++) {
    const sy0 = Math.min(sampleH - 1, Math.floor(y * stepY));
    const sy1 = Math.min(sampleH - 1, Math.floor((y + 0.5) * stepY));
    // Flip row order so DataTexture (flipY=false) matches TextureLoader (flipY=true) UV orientation
    const outRowOffset = (sh - 1 - y) * sw;

    for (let x = 0; x < sw; x++) {
      const sx0 = Math.min(sampleW - 1, Math.floor(x * stepX));
      const sx1 = Math.min(sampleW - 1, Math.floor((x + 0.5) * stepX));

      const i00 = (sy0 * sampleW + sx0) * 4;
      const i10 = (sy0 * sampleW + sx1) * 4;
      const i01 = (sy1 * sampleW + sx0) * 4;
      const i11 = (sy1 * sampleW + sx1) * 4;

      const h00 = (rgba[i00] * 256 + rgba[i00 + 1]) * inv65535;
      const h10 = (rgba[i10] * 256 + rgba[i10 + 1]) * inv65535;
      const h01 = (rgba[i01] * 256 + rgba[i01 + 1]) * inv65535;
      const h11 = (rgba[i11] * 256 + rgba[i11 + 1]) * inv65535;

      halfData[outRowOffset + x] = THREE.DataUtils.toHalfFloat((h00 + h10 + h01 + h11) * 0.25);
    }
  }

  const shadowTex = new THREE.DataTexture(halfData, sw, sh, THREE.RedFormat, THREE.HalfFloatType);
  shadowTex.wrapS = THREE.ClampToEdgeWrapping;
  shadowTex.wrapT = THREE.ClampToEdgeWrapping;
  shadowTex.minFilter = THREE.LinearFilter;
  shadowTex.magFilter = THREE.LinearFilter;
  shadowTex.generateMipmaps = false;
  shadowTex.needsUpdate = true;
  return shadowTex;
}

/**
 * Loads production-grade offline baked relief maps (16-bit packed height, normal, cavity)
 * plus a cache-friendly 512px R16F shadow height map.
 */
export function loadArtistReliefMaps(reliefDir: string): Promise<ReliefMaps> {
  const cached = reliefCache.get(reliefDir);
  if (cached) return cached;

  const promise = (async () => {
    // Enable hardware mipmaps on normal.png & cavity.png (never on RG16 packed height!)
    // so multi-tap patch shaders can sample compact L1-cache-resident Lod 4.0 (~36 KB vs 19 MB)
    const [normalTex, heightTex, cavityTex] = await Promise.all([
      loadTextureAsync(`${reliefDir}/normal.png`, true),
      loadTextureAsync(`${reliefDir}/height_rg16.png`, false),
      loadTextureAsync(`${reliefDir}/cavity.png`, true),
    ]);

    const { wallNormal, vein } = getSharedWallMaps(512);
    const shadowHeightTex = buildShadowHeightTexture(heightTex, 512);

    // Compute native aspect ratio from loaded texture dimensions
    const img = normalTex.image as { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number } | undefined;
    const width = img?.naturalWidth || img?.width || 2048;
    const height = img?.naturalHeight || img?.height || 1154;
    const aspect = width / height;

    return {
      portraitNormalMap: normalTex,
      wallNormalMap: wallNormal,
      heightMap: heightTex,
      shadowHeightMap: shadowHeightTex,
      cavityMap: cavityTex,
      veinMap: vein,
      aspect,
    };
  })();

  // Do not poison the cache if texture loading fails (network error, offline, etc.)
  promise.catch(() => {
    reliefCache.delete(reliefDir);
  });
  reliefCache.set(reliefDir, promise);
  return promise;
}
