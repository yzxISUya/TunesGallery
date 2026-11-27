import { ShaderPreset } from './types';
import { BASE_RELIEF_VERTEX_SHADER } from './commonVertex';

export const CLASSIC_5TAP_FRAGMENT_SHADER = /* glsl */ `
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
    float shadowFloor = mix(0.08, 0.32, uTheme);
    float selfShadow = clamp(1.0 - shadow * 3.8, shadowFloor, 1.0);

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
    vec3 darkStoneAlbedo = blendedBaseColor * clamp(1.0 + (microGrain - 0.5) * microAlbedoStr * 1.45, 0.45, 1.75);
    vec3 darkWall = darkStoneAlbedo;
    float portraitPresence = smoothstep(0.008, 0.048, rawHeight) * reveal;
    float sculptLift = clamp(portraitPresence * 0.50 + height * 0.56 + vein * 0.16 * reveal, 0.0, 1.0);
    vec3 sculptedStone = mix(darkWall, darkWall * 3.2 + vec3(0.22, 0.208, 0.194), sculptLift);

    // Mineral crystalline glint under specular highlight
    float mineralGlint = 0.65 + matGlint * pow(microGrain, 2.2);

    vec3 darkLit = darkWall * 0.75;
    // Torch illuminates dark stone wall even before full relief displacement
    float wallDarkTorch = max(dot(normal, lightDir), 0.0) * directTorch * 0.025;
    darkLit += wallDarkTorch;

    float darkShadowedKey = keyDiff * mix(1.0, selfShadow, clamp(directTorch * 1.5, 0.0, 0.94));
    darkLit += sculptedStone * (darkShadowedKey * 0.24 + (diff * torchStr * 1.18 + pulseDiff * 0.72)) * reveal * (0.35 + 0.65 * torchFalloff);
    darkLit += vec3(0.50, 0.43, 0.36) * spec * (0.15 + 0.85 * portraitPresence) * torchFalloff * (0.35 + edgeSlope * 0.65) * (mineralGlint * torchStr);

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

export const classic5TapShader: ShaderPreset = {
  id: 'classic-5tap',
  roman: 'IV',
  name: '经典五步步进',
  shortLabel: 'Classic 5-Tap',
  englishName: 'CLASSIC 5-TAP',
  description: '保留初始版 5 步固定跨度离散光线步进着色器，便于随时对比原始光影表现。',
  vertexShader: BASE_RELIEF_VERTEX_SHADER,
  fragmentShader: CLASSIC_5TAP_FRAGMENT_SHADER,
};
