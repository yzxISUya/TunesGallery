import React, { useMemo, useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { loadArtistReliefMaps, getMaterialTexture } from '../utils/proceduralRelief';
import { artists } from '../data/tracks';
import { MaterialPreset, defaultMaterial, materials } from '../data/materials';

export type ThemeMode = 'obsidian' | 'alabaster';

interface BasReliefSceneProps {
  portraitUrl: string;
  slideDirection: -1 | 1;
  activeMaterial?: MaterialPreset;
  materialSlideDirection?: -1 | 1;
  hotspots: Array<[number, number]>;
  isPlaying: boolean;
  scrollProgress: number;
  themeMode: ThemeMode;
  ambientPulseEnabled: boolean;
}

const VERTEX_SHADER = /* glsl */ `
  uniform sampler2D uHeightMap;
  uniform sampler2D uPrevHeightMap;
  uniform sampler2D uTrailMap;
  uniform float uPlaneAspect;
  uniform float uImageAspect;
  uniform float uPrevImageAspect;
  uniform float uArtistMix;
  uniform float uSlideDir;

  varying vec2 vUv;
  varying vec2 vPortraitUv;
  varying vec2 vPrevPortraitUv;
  varying vec3 vWorldPos;
  varying float vWaveSweep;

  // Proportional center Cover UV mapping (equivalent to CSS object-fit: cover; 0% stretch/squish, 0 margins)
  vec2 getCoverUv(vec2 uv, float planeAspect, float imageAspect) {
    float scaleX = min(planeAspect / imageAspect, 1.0);
    float scaleY = min(imageAspect / planeAspect, 1.0);
    return vec2(
      (uv.x - 0.5) * scaleX + 0.5,
      (uv.y - 0.5) * scaleY + 0.5
    );
  }

  void main() {
    vUv = uv;

    // Horizontal directional UV slide during artist transition (uArtistMix: 0.0 -> 1.0)
    float invMix = 1.0 - uArtistMix;
    // Smooth quintic ease for horizontal stone glide
    float slideOut = uArtistMix * uArtistMix * (3.0 - 2.0 * uArtistMix);
    float slideIn = invMix * invMix;

    vec2 currUvShifted = vec2(uv.x + uSlideDir * slideIn * 0.14, uv.y);
    vec2 prevUvShifted = vec2(uv.x - uSlideDir * slideOut * 0.14, uv.y);

    vPortraitUv = clamp(getCoverUv(currUvShifted, uPlaneAspect, uImageAspect), 0.002, 0.998);
    vPrevPortraitUv = clamp(getCoverUv(prevUvShifted, uPlaneAspect, uPrevImageAspect), 0.002, 0.998);

    // Sample outgoing & incoming portrait heights (16-bit packed RG decoding)
    float currH = (texture2D(uHeightMap, vPortraitUv).r * 65280.0 + texture2D(uHeightMap, vPortraitUv).g * 255.0) / 65535.0;
    float prevH = (texture2D(uPrevHeightMap, vPrevPortraitUv).r * 65280.0 + texture2D(uPrevHeightMap, vPrevPortraitUv).g * 255.0) / 65535.0;

    // Outgoing relief sinks into the wall first; incoming relief rises as horizontal wave sweeps across
    float prevWeight = 1.0 - smoothstep(0.0, 0.72, uArtistMix);
    float currWeight = smoothstep(0.18, 1.0, uArtistMix);
    float portraitHeight = prevH * prevWeight + currH * currWeight;

    // Horizontal sculptural wave crest that sweeps across the screen during artist switch
    float waveCenter = uSlideDir > 0.0 ? (1.15 - uArtistMix * 1.3) : (-0.15 + uArtistMix * 1.3);
    float waveDist = abs(uv.x - waveCenter);
    float waveEnvelope = sin(uArtistMix * 3.14159265);
    float waveBand = exp(-waveDist * waveDist * 22.0) * waveEnvelope;
    vWaveSweep = waveBand;

    // Sample high-precision asymmetric reveal field + horizontal transition wave
    float fieldVal = texture2D(uTrailMap, uv).r;
    float revealMask = max(smoothstep(0.02, 0.72, fieldVal), waveBand * 0.85);

    // Outside revealMask, displacement is strictly 0.0 (flat wall!)
    float displacement = portraitHeight * 0.24 * revealMask;

    vec3 pos = position;
    pos.z += displacement;

    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uPortraitNormalMap;
  uniform sampler2D uPrevPortraitNormalMap;
  uniform sampler2D uWallNormalMap;
  uniform sampler2D uHeightMap;
  uniform sampler2D uPrevHeightMap;
  uniform sampler2D uVeinMap;
  uniform sampler2D uPrevVeinMap;
  uniform sampler2D uCavityMap;
  uniform sampler2D uPrevCavityMap;
  uniform sampler2D uTrailMap;
  uniform sampler2D uCurrMaterialMap;
  uniform sampler2D uPrevMaterialMap;
  uniform float uMaterialMix;
  uniform float uMaterialSlideDir;
  uniform float uCurrScale;
  uniform float uPrevScale;
  uniform float uCurrNormalStr;
  uniform float uPrevNormalStr;
  uniform float uCurrAlbedoStr;
  uniform float uPrevAlbedoStr;
  uniform float uCurrGlint;
  uniform float uPrevGlint;
  uniform vec2 uCurrContrast;
  uniform vec2 uPrevContrast;
  uniform vec3 uCurrBaseColor;
  uniform vec3 uPrevBaseColor;
  uniform float uCurrTorchStr;
  uniform float uPrevTorchStr;
  uniform float uPlaneAspect;
  uniform vec3 uLightPos;
  uniform vec3 uPulseLightPos;
  uniform float uPulseStrength;
  uniform vec2 uMouseUv;
  uniform float uTheme; // 0.0 = Obsidian Dark Marble, 1.0 = Alabaster Plaster
  uniform float uIsPlaying;
  uniform float uArtistMix;

  varying vec2 vUv;
  varying vec2 vPortraitUv;
  varying vec2 vPrevPortraitUv;
  varying vec3 vWorldPos;
  varying float vWaveSweep;

  void main() {
    // High-precision reveal mask from floating-point field + horizontal transition wave
    float fieldVal = texture2D(uTrailMap, vUv).r;
    float reveal = max(smoothstep(0.02, 0.70, fieldVal), vWaveSweep * 0.82);

    float prevWeight = 1.0 - smoothstep(0.0, 0.72, uArtistMix);
    float currWeight = smoothstep(0.18, 1.0, uArtistMix);

    // Blend outgoing & incoming height and vein maps during horizontal slide (16-bit decoding)
    float currRawH = (texture2D(uHeightMap, vPortraitUv).r * 65280.0 + texture2D(uHeightMap, vPortraitUv).g * 255.0) / 65535.0;
    float prevRawH = (texture2D(uPrevHeightMap, vPrevPortraitUv).r * 65280.0 + texture2D(uPrevHeightMap, vPrevPortraitUv).g * 255.0) / 65535.0;
    float rawHeight = prevRawH * prevWeight + currRawH * currWeight;
    float height = rawHeight * reveal;

    float currCavity = texture2D(uCavityMap, vPortraitUv).r;
    float prevCavity = texture2D(uPrevCavityMap, vPrevPortraitUv).r;
    float cavity = mix(prevCavity, currCavity, currWeight);

    float currVein = texture2D(uVeinMap, vPortraitUv).r;
    float prevVein = texture2D(uPrevVeinMap, vPrevPortraitUv).r;
    float vein = mix(prevVein, currVein, uArtistMix);

    // Blend between flat undisturbed stone wall normal (reveal=0) and sculpted portrait normal (reveal=1)
    vec3 wallN = texture2D(uWallNormalMap, vUv).rgb * 2.0 - 1.0;
    vec3 currPortraitN = texture2D(uPortraitNormalMap, vPortraitUv).rgb * 2.0 - 1.0;
    vec3 prevPortraitN = texture2D(uPrevPortraitNormalMap, vPrevPortraitUv).rgb * 2.0 - 1.0;
    vec3 portraitN = normalize(mix(
      mix(vec3(0.0, 0.0, 1.0), prevPortraitN, prevWeight),
      currPortraitN,
      currWeight
    ));

    vec3 blendedN = mix(wallN, portraitN, reveal);

    // Square isotropic UV coordinates for current and previous materials
    vec2 currMatUv = vUv * vec2(uPlaneAspect * uCurrScale, uCurrScale);
    vec2 prevMatUv = vUv * vec2(uPlaneAspect * uPrevScale, uPrevScale);

    // Sample real RGB stone textures
    vec3 currTexRgb = texture2D(uCurrMaterialMap, currMatUv).rgb;
    vec3 prevTexRgb = texture2D(uPrevMaterialMap, prevMatUv).rgb;

    // Contrast-stretched luminance for surface relief slope calculation
    float rawCurr = dot(currTexRgb, vec3(0.299, 0.587, 0.114));
    float currGrain = clamp((rawCurr - uCurrContrast.x) / max(0.001, uCurrContrast.y - uCurrContrast.x), 0.0, 1.0);

    // Finite difference gradient for current material
    float eps = 0.0035;
    float rawCurrR = dot(texture2D(uCurrMaterialMap, currMatUv + vec2(eps, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
    float rawCurrU = dot(texture2D(uCurrMaterialMap, currMatUv + vec2(0.0, eps)).rgb, vec3(0.299, 0.587, 0.114));
    float currR = clamp((rawCurrR - uCurrContrast.x) / max(0.001, uCurrContrast.y - uCurrContrast.x), 0.0, 1.0);
    float currU = clamp((rawCurrU - uCurrContrast.x) / max(0.001, uCurrContrast.y - uCurrContrast.x), 0.0, 1.0);
    vec2 currGrad = vec2(currGrain - currR, currGrain - currU) * 32.0;

    // Sample and contrast-stretch previous material
    float rawPrev = dot(prevTexRgb, vec3(0.299, 0.587, 0.114));
    float prevGrain = clamp((rawPrev - uPrevContrast.x) / max(0.001, uPrevContrast.y - uPrevContrast.x), 0.0, 1.0);

    // Finite difference gradient for previous material
    float rawPrevR = dot(texture2D(uPrevMaterialMap, prevMatUv + vec2(eps, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
    float rawPrevU = dot(texture2D(uPrevMaterialMap, prevMatUv + vec2(0.0, eps)).rgb, vec3(0.299, 0.587, 0.114));
    float prevR = clamp((rawPrevR - uPrevContrast.x) / max(0.001, uPrevContrast.y - uPrevContrast.x), 0.0, 1.0);
    float prevU = clamp((rawPrevU - uPrevContrast.x) / max(0.001, uPrevContrast.y - uPrevContrast.x), 0.0, 1.0);
    vec2 prevGrad = vec2(prevGrain - prevR, prevGrain - prevU) * 32.0;

    // Horizontal material recrystallization wave sweep
    float matWaveCenter = uMaterialSlideDir > 0.0 ? (1.15 - uMaterialMix * 1.3) : (-0.15 + uMaterialMix * 1.3);
    float matWaveDist = abs(vUv.x - matWaveCenter);
    float matWaveEnvelope = sin(uMaterialMix * 3.14159265);
    float matWaveBand = exp(-matWaveDist * matWaveDist * 24.0) * matWaveEnvelope;

    float prevMatWeight = 1.0 - smoothstep(0.0, 0.72, uMaterialMix);
    float currMatWeight = smoothstep(0.18, 1.0, uMaterialMix);

    float microGrain = prevGrain * prevMatWeight + currGrain * currMatWeight;
    vec2 microGrad = prevGrad * prevMatWeight + currGrad * currMatWeight;
    float microNormalStr = mix(uPrevNormalStr, uCurrNormalStr, uMaterialMix);
    float microAlbedoStr = mix(uPrevAlbedoStr, uCurrAlbedoStr, uMaterialMix);
    float matGlint = mix(uPrevGlint, uCurrGlint, uMaterialMix);
    float torchStr = mix(uPrevTorchStr, uCurrTorchStr, uMaterialMix);

    // Dynamic stone base color and stone texture detail interpolation
    vec3 blendedBaseColor = mix(uPrevBaseColor, uCurrBaseColor, uMaterialMix);
    vec3 blendedTexColor = prevTexRgb * prevMatWeight + currTexRgb * currMatWeight;

    // Micro grain normal perturbation (reoriented blending)
    // Both uncarved stone wall (0.85) and carved portrait (1.15) carry tactile grain
    float microWeight = mix(0.85, 1.15, reveal);
    vec3 perturbedN = vec3(blendedN.xy * mix(0.8, 1.25, reveal) + microGrad * (microNormalStr * microWeight), blendedN.z);
    vec3 normal = normalize(perturbedN);

    // Primary 3D Flashlight vector from surface to cursor point light
    vec3 lightVec = uLightPos - vWorldPos;
    float dist = length(lightVec);
    vec3 lightDir = normalize(lightVec);

    // Secondary soft illumination for autonomous random pulses AND lingering slow-fading trail
    vec3 pulseVec = uPulseLightPos - vWorldPos;
    float pulseDist = length(pulseVec);
    vec3 pulseDir = normalize(pulseVec);
    float pulseFalloff = smoothstep(2.4, 0.2, pulseDist) * uPulseStrength;

    // Torch falloff combines direct cursor proximity, lingering reveal glow, horizontal artist wave, and horizontal material wave
    float directTorch = smoothstep(2.15, 0.15, dist) * torchStr;
    float torchFalloff = max(
      max(directTorch, fieldVal * 0.95),
      max(vWaveSweep * 0.9, matWaveBand * 0.95)
    );

    // 5-tap Screen-Space Bas-Relief Raymarched Self-Shadowing along light direction
    vec2 lightDirUv = normalize(lightVec.xy + vec2(0.001));
    float stepSize = 0.012;
    float shadow = 0.0;
    for (int i = 1; i <= 5; i++) {
      float fi = float(i);
      vec2 sampleUv = vPortraitUv + lightDirUv * (stepSize * fi);
      float sampleH = texture2D(uHeightMap, sampleUv).r * currWeight * reveal;
      float heightDiff = sampleH - height - (fi * 0.012);
      if (heightDiff > 0.0) {
        shadow += heightDiff * (1.1 / fi);
      }
    }
    float selfShadow = clamp(1.0 - shadow * 3.2, 0.32, 1.0);

    // Micro-occlusion from cavity map inside revealed sculpt (darkens pupils, folds, nostrils)
    float microAo = mix(1.0, 0.72 + 0.28 * cavity, reveal);

    // Diffuse & Specular from cursor torch + autonomous pulse light
    float diff = max(dot(normal, lightDir), 0.0) * selfShadow * microAo;
    float pulseDiff = max(dot(normal, pulseDir), 0.0) * selfShadow * pulseFalloff * microAo;

    // Studio directional light for sculptural shading inside any revealed zone
    vec3 keyDir = normalize(vec3(-0.45, 0.62, 0.65));
    float keyDiff = max(dot(normal, keyDir), 0.0) * microAo;

    vec3 viewDir = normalize(vec3(0.0, 0.0, 4.2) - vWorldPos);
    vec3 halfDir = normalize(lightDir + viewDir);
    float spec = pow(max(dot(normal, halfDir), 0.0), 22.0) * selfShadow;

    float edgeSlope = clamp(length(normal.xy), 0.0, 1.0);

    // =========================================================================
    // MODE A: OBSIDIAN DARK MARBLE & RAW SANDSTONE (Faithful to nocturnal stones)
    // =========================================================================
    vec3 darkStoneAlbedo = blendedBaseColor * (0.85 + 0.35 * microGrain) + blendedTexColor * blendedTexColor * 0.45;
    vec3 darkWall = darkStoneAlbedo;
    vec3 sculptedStone = mix(darkWall, darkWall * 2.8 + vec3(0.16, 0.15, 0.14), height * 0.85 + vein * 0.18 * reveal);

    // Mineral crystalline glint under specular highlight
    float mineralGlint = 0.65 + matGlint * pow(microGrain, 2.2);

    vec3 darkLit = darkWall * 0.75;
    // Torch illuminates dark stone wall even before full relief displacement
    float wallDarkTorch = max(dot(normal, lightDir), 0.0) * directTorch * 0.045;
    darkLit += wallDarkTorch;

    darkLit += sculptedStone * (keyDiff * 0.58 + (diff * torchStr + pulseDiff * 0.7) * 0.82) * reveal * (0.42 + 0.58 * torchFalloff);
    darkLit += vec3(0.48, 0.42, 0.36) * spec * (0.35 + 0.65 * reveal) * torchFalloff * (0.35 + edgeSlope * 0.65) * (mineralGlint * torchStr);

    // Subtle golden kintsugi crack glow under cursor, active random swell, or horizontal transition wave
    float crackMask = pow(vein, 2.8) * max(max(smoothstep(1.35, 0.08, dist), pulseFalloff * 0.7), max(vWaveSweep * 0.9, matWaveBand * 0.95)) * reveal;
    vec3 crackGlow = vec3(1.0, 0.82, 0.52) * crackMask * (0.65 + uIsPlaying * 0.35);

    vec3 finalDark = clamp(darkLit + crackGlow, 0.012, 0.75);

    // =========================================================================
    // MODE B: CARRARA MARBLE, ALABASTER PLASTER & TRAVERTINE STONE
    // =========================================================================
    float microModulation = (microGrain - 0.5) * microAlbedoStr;
    vec3 lightStoneAlbedo = blendedBaseColor * (0.80 + 0.20 * blendedTexColor) * (1.0 + microModulation);

    float baseNdotL = 0.64;
    // Shading on the stone wall even when unrevealed, plus heightened sculptural relief when revealed
    float wallSlope = (keyDiff - baseNdotL) * 0.45;
    float sculptSlope = ((keyDiff - baseNdotL) * 0.40 + (diff * torchStr + pulseDiff * 0.6 - 0.5) * 0.42 * torchFalloff);
    float slopeDelta = mix(wallSlope, sculptSlope, reveal);
    float shadowDarkening = (1.0 - selfShadow) * 0.28 * reveal;

    // Flashlight softly glazes the stone wall even outside full relief reveal
    float wallTorchLuminance = max(dot(normal, lightDir), 0.0) * directTorch * 0.18;

    float sculpturalLuminance = 1.0 + slopeDelta - shadowDarkening + wallTorchLuminance;
    vec3 lightLit = lightStoneAlbedo * sculpturalLuminance;
    lightLit += vec3(0.045, 0.036, -0.01) * edgeSlope * (0.35 + 0.65 * reveal) * torchFalloff;

    vec3 finalLight = clamp(lightLit, 0.18, 0.98);

    vec3 color = mix(finalDark, finalLight, uTheme);
    gl_FragColor = vec4(color, 1.0);
  }
`;

function createPlaceholderTexture() {
  const data = new Uint8Array([128, 128, 255, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

interface AutonomousPulse {
  uvX: number;
  uvY: number;
  age: number;
  duration: number;
  radius: number;
  intensity: number;
}

function getHeroLogoNDC(): THREE.Vector2 {
  if (typeof document !== 'undefined') {
    const el = document.getElementById('hero-crest-icon');
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const x = (cx / window.innerWidth) * 2 - 1;
        const y = -(cy / window.innerHeight) * 2 + 1;
        return new THREE.Vector2(x, y);
      }
    }
  }
  // 兜底默认坐标：首页个性签名 Logo 处 (视口左侧水平居中)
  return new THREE.Vector2(-0.65, 0.0);
}

function SculpturalBasRelief({
  portraitUrl,
  slideDirection,
  activeMaterial = defaultMaterial,
  materialSlideDirection = 1,
  hotspots,
  isPlaying,
  scrollProgress,
  themeMode,
  ambientPulseEnabled,
}: BasReliefSceneProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const shaderMatRef = useRef<THREE.ShaderMaterial>(null);
  const { viewport, scene, gl } = useThree();

  // Synchronize scene.background and gl clearColor when themeMode changes
  useEffect(() => {
    const clearHex = themeMode === 'alabaster' ? '#eae8e3' : '#0b0b0c';
    gl.setClearColor(clearHex, 1);
    scene.background = new THREE.Color(clearHex);
  }, [themeMode, scene, gl]);

  // Preload all artists' relief textures and material textures in background on mount
  useEffect(() => {
    artists.forEach((artist) => {
      loadArtistReliefMaps(artist.reliefDir).catch(() => {});
    });
    materials.forEach((mat) => {
      getMaterialTexture(mat.textureUrl);
    });
  }, []);

  // High-precision floating-point reveal grid (128x128) for exact asymmetric Attack (fast rise) vs Decay (half-speed slow fade)
  const GRID_SIZE = 128;
  const { revealFloatGrid, revealBytes, trailTexture } = useMemo(() => {
    const floatGrid = new Float32Array(GRID_SIZE * GRID_SIZE);
    const bytes = new Uint8Array(GRID_SIZE * GRID_SIZE * 4);

    // 1. 清空默认显露光斑（初始全平整未显露，仅预设 Alpha 通道为 255）
    for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
      bytes[i * 4 + 3] = 255;
    }

    const tex = new THREE.DataTexture(bytes, GRID_SIZE, GRID_SIZE, THREE.RGBAFormat);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;

    return { revealFloatGrid: floatGrid, revealBytes: bytes, trailTexture: tex };
  }, []);

  const pulsesRef = useRef<AutonomousPulse[]>([]);
  const nextPulseTimerRef = useRef<number>(1.2);
  const lastHotspotIdxRef = useRef<number>(-1);
  const transitionProgressRef = useRef<number>(1.0);
  const activePortraitUrlRef = useRef<string>('');
  const isInitialThemeMountRef = useRef<boolean>(true);
  const slideDirectionRef = useRef<-1 | 1>(slideDirection);
  const hotspotsRef = useRef<Array<[number, number]>>(hotspots);

  slideDirectionRef.current = slideDirection;
  hotspotsRef.current = hotspots;

  const activeMaterialIdRef = useRef<string>(activeMaterial.id);
  const materialTransitionProgressRef = useRef<number>(1.0);
  const materialSlideDirectionRef = useRef<-1 | 1>(materialSlideDirection);
  materialSlideDirectionRef.current = materialSlideDirection;

  const placeholder = useMemo(() => createPlaceholderTexture(), []);
  const initialMatTexture = useMemo(
    () => getMaterialTexture(defaultMaterial.textureUrl),
    []
  );

  const uniforms = useMemo(
    () => ({
      uPortraitNormalMap: { value: placeholder },
      uPrevPortraitNormalMap: { value: placeholder },
      uWallNormalMap: { value: placeholder },
      uHeightMap: { value: placeholder },
      uPrevHeightMap: { value: placeholder },
      uCavityMap: { value: placeholder },
      uPrevCavityMap: { value: placeholder },
      uVeinMap: { value: placeholder },
      uPrevVeinMap: { value: placeholder },
      uTrailMap: { value: trailTexture },
      uCurrMaterialMap: { value: initialMatTexture },
      uPrevMaterialMap: { value: initialMatTexture },
      uMaterialMix: { value: 1.0 },
      uMaterialSlideDir: { value: 1.0 },
      uCurrScale: { value: defaultMaterial.scale },
      uPrevScale: { value: defaultMaterial.scale },
      uCurrNormalStr: { value: defaultMaterial.normalStrength },
      uPrevNormalStr: { value: defaultMaterial.normalStrength },
      uCurrAlbedoStr: { value: defaultMaterial.albedoStrength },
      uPrevAlbedoStr: { value: defaultMaterial.albedoStrength },
      uCurrGlint: { value: defaultMaterial.mineralGlint },
      uPrevGlint: { value: defaultMaterial.mineralGlint },
      uCurrContrast: {
        value: new THREE.Vector2(defaultMaterial.contrastRange[0], defaultMaterial.contrastRange[1]),
      },
      uPrevContrast: {
        value: new THREE.Vector2(defaultMaterial.contrastRange[0], defaultMaterial.contrastRange[1]),
      },
      uCurrBaseColor: {
        value: new THREE.Vector3(...defaultMaterial.baseColor),
      },
      uPrevBaseColor: {
        value: new THREE.Vector3(...defaultMaterial.baseColor),
      },
      uCurrTorchStr: { value: defaultMaterial.torchStrength ?? 1.0 },
      uPrevTorchStr: { value: defaultMaterial.torchStrength ?? 1.0 },
      uLightPos: { value: new THREE.Vector3(-0.65 * 1.5, 0.0, 1.15) },
      uPulseLightPos: { value: new THREE.Vector3(0, 0, 1.25) },
      uPulseStrength: { value: 0.0 },
      uMouseUv: { value: new THREE.Vector2(-0.65 * 0.5 + 0.5, 0.5) },
      uTheme: { value: defaultMaterial.themeMode === 'alabaster' ? 1.0 : 0.0 },
      uIsPlaying: { value: 0.0 },
      uPlaneAspect: { value: 1.5 },
      uImageAspect: { value: 1.5 },
      uPrevImageAspect: { value: 1.5 },
      uArtistMix: { value: 1.0 },
      uSlideDir: { value: 1.0 },
    }),
    [placeholder, trailTexture, initialMatTexture]
  );
  // Clean up WebGL data textures on component unmount
  useEffect(() => {
    return () => {
      trailTexture.dispose();
      placeholder.dispose();
    };
  }, [trailTexture, placeholder]);

  // Smoothly cross-slide & morph 3D portrait relief maps ONLY when portraitUrl actually changes
  useEffect(() => {
    let mounted = true;
    const currentArtist = artists.find((a) => a.portraitUrl === portraitUrl) || artists[0];
    loadArtistReliefMaps(currentArtist.reliefDir)
      .then((maps) => {
        if (!mounted || !shaderMatRef.current) return;
        // Guard against duplicate transitions for the same portraitUrl
        if (activePortraitUrlRef.current === portraitUrl) return;

        const u = shaderMatRef.current.uniforms;
        const isFirstLoad = activePortraitUrlRef.current === '';
        activePortraitUrlRef.current = portraitUrl;

        if (isFirstLoad) {
          u.uPortraitNormalMap.value = maps.portraitNormalMap;
          u.uPrevPortraitNormalMap.value = maps.portraitNormalMap;
          u.uWallNormalMap.value = maps.wallNormalMap;
          u.uHeightMap.value = maps.heightMap;
          u.uPrevHeightMap.value = maps.heightMap;
          u.uCavityMap.value = maps.cavityMap;
          u.uPrevCavityMap.value = maps.cavityMap;
          u.uVeinMap.value = maps.veinMap;
          u.uPrevVeinMap.value = maps.veinMap;
          u.uImageAspect.value = maps.aspect;
          u.uPrevImageAspect.value = maps.aspect;
          u.uArtistMix.value = 1.0;
          transitionProgressRef.current = 1.0;
        } else {
          // Snapshot current portrait into Prev slot and trigger a single GPU A -> B slide transition
          u.uPrevPortraitNormalMap.value = u.uPortraitNormalMap.value;
          u.uPrevHeightMap.value = u.uHeightMap.value;
          u.uPrevCavityMap.value = u.uCavityMap.value;
          u.uPrevVeinMap.value = u.uVeinMap.value;
          u.uPrevImageAspect.value = u.uImageAspect.value;

          u.uPortraitNormalMap.value = maps.portraitNormalMap;
          u.uWallNormalMap.value = maps.wallNormalMap;
          u.uHeightMap.value = maps.heightMap;
          u.uCavityMap.value = maps.cavityMap;
          u.uVeinMap.value = maps.veinMap;
          u.uImageAspect.value = maps.aspect;
          u.uSlideDir.value = slideDirectionRef.current;
          u.uArtistMix.value = 0.0;
          transitionProgressRef.current = 0.0;
        }

        shaderMatRef.current.needsUpdate = true;
      })
      .catch((err) => console.error('Failed to generate portrait relief maps:', err));
    return () => {
      mounted = false;
    };
  }, [portraitUrl]);

  // Smoothly cross-fade and recrystallize material maps when activeMaterial changes
  useEffect(() => {
    if (!shaderMatRef.current) return;
    if (activeMaterial.id === activeMaterialIdRef.current) return;

    const u = shaderMatRef.current.uniforms;
    // Snapshot current active material values into Prev slot
    u.uPrevMaterialMap.value = u.uCurrMaterialMap.value;
    u.uPrevScale.value = u.uCurrScale.value;
    u.uPrevNormalStr.value = u.uCurrNormalStr.value;
    u.uPrevAlbedoStr.value = u.uCurrAlbedoStr.value;
    u.uPrevGlint.value = u.uCurrGlint.value;
    u.uPrevContrast.value.copy(u.uCurrContrast.value);
    u.uPrevBaseColor.value.copy(u.uCurrBaseColor.value);
    u.uPrevTorchStr.value = u.uCurrTorchStr.value;

    // Bind incoming material
    const newTex = getMaterialTexture(activeMaterial.textureUrl);
    u.uCurrMaterialMap.value = newTex;
    u.uCurrScale.value = activeMaterial.scale;
    u.uCurrNormalStr.value = activeMaterial.normalStrength;
    u.uCurrAlbedoStr.value = activeMaterial.albedoStrength;
    u.uCurrGlint.value = activeMaterial.mineralGlint;
    u.uCurrContrast.value.set(activeMaterial.contrastRange[0], activeMaterial.contrastRange[1]);
    u.uCurrBaseColor.value.set(...activeMaterial.baseColor);
    u.uCurrTorchStr.value = activeMaterial.torchStrength ?? 1.0;

    u.uMaterialSlideDir.value = materialSlideDirection;
    u.uMaterialMix.value = 0.0;
    materialTransitionProgressRef.current = 0.0;
    activeMaterialIdRef.current = activeMaterial.id;

    shaderMatRef.current.needsUpdate = true;
  }, [activeMaterial, materialSlideDirection]);
  // 2. 将鼠标默认坐标设为首页 logo 处（个性签名）
  const mouseTarget = useRef<THREE.Vector2>(getHeroLogoNDC());
  const smoothedMouse = useRef<THREE.Vector2>(getHeroLogoNDC());

  useEffect(() => {
    let hasUserMoved = false;

    // 校准至首页个性签名 Logo 准确坐标
    const syncLogoPosition = () => {
      if (hasUserMoved) return;
      const logoPos = getHeroLogoNDC();
      mouseTarget.current.copy(logoPos);
      smoothedMouse.current.copy(logoPos);
    };

    syncLogoPosition();
    const timer = setTimeout(syncLogoPosition, 100);

    const handlePointerMove = (e: PointerEvent) => {
      hasUserMoved = true;
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -(e.clientY / window.innerHeight) * 2 + 1;
      mouseTarget.current.set(x, y);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('resize', syncLogoPosition);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', syncLogoPosition);
    };
  }, []);

  const planeWidth = viewport.width * 1.04;
  const planeHeight = viewport.height * 1.04;
  const planeAspect = planeWidth / planeHeight;

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.1);

    const lerpFactor = 1.0 - Math.exp(-4.5 * dt);
    smoothedMouse.current.lerp(mouseTarget.current, lerpFactor);

    const uvX = smoothedMouse.current.x * 0.5 + 0.5;
    const uvY = smoothedMouse.current.y * 0.5 + 0.5;

    // Advance GPU Horizontal Artist Transition (duration ~ 1.1s with smooth ease-out)
    if (transitionProgressRef.current < 1.0) {
      transitionProgressRef.current = Math.min(1.0, transitionProgressRef.current + dt * 0.92);
    }
    const rawT = transitionProgressRef.current;
    const easedArtistMix = 1.0 - Math.pow(1.0 - rawT, 3.2);

    // Advance GPU Horizontal Material Recrystallization (duration ~ 1.0s with smooth ease-out)
    if (materialTransitionProgressRef.current < 1.0) {
      materialTransitionProgressRef.current = Math.min(1.0, materialTransitionProgressRef.current + dt * 1.0);
    }
    const rawMatT = materialTransitionProgressRef.current;
    const easedMaterialMix = 1.0 - Math.pow(1.0 - rawMatT, 3.2);

    // 1. Manage Low-Frequency Autonomous Random Pulses (when enabled)
    let dominantPulse: AutonomousPulse | null = null;
    let maxPulseEnv = 0;

    if (ambientPulseEnabled && hotspots.length > 0) {
      nextPulseTimerRef.current -= dt;
      if (nextPulseTimerRef.current <= 0 && pulsesRef.current.length < 2) {
        let pickIdx = Math.floor(Math.random() * hotspots.length);
        if (pickIdx === lastHotspotIdxRef.current) {
          pickIdx = (pickIdx + 1) % hotspots.length;
        }
        lastHotspotIdxRef.current = pickIdx;
        const [hx, hy] = hotspots[pickIdx];

        pulsesRef.current.push({
          uvX: hx + (Math.random() - 0.5) * 0.08,
          uvY: hy + (Math.random() - 0.5) * 0.08,
          age: 0,
          duration: 2.2 + Math.random() * 2.2,
          radius: 0.11 + Math.random() * 0.03,
          intensity: 0.72 + Math.random() * 0.18,
        });

        nextPulseTimerRef.current = 2.6 + Math.random() * 1.6;
      }
    }

    const activePulses: AutonomousPulse[] = [];
    for (const p of pulsesRef.current) {
      p.age += dt;
      if (p.age < p.duration) {
        activePulses.push(p);
        const normAge = p.age / p.duration;
        const env = Math.sin(normAge * Math.PI);
        if (env > maxPulseEnv) {
          maxPulseEnv = env;
          dominantPulse = p;
        }
      }
    }
    pulsesRef.current = activePulses;

    // 2. Update Asymmetric Reveal Field (Optimized with early squared distance threshold)
    const attackRate = 12.0;
    const decayRate = 0.26;
    const cursorRadius = isPlaying ? 0.24 : 0.20;
    const cursorRadiusSq = cursorRadius * cursorRadius;

    const pulseData = activePulses.map((p) => ({
      uvX: p.uvX,
      uvY: p.uvY,
      radius: p.radius,
      radSq: p.radius * p.radius,
      spatialIntensity: Math.sin((p.age / p.duration) * Math.PI) * p.intensity,
    }));

    for (let y = 0; y < GRID_SIZE; y++) {
      const gv = y / (GRID_SIZE - 1);
      const dy = gv - uvY;
      const dy2 = dy * dy;

      for (let x = 0; x < GRID_SIZE; x++) {
        const gu = x / (GRID_SIZE - 1);
        const idx = y * GRID_SIZE + x;

        const dx = (gu - uvX) * planeAspect;
        const d2 = dx * dx + dy2;
        let targetVal = 0.0;

        if (d2 < cursorRadiusSq) {
          const dist = Math.sqrt(d2);
          const t = 1.0 - dist / cursorRadius;
          targetVal = t * t * (3.0 - 2.0 * t);
        }

        for (let i = 0; i < pulseData.length; i++) {
          const item = pulseData[i];
          const pdx = (gu - item.uvX) * planeAspect;
          const pdy = gv - item.uvY;
          const pd2 = pdx * pdx + pdy * pdy;
          if (pd2 < item.radSq) {
            const pDist = Math.sqrt(pd2);
            const pt = 1.0 - pDist / item.radius;
            const pSpatial = pt * pt * (3.0 - 2.0 * pt);
            const pVal = pSpatial * item.spatialIntensity;
            if (pVal > targetVal) {
              targetVal = pVal;
            }
          }
        }

        const currentVal = revealFloatGrid[idx];
        let nextVal: number;
        if (targetVal > currentVal) {
          nextVal = currentVal + (targetVal - currentVal) * Math.min(1.0, attackRate * dt);
        } else {
          const linearDrop = decayRate * dt * 0.45;
          const expDrop = (currentVal - targetVal) * decayRate * dt * 0.85;
          nextVal = Math.max(targetVal, currentVal - (linearDrop + expDrop));
        }

        revealFloatGrid[idx] = nextVal;
        const b = Math.min(255, Math.max(0, Math.floor(nextVal * 255)));
        const bIdx = idx * 4;
        revealBytes[bIdx] = b;
        revealBytes[bIdx + 1] = b;
        revealBytes[bIdx + 2] = b;
      }
    }
    trailTexture.needsUpdate = true;

    if (shaderMatRef.current) {
      const u = shaderMatRef.current.uniforms;
      const targetTheme = themeMode === 'alabaster' ? 1.0 : 0.0;
      if (isInitialThemeMountRef.current) {
        u.uTheme.value = targetTheme;
        isInitialThemeMountRef.current = false;
      } else {
        u.uTheme.value = THREE.MathUtils.lerp(u.uTheme.value, targetTheme, dt * 4.5);
      }
      u.uIsPlaying.value = THREE.MathUtils.lerp(u.uIsPlaying.value, isPlaying ? 1.0 : 0.0, dt * 4);
      u.uPlaneAspect.value = planeAspect;
      u.uArtistMix.value = easedArtistMix;
      u.uMaterialMix.value = easedMaterialMix;

      const worldX = smoothedMouse.current.x * viewport.width * 0.52;
      const worldY = smoothedMouse.current.y * viewport.height * 0.52;
      u.uLightPos.value.set(worldX, worldY, 1.15);
      u.uMouseUv.value.set(uvX, uvY);

      if (dominantPulse) {
        const pWorldX = (dominantPulse.uvX * 2.0 - 1.0) * viewport.width * 0.52;
        const pWorldY = (dominantPulse.uvY * 2.0 - 1.0) * viewport.height * 0.52;
        u.uPulseLightPos.value.lerp(new THREE.Vector3(pWorldX, pWorldY, 1.25), dt * 4);
        u.uPulseStrength.value = THREE.MathUtils.lerp(
          u.uPulseStrength.value,
          maxPulseEnv * dominantPulse.intensity,
          dt * 4
        );
      } else {
        u.uPulseStrength.value = THREE.MathUtils.lerp(u.uPulseStrength.value, 0.0, dt * 3);
      }
    }

    if (meshRef.current) {
      // Subtle 3D Y-axis rotational bank when horizontally switching artists
      const transitionBankY = Math.sin(rawT * Math.PI) * slideDirection * -0.045;
      const targetRotX = -smoothedMouse.current.y * 0.018;
      const targetRotY = smoothedMouse.current.x * 0.022 + transitionBankY;
      meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, targetRotX, dt * 3);
      meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, targetRotY, dt * 4.5);

      const targetY = scrollProgress * 0.28;
      meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, targetY, dt * 4);
    }
  });

  return (
    <mesh ref={meshRef} position={[0, 0, 0]} scale={[planeWidth, planeHeight, 1]}>
      <planeGeometry args={[1, 1, 320, 210]} />
      <shaderMaterial
        ref={shaderMatRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
      />
    </mesh>
  );
}

export const BasReliefCanvas: React.FC<BasReliefSceneProps> = ({
  portraitUrl,
  slideDirection,
  activeMaterial = defaultMaterial,
  materialSlideDirection = 1,
  hotspots,
  isPlaying,
  scrollProgress,
  themeMode,
  ambientPulseEnabled,
}) => {
  return (
    <div
      className={`fixed inset-0 z-0 pointer-events-none select-none overflow-hidden transition-colors duration-700 ${
        themeMode === 'alabaster' ? 'bg-[#eae8e3]' : 'bg-[#0b0b0c]'
      }`}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 4.2], fov: 40, near: 0.1, far: 25 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl, scene }) => {
          const clearHex = themeMode === 'alabaster' ? '#eae8e3' : '#0b0b0c';
          gl.setClearColor(clearHex, 1);
          scene.background = new THREE.Color(clearHex);
        }}
      >
        <SculpturalBasRelief
          portraitUrl={portraitUrl}
          slideDirection={slideDirection}
          activeMaterial={activeMaterial}
          materialSlideDirection={materialSlideDirection}
          hotspots={hotspots}
          isPlaying={isPlaying}
          scrollProgress={scrollProgress}
          themeMode={themeMode}
          ambientPulseEnabled={ambientPulseEnabled}
        />
      </Canvas>
    </div>
  );
};
