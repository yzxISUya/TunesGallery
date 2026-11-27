import { ShaderPreset } from './types';
import { BASE_RELIEF_VERTEX_SHADER } from './commonVertex';

export const SONIC_CONTOURS_FRAGMENT_SHADER = /* glsl */ `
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
  uniform float uTheme; // 0.0 = Obsidian Dark Vinyl/Gold, 1.0 = Alabaster Copperplate Engraving
  uniform float uIsPlaying;
  uniform float uSonicPhase;
  uniform float uArtistMix;

  varying vec2 vUv;
  varying vec2 vPortraitUv;
  varying vec2 vPrevPortraitUv;
  varying vec3 vWorldPos;
  varying float vWaveSweep;

  // 等高线疏密主参数：数值越小线条越稀疏留白，数值越大越密集（推荐区间：16.0 ~ 48.0）
  const float CONTOUR_DENSITY = 20.0;
  // 等高线整体粗细倍率：1.0 为原细线基准，数值越大线条越粗（推荐区间：0.80 ~ 2.20）
  const float CONTOUR_THICKNESS = 1.8;
  // 浅色主题（白石膏/白大理石）等高线颜色：RGB 数值越大越浅灰，越小越深黑（0.0=纯黑，0.5=中灰，0.88=接近石膏底色）
  const vec3 LIGHT_CONTOUR_COLOR = vec3(0.40, 0.40, 0.40);
  // 浅色主题等高线浓度（不透明度倍率）：越小越淡雅柔和，越大对比越强（推荐区间：0.35 ~ 1.0）
  const float LIGHT_CONTOUR_OPACITY = 0.80;

  float decodeHeight16Lod0(sampler2D tex, vec2 uv) {
    vec4 raw = textureLod(tex, uv, 0.0);
    return (raw.r * 65280.0 + raw.g * 255.0) / 65535.0;
  }

  void main() {
    float fieldVal = textureLod(uTrailMap, vUv, 0.0).r;
    float reveal = max(smoothstep(0.02, 0.70, fieldVal), vWaveSweep * 0.82);

    // 1. Decode 16-bit sculptural height & surface attributes (uniform fast-path when static)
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

    // =========================================================================
    // SCREEN-SPACE ANTI-ALIASED GUILLOCHE / VINYL TOPOGRAPHIC CONTOUR FIELD
    // Evaluated in uniform control flow so hardware dFdx/dFdy (fwidth) is 100% exact
    // =========================================================================
    // Adjustable contour density + every 4th line emphasized as a primary anatomical contour
    float hPhase = rawHeight * CONTOUR_DENSITY - uSonicPhase * 0.62;
    float fwMinor = fwidth(hPhase);
    float distMinor = abs(fract(hPhase - 0.5) - 0.5) / max(fwMinor, 1e-4);

    float hMajor = hPhase * 0.25;
    float fwMajor = fwMinor * 0.25;
    float distMajor = abs(fract(hMajor - 0.5) - 0.5) / max(fwMajor, 1e-4);

    // Suppress flat background puddles (scaled to rawHeight gradient so sparse density never clips cheeks/forehead)
    float rawSlopeFw = fwidth(rawHeight);
    float flatGuard = smoothstep(0.00012, 0.00048, rawSlopeFw);
    float widthGuardScale = max(CONTOUR_THICKNESS * 0.85, 1.0);
    float moireGuardMinor = 1.0 - smoothstep(0.38, 0.82, fwMinor * widthGuardScale);
    float moireGuardMajor = 1.0 - smoothstep(0.42, 0.88, fwMajor * widthGuardScale);
    float portraitSilhouette = smoothstep(0.010, 0.048, rawHeight) * reveal;

    float height = rawHeight * reveal;
    vec3 wallN = textureLod(uWallNormalMap, vUv, 0.0).rgb * 2.0 - 1.0;
    vec3 blendedN = mix(wallN, portraitN, reveal);

    // 2. Material grain & tactile stone/paper surface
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

    // 3. Cursor Flashlight & Fast 8-Tap Soft-Cone Self-Shadowing
    vec3 lightVec = uLightPos - vWorldPos;
    float dist = length(lightVec);
    vec3 lightDir = lightVec / max(dist, 1e-4);

    vec3 pulseVec = uPulseLightPos - vWorldPos;
    float pulseDist = length(pulseVec);
    vec3 pulseDir = pulseVec / max(pulseDist, 1e-4);
    float pulseFalloff = smoothstep(2.4, 0.2, pulseDist) * uPulseStrength;

    float directTorch = smoothstep(2.15, 0.15, dist) * torchStr;
    float torchFalloff = max(
      max(directTorch, fieldVal * 0.95),
      max(vWaveSweep * 0.9, matWaveBand * 0.95)
    );

    float selfShadow = 1.0;
    if (reveal > 0.01 && directTorch > 0.008) {
      float xyDist = length(lightVec.xy);
      float shadowBaseH = textureLod(uShadowHeightMap, vPortraitUv, 0.0).r;
      float raySlopeH = max(lightVec.z, 0.32) / (1.35 * max(xyDist, 1e-4));
      float maxReachH = max(1.0 - shadowBaseH, 0.015);
      float maxWorldReach = min(maxReachH / raySlopeH, 0.34);

      if (maxWorldReach > 0.0015 && xyDist > 0.002) {
        vec2 maxUvDelta = (lightVec.xy / xyDist) * maxWorldReach * uWorldToPortraitUv;
        float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        float occ = 0.0;

        for (int i = 0; i < 8; i++) {
          float frac = (float(i) + 0.10 + 0.90 * ign) * 0.125;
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

        float shadowFade = smoothstep(0.008, 0.12, directTorch);
        float shapedOcc = occ * occ * (3.0 - 2.0 * occ);
        float shadowFloor = mix(0.08, 0.36, uTheme);
        selfShadow = mix(1.0, shadowFloor, shapedOcc * reveal * shadowFade);
      }
    }

    float microAo = mix(1.0, 0.68 + 0.32 * cavity, reveal);
    float diff = max(dot(normal, lightDir), 0.0) * selfShadow * microAo;
    float pulseDiff = max(dot(normal, pulseDir), 0.0) * pulseFalloff * microAo;

    vec3 keyDir = normalize(vec3(-0.45, 0.62, 0.65));
    float keyDiff = max(dot(normal, keyDir), 0.0) * microAo;

    vec3 viewDir = normalize(vec3(0.0, 0.0, 4.2) - vWorldPos);
    vec3 halfDir = normalize(lightDir + viewDir);
    float spec = pow(max(dot(normal, halfDir), 0.0), 26.0) * selfShadow;

    // =========================================================================
    // CHIAROSCURO ENGRAVED LINE-WEIGHT MODULATION
    // Classical intaglio rule: lines swell thicker in shadowed folds & cavities,
    // and thin out delicately across bright highlights facing the torch!
    // =========================================================================
    float lightExposure = clamp(diff * torchStr * 0.85 + keyDiff * 0.35 + pulseDiff * 0.5, 0.0, 1.0);
    float shadowSwell = mix(1.28, 0.58, lightExposure) * mix(1.22, 0.88, cavity);

    float minorHalfWidth = 0.36 * CONTOUR_THICKNESS * shadowSwell;
    float majorHalfWidth = 0.70 * CONTOUR_THICKNESS * shadowSwell;

    float minorLine = (1.0 - smoothstep(minorHalfWidth - 0.48, minorHalfWidth + 0.48, distMinor)) * flatGuard * moireGuardMinor;
    float majorLine = (1.0 - smoothstep(majorHalfWidth - 0.52, majorHalfWidth + 0.52, distMajor)) * flatGuard * moireGuardMajor;

    // Harmonic audio pulse shimmer traveling along contours when music plays
    float sonicWave = 0.5 + 0.5 * sin(rawHeight * 18.0 - uSonicPhase * 3.2);
    float audioAccent = mix(1.0, 0.82 + 0.34 * sonicWave, uIsPlaying);

    float contourStrength = max(minorLine * 0.52, majorLine * 0.94) * portraitSilhouette * audioAccent;

    // Anisotropic vinyl groove reflection: glints where light aligns perpendicular to contour tangent
    vec2 contourNormal2D = normalize(portraitN.xy + vec2(1e-4));
    vec2 lightDir2D = normalize(lightVec.xy + vec2(1e-4));
    float grooveAniso = pow(abs(dot(contourNormal2D, lightDir2D)), 4.0) * smoothstep(0.04, 0.35, length(portraitN.xy));

    // =========================================================================
    // MODE A: NOCTURNAL VINYL & GILDED SONIC CONTOURS (Obsidian Dark Theme)
    // =========================================================================
    vec3 darkStoneAlbedo = blendedBaseColor * clamp(1.0 + (microGrain - 0.5) * microAlbedoStr * 1.45, 0.45, 1.75);
    float sculptLift = clamp(portraitSilhouette * 0.46 + height * 0.54, 0.0, 1.0);
    vec3 sculptedDark = mix(darkStoneAlbedo, darkStoneAlbedo * 2.6 + vec3(0.14, 0.13, 0.12), sculptLift);

    vec3 darkLit = darkStoneAlbedo * 0.75 + max(dot(normal, lightDir), 0.0) * directTorch * 0.025;
    float darkShadowedKey = keyDiff * mix(1.0, selfShadow, clamp(directTorch * 1.5, 0.0, 0.94));
    // Sculptural volume with deep cast shadows underneath luminous sonic grooves
    darkLit += sculptedDark * (darkShadowedKey * 0.18 + (diff * torchStr * 0.82 + pulseDiff * 0.65)) * reveal * (0.35 + 0.65 * torchFalloff);

    // Platinum-ivory minor grooves transitioning into warm antique gold on sunlit major contours;
    // Grooves inside cast selfShadow dim sharply so the 3D shadow silhouette cuts cleanly across contours!
    vec3 ivoryGroove = vec3(0.68, 0.64, 0.58);
    vec3 goldGroove = vec3(0.98, 0.82, 0.52);
    float litAniso = grooveAniso * directTorch * selfShadow;
    float goldMix = clamp(majorLine * 0.65 + litAniso * 0.88 + uIsPlaying * sonicWave * 0.25, 0.0, 1.0);
    vec3 grooveLumColor = mix(ivoryGroove, goldGroove, goldMix);

    float shadowGrooveMask = mix(0.12, 1.0, selfShadow);
    float darkGrooveBoost = (0.30 + 0.70 * torchFalloff) * (shadowGrooveMask + litAniso * 0.65);
    darkLit += grooveLumColor * contourStrength * darkGrooveBoost * 0.78;
    darkLit += vec3(0.55, 0.46, 0.34) * spec * portraitSilhouette * torchFalloff * (0.45 + 0.55 * matGlint) * 0.65;

    // Subtle kintsugi vein resonance
    float crackMask = pow(vein, 3.0) * max(smoothstep(1.25, 0.08, dist), pulseFalloff * 0.6) * reveal;
    darkLit += vec3(1.0, 0.82, 0.52) * crackMask * 0.45;

    vec3 finalDark = clamp(darkLit, 0.012, 0.88);

    // =========================================================================
    // MODE B: LOUVRE COPPERPLATE INTAGLIO ENGRAVING (Alabaster Light Theme)
    // =========================================================================
    float microModulation = (microGrain - 0.5) * microAlbedoStr;
    vec3 lightStoneAlbedo = blendedBaseColor * (0.82 + 0.18 * blendedTexColor) * (1.0 + microModulation);

    float baseNdotL = 0.64;
    float wallSlope = (keyDiff - baseNdotL) * 0.45;
    // Gentle museum paper/plaster relief shading supporting the intaglio linework
    float sculptSlope = ((keyDiff - baseNdotL) * 0.28 + (diff * torchStr + pulseDiff * 0.5 - 0.5) * 0.30 * torchFalloff);
    float slopeDelta = mix(wallSlope, sculptSlope, reveal);

    float cursorShadowWeight = smoothstep(2.65, 0.20, dist) * torchStr;
    float shadowDarkening = (1.0 - selfShadow) * 0.16 * reveal * (0.28 + 0.72 * cursorShadowWeight);
    float wallTorchLuminance = max(dot(normal, lightDir), 0.0) * directTorch * 0.16;

    vec3 lightLit = lightStoneAlbedo * (1.0 + slopeDelta - shadowDarkening + wallTorchLuminance);

    // Soft stone-graphite intaglio linework + subtle embossed paper ridge highlight next to major grooves
    float inkVisibility = clamp(
      contourStrength * LIGHT_CONTOUR_OPACITY * (0.55 + 0.45 * torchFalloff) * (1.05 - 0.22 * grooveAniso * directTorch),
      0.0,
      0.88
    );
    lightLit = mix(lightLit, LIGHT_CONTOUR_COLOR, inkVisibility);
    // Embossed ridge catch-light along major engraved grooves under raking flashlight
    lightLit += vec3(0.055, 0.048, 0.035) * majorLine * grooveAniso * directTorch * portraitSilhouette;

    vec3 finalLight = clamp(lightLit, 0.14, 0.98);

    vec3 color = mix(finalDark, finalLight, uTheme);
    gl_FragColor = vec4(color, 1.0);
  }
`;

export const sonicContoursShader: ShaderPreset = {
  id: 'sonic-contours',
  roman: 'II',
  name: '声波等高线铜版画',
  shortLabel: 'Sonic Contours',
  englishName: 'SONIC CONTOURS',
  description: '基于 fwidth 自适应抗锯齿的黑胶唱纹与古典铜版蚀刻等高线，随音乐播放微幅律动。',
  vertexShader: BASE_RELIEF_VERTEX_SHADER,
  fragmentShader: SONIC_CONTOURS_FRAGMENT_SHADER,
};
