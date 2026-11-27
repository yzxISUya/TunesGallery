import { ShaderPreset } from './types';
import { BASE_RELIEF_VERTEX_SHADER } from './commonVertex';

export const SOFT_CONE_FAST_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uPortraitNormalMap;
  uniform sampler2D uPrevPortraitNormalMap;
  uniform sampler2D uWallNormalMap;
  uniform sampler2D uHeightMap;
  uniform sampler2D uPrevHeightMap;
  uniform sampler2D uShadowHeightMap;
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
  uniform vec2 uWorldToPortraitUv;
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

  float decodeHeight16Lod0(sampler2D tex, vec2 uv) {
    vec4 raw = textureLod(tex, uv, 0.0);
    return (raw.r * 65280.0 + raw.g * 255.0) / 65535.0;
  }

  void main() {
    // High-precision reveal mask from floating-point field + horizontal transition wave
    float fieldVal = textureLod(uTrailMap, vUv, 0.0).r;
    float reveal = max(smoothstep(0.02, 0.70, fieldVal), vWaveSweep * 0.82);

    // Uniform fast-path: skip outgoing artist texture fetches during the 99% static viewing time
    float rawHeight = decodeHeight16Lod0(uHeightMap, vPortraitUv);
    float cavity = textureLod(uCavityMap, vPortraitUv, 0.0).r;
    float vein = textureLod(uVeinMap, vPortraitUv, 0.0).r;
    vec3 portraitN = textureLod(uPortraitNormalMap, vPortraitUv, 0.0).rgb * 2.0 - 1.0;

    if (uArtistMix < 0.999) {
      float prevWeight = 1.0 - smoothstep(0.0, 0.72, uArtistMix);
      float currWeight = smoothstep(0.18, 1.0, uArtistMix);

      float prevRawH = decodeHeight16Lod0(uPrevHeightMap, vPrevPortraitUv);
      rawHeight = prevRawH * prevWeight + rawHeight * currWeight;

      float prevCavity = textureLod(uPrevCavityMap, vPrevPortraitUv, 0.0).r;
      cavity = mix(prevCavity, cavity, currWeight);

      float prevVein = textureLod(uPrevVeinMap, vPrevPortraitUv, 0.0).r;
      vein = mix(prevVein, vein, uArtistMix);

      vec3 prevPortraitN = textureLod(uPrevPortraitNormalMap, vPrevPortraitUv, 0.0).rgb * 2.0 - 1.0;
      portraitN = normalize(mix(
        mix(vec3(0.0, 0.0, 1.0), prevPortraitN, prevWeight),
        portraitN,
        currWeight
      ));
    } else {
      portraitN = normalize(portraitN);
    }

    float height = rawHeight * reveal;
    vec3 wallN = textureLod(uWallNormalMap, vUv, 0.0).rgb * 2.0 - 1.0;
    vec3 blendedN = mix(wallN, portraitN, reveal);

    // Square isotropic UV coordinates for current material
    vec2 currMatUv = vUv * vec2(uPlaneAspect * uCurrScale, uCurrScale);
    vec3 currTexRgb = texture2D(uCurrMaterialMap, currMatUv).rgb;

    float rawCurr = dot(currTexRgb, vec3(0.299, 0.587, 0.114));
    float currSpanInv = 1.0 / max(0.001, uCurrContrast.y - uCurrContrast.x);
    float currGrain = clamp((rawCurr - uCurrContrast.x) * currSpanInv, 0.0, 1.0);

    float eps = 0.0035;
    float rawCurrR = dot(texture2D(uCurrMaterialMap, currMatUv + vec2(eps, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
    float rawCurrU = dot(texture2D(uCurrMaterialMap, currMatUv + vec2(0.0, eps)).rgb, vec3(0.299, 0.587, 0.114));
    float currR = clamp((rawCurrR - uCurrContrast.x) * currSpanInv, 0.0, 1.0);
    float currU = clamp((rawCurrU - uCurrContrast.x) * currSpanInv, 0.0, 1.0);
    vec2 currGrad = vec2(currGrain - currR, currGrain - currU) * 32.0;

    float microGrain = currGrain;
    vec2 microGrad = currGrad;
    vec3 blendedTexColor = currTexRgb;
    float matWaveBand = 0.0;

    // Uniform fast-path: only sample outgoing material (3 mipmapped fetches) during 1s material switch
    if (uMaterialMix < 0.999) {
      vec2 prevMatUv = vUv * vec2(uPlaneAspect * uPrevScale, uPrevScale);
      vec3 prevTexRgb = texture2D(uPrevMaterialMap, prevMatUv).rgb;
      float prevSpanInv = 1.0 / max(0.001, uPrevContrast.y - uPrevContrast.x);
      float rawPrev = dot(prevTexRgb, vec3(0.299, 0.587, 0.114));
      float prevGrain = clamp((rawPrev - uPrevContrast.x) * prevSpanInv, 0.0, 1.0);

      float rawPrevR = dot(texture2D(uPrevMaterialMap, prevMatUv + vec2(eps, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
      float rawPrevU = dot(texture2D(uPrevMaterialMap, prevMatUv + vec2(0.0, eps)).rgb, vec3(0.299, 0.587, 0.114));
      float prevR = clamp((rawPrevR - uPrevContrast.x) * prevSpanInv, 0.0, 1.0);
      float prevU = clamp((rawPrevU - uPrevContrast.x) * prevSpanInv, 0.0, 1.0);
      vec2 prevGrad = vec2(prevGrain - prevR, prevGrain - prevU) * 32.0;

      float matWaveCenter = uMaterialSlideDir > 0.0 ? (1.15 - uMaterialMix * 1.3) : (-0.15 + uMaterialMix * 1.3);
      float matWaveDist = abs(vUv.x - matWaveCenter);
      matWaveBand = exp(-matWaveDist * matWaveDist * 24.0) * sin(uMaterialMix * 3.14159265);

      float prevMatWeight = 1.0 - smoothstep(0.0, 0.72, uMaterialMix);
      float currMatWeight = smoothstep(0.18, 1.0, uMaterialMix);

      microGrain = prevGrain * prevMatWeight + currGrain * currMatWeight;
      microGrad = prevGrad * prevMatWeight + currGrad * currMatWeight;
      blendedTexColor = prevTexRgb * prevMatWeight + currTexRgb * currMatWeight;
    }

    float microNormalStr = mix(uPrevNormalStr, uCurrNormalStr, uMaterialMix);
    float microAlbedoStr = mix(uPrevAlbedoStr, uCurrAlbedoStr, uMaterialMix);
    float matGlint = mix(uPrevGlint, uCurrGlint, uMaterialMix);
    float torchStr = mix(uPrevTorchStr, uCurrTorchStr, uMaterialMix);
    vec3 blendedBaseColor = mix(uPrevBaseColor, uCurrBaseColor, uMaterialMix);

    float microWeight = mix(0.85, 1.15, reveal);
    vec3 perturbedN = vec3(blendedN.xy * mix(0.8, 1.25, reveal) + microGrad * (microNormalStr * microWeight), blendedN.z);
    vec3 normal = normalize(perturbedN);

    // Primary 3D Flashlight vector from surface to cursor point light
    vec3 lightVec = uLightPos - vWorldPos;
    float dist = length(lightVec);
    vec3 lightDir = lightVec / max(dist, 1e-4);

    // Secondary soft illumination for autonomous random pulses
    vec3 pulseVec = uPulseLightPos - vWorldPos;
    float pulseDist = length(pulseVec);
    vec3 pulseDir = pulseVec / max(pulseDist, 1e-4);
    float pulseFalloff = smoothstep(2.4, 0.2, pulseDist) * uPulseStrength;

    // Torch falloff combines direct cursor proximity, lingering reveal glow, and transition waves
    float directTorch = smoothstep(2.15, 0.15, dist) * torchStr;
    float torchFalloff = max(
      max(directTorch, fieldVal * 0.95),
      max(vWaveSweep * 0.9, matWaveBand * 0.95)
    );

    // =========================================================================
    // FAST 8-TAP HORIZON SOFT-CONE SHADOW ON 512px R16F CACHE-RESIDENT TEXTURE
    // - Uses explicit zero-derivative textureLod(..., 0.0) so D3D11/ANGLE emits true hardware [branch]
    // - Tight gate (reveal > 0.01 && directTorch > 0.008) skips ~88% of screen including fading trails
    // - Pure FMA quadratic stride replaces slow SFU pow()
    // =========================================================================
    float selfShadow = 1.0;
    if (reveal > 0.01 && directTorch > 0.008) {
      float xyDist = length(lightVec.xy);
      float shadowBaseH = textureLod(uShadowHeightMap, vPortraitUv, 0.0).r;
      float sculpturalDepth = 1.35;
      float raySlopeH = max(lightVec.z, 0.32) / (sculpturalDepth * max(xyDist, 1e-4));
      float maxReachH = max(1.0 - shadowBaseH, 0.015);
      float maxWorldReach = min(maxReachH / raySlopeH, 0.34);

      if (maxWorldReach > 0.0015 && xyDist > 0.002) {
        vec2 maxUvDelta = (lightVec.xy / xyDist) * maxWorldReach * uWorldToPortraitUv;
        float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        float occ = 0.0;

        for (int i = 0; i < 8; i++) {
          float frac = (float(i) + 0.10 + 0.90 * ign) * 0.125;
          // Single-FMA quadratic bias (near-dense, far-wide) with zero SFU pow() overhead
          float t = frac * (0.35 + 0.65 * frac);
          float worldStep = maxWorldReach * t;

          vec2 sampleUv = clamp(vPortraitUv + maxUvDelta * t, 0.002, 0.998);
          float sampleH = textureLod(uShadowHeightMap, sampleUv, 0.0).r;

          float rayH = shadowBaseH + worldStep * raySlopeH + 0.0020;
          float invPenumbra = 1.0 / (0.015 + 0.25 * worldStep);
          float distFade = max(0.38, 1.0 - worldStep * 1.75);
          float stepOcc = clamp((sampleH - rayH) * invPenumbra, 0.0, 1.0) * distFade;

          occ = max(occ, stepOcc);
        }

        // Seamless C1 fade to 1.0 at the directTorch=0.008 early-out boundary
        // Theme-adaptive shadow floor: 0.34 airy museum bounce in Alabaster vs 0.07 deep Chiaroscuro in Obsidian!
        float shadowFade = smoothstep(0.008, 0.12, directTorch);
        float shapedOcc = occ * occ * (3.0 - 2.0 * occ);
        float shadowFloor = mix(0.07, 0.34, uTheme);
        selfShadow = mix(1.0, shadowFloor, shapedOcc * reveal * shadowFade);
      }
    }

    // Micro-occlusion from cavity map inside revealed sculpt
    float microAo = mix(1.0, 0.72 + 0.28 * cavity, reveal);

    // Diffuse & Specular
    float diff = max(dot(normal, lightDir), 0.0) * selfShadow * microAo;
    float pulseDiff = max(dot(normal, pulseDir), 0.0) * pulseFalloff * microAo;

    vec3 keyDir = normalize(vec3(-0.45, 0.62, 0.65));
    float keyDiff = max(dot(normal, keyDir), 0.0) * microAo;

    vec3 viewDir = normalize(vec3(0.0, 0.0, 4.2) - vWorldPos);
    vec3 halfDir = normalize(lightDir + viewDir);
    float spec = pow(max(dot(normal, halfDir), 0.0), 22.0) * selfShadow;

    float edgeSlope = clamp(length(normal.xy), 0.0, 1.0);

    // =========================================================================
    // MODE A: OBSIDIAN DARK MARBLE & VOLCANIC BASALT (Dramatic Chiaroscuro)
    // =========================================================================
    vec3 darkStoneAlbedo = blendedBaseColor * clamp(1.0 + (microGrain - 0.5) * microAlbedoStr * 1.5, 0.45, 1.75);
    vec3 darkWall = darkStoneAlbedo;
    // Lift all carved portrait planes (including lower cheeks/philtrum receiving cast shadows) while keeping flat wall dark!
    float portraitPresence = smoothstep(0.008, 0.048, rawHeight) * reveal;
    float sculptLift = clamp(portraitPresence * 0.50 + height * 0.56 + vein * 0.16 * reveal, 0.0, 1.0);
    vec3 sculptedStone = mix(darkWall, darkWall * 3.2 + vec3(0.22, 0.208, 0.194), sculptLift);

    float mineralGlint = 0.65 + matGlint * pow(microGrain, 2.2);

    vec3 darkLit = darkWall * 0.75;
    float wallDarkTorch = max(dot(normal, lightDir), 0.0) * directTorch * 0.025;
    darkLit += wallDarkTorch;

    // Occlude studio fill light by selfShadow inside torch zone so cast shadows stay deep Caravaggio black!
    float darkShadowedKey = keyDiff * mix(1.0, selfShadow, clamp(directTorch * 1.5, 0.0, 0.94));
    float darkDirectTerm = (darkShadowedKey * 0.24 + (diff * torchStr * 1.18 + pulseDiff * 0.72)) * reveal * (0.35 + 0.65 * torchFalloff);
    darkLit += sculptedStone * darkDirectTerm;
    darkLit += vec3(0.50, 0.43, 0.36) * spec * (0.15 + 0.85 * portraitPresence) * torchFalloff * (0.35 + edgeSlope * 0.65) * (mineralGlint * torchStr);

    float crackMask = pow(vein, 2.8) * max(max(smoothstep(1.35, 0.08, dist), pulseFalloff * 0.7), max(vWaveSweep * 0.9, matWaveBand * 0.95)) * reveal;
    vec3 crackGlow = vec3(1.0, 0.82, 0.52) * crackMask * (0.65 + uIsPlaying * 0.35);

    vec3 finalDark = clamp(darkLit + crackGlow, 0.012, 0.75);

    // =========================================================================
    // MODE B: CARRARA MARBLE, ALABASTER PLASTER & TRAVERTINE STONE
    // =========================================================================
    float microModulation = (microGrain - 0.5) * microAlbedoStr;
    vec3 lightStoneAlbedo = blendedBaseColor * (0.80 + 0.20 * blendedTexColor) * (1.0 + microModulation);

    float baseNdotL = 0.64;
    float wallSlope = (keyDiff - baseNdotL) * 0.45;
    float sculptSlope = ((keyDiff - baseNdotL) * 0.40 + (diff * torchStr + pulseDiff * 0.6 - 0.5) * 0.42 * torchFalloff);
    float slopeDelta = mix(wallSlope, sculptSlope, reveal);

    float cursorShadowWeight = smoothstep(2.65, 0.20, dist) * torchStr;
    float shadowDarkening = (1.0 - selfShadow) * 0.25 * reveal * (0.28 + 0.72 * cursorShadowWeight);

    float wallTorchLuminance = max(dot(normal, lightDir), 0.0) * directTorch * 0.18;

    float sculpturalLuminance = 1.0 + slopeDelta - shadowDarkening + wallTorchLuminance;
    vec3 lightLit = lightStoneAlbedo * sculpturalLuminance;
    lightLit += vec3(0.045, 0.036, -0.01) * edgeSlope * (0.35 + 0.65 * reveal) * torchFalloff;

    vec3 finalLight = clamp(lightLit, 0.18, 0.98);

    vec3 color = mix(finalDark, finalLight, uTheme);
    gl_FragColor = vec4(color, 1.0);
  }
`;

export const softConeFastShader: ShaderPreset = {
  id: 'soft-cone-fast',
  roman: 'I',
  name: '极速柔光软影',
  shortLabel: 'Soft Cone Fast',
  englishName: 'SOFT CONE FAST',
  description: '512px 半精度阴影图 + 8 步无 pow 零导数硬件早退，兼具无残影软阴影与高帧率。',
  vertexShader: BASE_RELIEF_VERTEX_SHADER,
  fragmentShader: SOFT_CONE_FAST_FRAGMENT_SHADER,
};
