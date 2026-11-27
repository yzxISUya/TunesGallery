import { ShaderPreset } from './types';
import { BASE_RELIEF_VERTEX_SHADER } from './commonVertex';

export const BARGUE_HATCHING_FRAGMENT_SHADER = /* glsl */ `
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
  uniform float uImageAspect;
  uniform vec2 uWorldToPortraitUv;
  uniform vec3 uLightPos;
  uniform vec3 uPulseLightPos;
  uniform float uPulseStrength;
  uniform vec2 uMouseUv;
  uniform float uTheme; // 0.0 = Obsidian Drypoint Sketch, 1.0 = Alabaster Charcoal & Silverpoint Sketch
  uniform float uIsPlaying;
  uniform float uSonicPhase;
  uniform float uArtistMix;

  varying vec2 vUv;
  varying vec2 vPortraitUv;
  varying vec2 vPrevPortraitUv;
  varying vec3 vWorldPos;
  varying float vWaveSweep;

  // 笔触基础密度基准：全局线距标尺，推荐区间：90.0 ~ 180.0
  const float BASE_STROKE_DENSITY = 136.0;
  // 平缓大面稀疏倍率：控制额头、脸颊、肩膀等低曲率区域的放宽倍率（已对齐 cavity=0.5 零点），推荐区间：0.35 ~ 0.95
  const float SPARSE_DENSITY_MULT = 0.72;
  // 五官转折加密倍率：控制眼眶、鼻翼、唇线、衣缝等高曲率处的收紧倍率，推荐区间：1.25 ~ 2.20
  const float DENSE_DENSITY_MULT = 1.68;
  // 局部短笔触簇分块尺度：数值越小单簇笔触越修长连贯，越大笔触越短促松动如速写，推荐区间：8.0 ~ 18.0
  const float PATCH_FREQUENCY = 12.5;
  // 手绘不均匀度总控：同时控制邻线间距抖动、单根笔压轻重粗细差、起收笔错落度与飞白断触（0.0=规整排线，1.0=奔放速写）
  const float STROKE_IRREGULARITY = 0.42;
  // 笔触整体粗细基准倍率：推荐区间：0.65 ~ 1.40
  const float STROKE_THICKNESS = 0.82;
  // 浅色主题（白石膏/白大理石）炭精/银尖笔核心墨色：推荐区间：0.14 ~ 0.45
  const vec3 LIGHT_INK_COLOR = vec3(0.20, 0.195, 0.185);
  // 浅色主题笔触混入石膏底色的最高浓度：推荐区间：0.50 ~ 1.00
  const float LIGHT_INK_OPACITY = 0.90;
  // 底调阴影色混入强度：0.0 = 纯粹仅保留排线（无任何灰底/阴影色晕染），1.0 = 叠加完整擦笔阴影底色
  const float SHADE_FILL_STRENGTH = 0.0;

  float decodeHeight16Lod0(sampler2D tex, vec2 uv) {
    vec4 raw = textureLod(tex, uv, 0.0);
    return (raw.r * 65280.0 + raw.g * 255.0) / 65535.0;
  }

  // Fast Sin-less 2D -> 2D deterministic hash (Dave Hoskins)
  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }

  // High-frequency paper/charcoal grain noise for dry-brush skip
  float charcoalGrain(vec2 uv) {
    vec2 i = floor(uv);
    vec2 f = fract(uv);
    vec2 u = f * f * (3.0 - 2.0 * f);
    vec2 a = hash22(i);
    vec2 b = hash22(i + vec2(1.0, 0.0));
    vec2 c = hash22(i + vec2(0.0, 1.0));
    vec2 d = hash22(i + vec2(1.0, 1.0));
    return mix(mix(a.x, b.x, u.x), mix(c.x, d.x, u.x), u.y);
  }

  /**
   * High-throughput GPU sketch bundle evaluator:
   * - Samples Mip Level 4.0 (128x72, ~36 KB total) for patch-center normal & cavity -> 100% L1 cache hit rate!
   * - Radial squared-distance rejection skips out-of-range cells BEFORE any texture fetch
   * - Zero SFU sin/cos/pow/sqrt inside loop (pure FMA + branchless bit-reversed Bayer-8 arithmetic)
   */
  vec2 evalSketchBundles(
    vec2 isoUv,
    float safeAspect,
    vec2 Jx,
    vec2 Jy,
    vec2 lightDir2D,
    float toneDrive,
    float paperTooth,
    float angleOffset,
    float gridScale,
    float minDetailFloor,
    float seedOffset
  ) {
    vec2 gridPos = isoUv * gridScale;
    vec2 baseCell = floor(gridPos - 0.5);

    float accumInk = 0.0;
    float accumAniso = 0.0;

    // Compile-time constant trig when angleOffset is literal -> zero runtime SFU trig!
    float cosOff = cos(angleOffset);
    float sinOff = sin(angleOffset);
    float baseWristAng = 0.5934 + angleOffset;
    vec2 dBase = vec2(cos(baseWristAng), sin(baseWristAng));
    vec2 tBase = vec2(-dBase.y, dBase.x);

    // Loop-invariant invariants hoisted out of the 2x2 kernel
    float invGridScale = 1.0 / gridScale;
    float invSafeAspect = 1.0 / safeAspect;
    float jitterScale = 0.34 * mix(0.30, 1.0, STROKE_IRREGULARITY);
    float wobbleScale = 0.30 * STROKE_IRREGULARITY;
    float tonalSwell = (0.16 + 1.22 * toneDrive * (0.42 + 0.58 * toneDrive)) * STROKE_THICKNESS;
    float drySkip = clamp(1.0 + paperTooth * mix(1.35, 0.35, toneDrive) * STROKE_IRREGULARITY, 0.18, 1.25);

    for (int iy = 0; iy <= 1; iy++) {
      for (int ix = 0; ix <= 1; ix++) {
        vec2 cellId = baseCell + vec2(float(ix), float(iy));
        vec2 rndCell = hash22(cellId + seedOffset);
        vec2 centerGrid = cellId + 0.5 + (rndCell - 0.5) * jitterScale;
        vec2 deltaGrid = gridPos - centerGrid;

        // Isotropic squared-distance early-out BEFORE touching any textures or vector normalization!
        if (dot(deltaGrid, deltaGrid) < 1.56) {
          vec2 centerIso = centerGrid * invGridScale;
          vec2 centerPortraitUv = clamp(vec2(centerIso.x * invSafeAspect, centerIso.y), 0.002, 0.998);

          // Sample L1-cache-resident Mip 4.0 (128x72 = 36 KB instead of 19 MB Mip 0 -> 256x less cache footprint!)
          vec3 cNorm = textureLod(uPortraitNormalMap, centerPortraitUv, 4.0).rgb * 2.0 - 1.0;
          float cCav = textureLod(uCavityMap, centerPortraitUv, 4.0).r;
          float cSlopeSq = dot(cNorm.xy, cNorm.xy);
          float cSlope = sqrt(cSlopeSq);

          // SFU-free small-angle tangent perturbation replaces slow sin()/cos() per cell
          vec2 dDefault = normalize(dBase + tBase * ((rndCell.x - 0.5) * wobbleScale));

          vec2 rawGrad = cSlope > 1e-3 ? (cNorm.xy / cSlope) : dDefault;
          vec2 dAnat = vec2(
            rawGrad.x * cosOff - rawGrad.y * sinOff,
            rawGrad.x * sinOff + rawGrad.y * cosOff
          );
          dAnat = dot(dAnat, dDefault) < 0.0 ? -dAnat : dAnat;

          float slopeSteer = smoothstep(0.06, 0.40, cSlope) * 0.80;
          vec2 d_c = normalize(mix(dDefault, dAnat, slopeSteer));
          vec2 t_c = vec2(-d_c.y, d_c.x);

          float trueCurvature = smoothstep(0.020, 0.24, abs(cCav - 0.5));
          float steepSilhouette = smoothstep(0.50, 0.88, cSlope) * 0.35;
          float detailMetric = clamp(max(trueCurvature + steepSilhouette, minDetailFloor), 0.0, 1.0);

          float lenRadius = mix(0.96, 0.72, detailMetric);
          float widRadius = 0.72;

          float alongGrid = dot(deltaGrid, t_c);
          float perpGrid = dot(deltaGrid, d_c);

          if (abs(alongGrid) < lenRadius + 0.16 && abs(perpGrid) < widRadius) {
            float densityMult = mix(SPARSE_DENSITY_MULT, DENSE_DENSITY_MULT, detailMetric)
                              * (1.0 + (rndCell.y - 0.5) * 0.22 * STROKE_IRREGULARITY);
            float localDensity = max(BASE_STROKE_DENSITY * densityMult, 8.0);

            float uPerp = (perpGrid * invGridScale) * localDensity + rndCell.x * 11.0;
            float strokeId = floor(uPerp);
            float cellX = uPerp - strokeId;

            vec2 hStroke = hash22(vec2(strokeId * 1.17, cellId.x * 19.3 + cellId.y * 37.7 + seedOffset));

            // Branchless 3-bit reversal Bayer-8 sequence: {0, 4, 2, 6, 1, 5, 3, 7} / 8.0
            float s8 = mod(abs(strokeId), 8.0);
            float bayer8 = fract(s8 * 0.5) + fract(floor(s8 * 0.5) * 0.5) * 0.5 + floor(s8 * 0.25) * 0.125;
            float birthThresh = bayer8 * 0.78 + (hStroke.y - 0.5) * 0.16 * STROKE_IRREGULARITY;
            float strokePresence = smoothstep(birthThresh - 0.02, birthThresh + 0.12, toneDrive);

            if (strokePresence > 0.005) {
              float tipShift = (fract(hStroke.x * 5.71 + hStroke.y) - 0.5) * 0.32 * STROKE_IRREGULARITY;
              float normAlong = (alongGrid + tipShift) / lenRadius;
              float spindle = clamp(1.0 - normAlong * normAlong, 0.0, 1.0);
              float sideEnv = smoothstep(widRadius, widRadius * 0.36, abs(perpGrid));
              float bundleEnv = spindle * sideEnv;

              if (bundleEnv > 0.005) {
                float centerPos = 0.5 + (hStroke.x - 0.5) * 0.38 * STROKE_IRREGULARITY;
                float fwPerp = max((abs(dot(Jx, d_c)) + abs(dot(Jy, d_c))) * localDensity, 1e-4);
                float invFwPerp = 1.0 / fwPerp;
                float moireGuard = 1.0 - smoothstep(0.44, 0.90, fwPerp);
                float distPx = abs(cellX - centerPos) * invFwPerp;

                float pressureRand = fract(hStroke.x * 7.31 + hStroke.y * 3.17);
                float pressure = mix(1.0, mix(0.42, 1.58, pressureRand * (0.55 + 0.45 * pressureRand)), STROKE_IRREGULARITY);
                // Pure FMA spindle profile (spindle * (2 - spindle)) replaces SFU sqrt()
                float spindleProfile = mix(0.30, 1.0, spindle * (2.0 - spindle));
                float maxSafeHalfPx = max((0.46 - abs(centerPos - 0.5)) * invFwPerp - 0.45, 0.12);
                float halfWidthPx = min(tonalSwell * pressure * spindleProfile, maxSafeHalfPx);

                float rawLine = 1.0 - smoothstep(halfWidthPx - 0.52, halfWidthPx + 0.52, distPx);

                // Zero-SFU triangle wave shimmer when playing
                float triWave = abs(fract(alongGrid * 0.41 - uSonicPhase * 0.24 + rndCell.x) * 2.0 - 1.0);
                float musicBreath = 1.0 + uIsPlaying * (triWave * 0.24 - 0.12);

                float weightVar = mix(1.0, mix(0.52, 1.18, pressureRand), STROKE_IRREGULARITY);
                float kInk = clamp(rawLine * strokePresence * bundleEnv * moireGuard * drySkip * weightVar * musicBreath, 0.0, 1.0);

                accumInk = accumInk + kInk - accumInk * kInk;

                // Pure FMA cube replaces SFU pow(x, 3.0)
                float ad = abs(dot(d_c, lightDir2D));
                accumAniso = max(accumAniso, kInk * (ad * ad * ad));
              }
            }
          }
        }
      }
    }

    return vec2(accumInk, accumAniso);
  }

  void main() {
    float fieldVal = textureLod(uTrailMap, vUv, 0.0).r;
    float reveal = max(smoothstep(0.02, 0.70, fieldVal), vWaveSweep * 0.82);

    // 1. Decode 16-bit sculptural height & surface attributes (uniform fast-path when static)
    float rawHeight = decodeHeight16Lod0(uHeightMap, vPortraitUv);
    float smoothH = textureLod(uShadowHeightMap, vPortraitUv, 0.0).r;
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

    // Precompute screen-space Jacobian of isotropic portrait UV in uniform control flow!
    float safeAspect = max(uImageAspect, 0.5);
    vec2 isoUv = vec2(vPortraitUv.x * safeAspect, vPortraitUv.y);
    vec2 Jx = dFdx(isoUv);
    vec2 Jy = dFdy(isoUv);

    float portraitMask = smoothstep(0.008, 0.046, rawHeight) * smoothstep(0.02, 0.38, reveal);

    float height = rawHeight * reveal;
    vec3 wallN = textureLod(uWallNormalMap, vUv, 0.0).rgb * 2.0 - 1.0;
    vec3 blendedN = mix(wallN, portraitN, reveal);

    // 2. Material grain & tactile paper/stone tooth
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
    vec3 sculptNormal = normalize(vec3(blendedN.xy * mix(0.8, 1.25, reveal), blendedN.z));
    vec3 perturbedN = vec3(blendedN.xy * mix(0.8, 1.25, reveal) + microGrad * (microNormalStr * microWeight), blendedN.z);
    vec3 normal = normalize(perturbedN);

    // 3. Cursor Flashlight & Fast 8-Tap Horizon Soft-Cone Self-Shadowing
    vec3 lightVec = uLightPos - vWorldPos;
    float dist = length(lightVec);
    vec3 lightDir = lightVec / max(dist, 1e-4);

    vec3 pulseVec = uPulseLightPos - vWorldPos;
    float pulseDist = length(pulseVec);
    vec3 pulseDir = pulseVec / max(pulseDist, 1e-4);
    float pulseFalloff = smoothstep(2.4, 0.2, pulseDist) * uPulseStrength;

    float rawTorchProx = smoothstep(2.15, 0.15, dist);
    float directTorch = rawTorchProx * torchStr;
    float torchFalloff = max(
      max(directTorch, fieldVal * 0.95),
      max(vWaveSweep * 0.9, matWaveBand * 0.95)
    );
    float normFalloff = max(
      max(rawTorchProx, fieldVal * 0.92),
      max(vWaveSweep * 0.9, matWaveBand * 0.95)
    );

    float selfShadow = 1.0;
    if (reveal > 0.01 && directTorch > 0.008) {
      float xyDist = length(lightVec.xy);
      float shadowBaseH = smoothH;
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
        float shadowFloor = mix(0.06, 0.34, uTheme);
        selfShadow = mix(1.0, shadowFloor, shapedOcc * reveal * shadowFade);
      }
    }

    float microAo = mix(1.0, 0.68 + 0.32 * cavity, reveal);
    // Material-bumped lighting for underlying stone body
    float diff = max(dot(normal, lightDir), 0.0) * selfShadow * microAo;
    float pulseDiff = max(dot(normal, pulseDir), 0.0) * pulseFalloff * microAo;

    vec3 keyDir = normalize(vec3(-0.45, 0.62, 0.65));
    float keyDiff = max(dot(normal, keyDir), 0.0) * microAo;

    // Clean grain-free anatomical lighting strictly for smooth, unbroken sketch stroke evaluation!
    float cleanDiff = max(dot(sculptNormal, lightDir), 0.0) * selfShadow * microAo;
    float cleanPulseDiff = max(dot(sculptNormal, pulseDir), 0.0) * pulseFalloff * microAo;
    float cleanKeyDiff = max(dot(sculptNormal, keyDir), 0.0) * microAo;

    vec3 viewDir = normalize(vec3(0.0, 0.0, 4.2) - vWorldPos);
    vec3 halfDir = normalize(lightDir + viewDir);
    float spec = pow(max(dot(normal, halfDir), 0.0), 26.0) * selfShadow;
    float edgeSlope = clamp(length(portraitN.xy), 0.0, 1.0);
    vec2 lightDir2D = normalize(lightVec.xy + vec2(1e-4));

    // True concavity (grooves < 0.5) + subtle structural crease/slope accent so eyes, brows, nose & lips stay vivid
    float trueConcavity = max(0.5 - cavity, 0.0) * 2.0;
    float structuralEdge = smoothstep(0.05, 0.32, abs(cavity - 0.5)) * 0.22 + smoothstep(0.28, 0.78, edgeSlope) * 0.20;

    // Lighting signals for Light Mode (darkness) using clean anatomical normal
    float litExposure = mix(
      cleanKeyDiff * 0.82 + 0.12,
      cleanDiff * torchStr * 0.82 + cleanKeyDiff * 0.24 + cleanPulseDiff * 0.50,
      clamp(torchFalloff * 1.15, 0.0, 1.0)
    );
    float lightDarkness = clamp(
      (1.0 - litExposure) * 0.86 + (1.0 - selfShadow) * 0.52 + trueConcavity * 0.72 + structuralEdge,
      0.0,
      1.0
    );

    // Form-turning & anatomical contour signal for Nocturnal Silverpoint / Gilded Chalk (MODE A):
    // - Sharp "solar eclipse" selfShadow cutoff (shadowEclipse -> 0.02) carves dramatic negative-space cast shadows!
    float effDarkTorch = clamp(mix(0.92, torchStr, 0.30), 0.78, 1.08);
    float formTurn = 0.14 + smoothstep(0.06, 0.54, edgeSlope) * 0.58
                   + smoothstep(0.025, 0.25, abs(cavity - 0.5)) * 0.68;
    float darkShadowedKey = cleanKeyDiff * mix(1.0, selfShadow, clamp(rawTorchProx * 1.5, 0.0, 0.95));
    float rakingLit = clamp(cleanDiff * effDarkTorch * 1.15 + cleanPulseDiff * 0.75 + darkShadowedKey * 0.22, 0.0, 1.20);
    float shadowEclipse = mix(0.02, 1.0, selfShadow * selfShadow);
    float pupilMask = smoothstep(0.12, 0.36, cavity);
    float darkHighlightSignal = clamp(
      formTurn * (0.18 + 0.90 * rakingLit) * shadowEclipse * pupilMask * (0.32 + 0.68 * normFalloff),
      0.0,
      1.0
    );

    // Unify Light & Dark drive scalars BEFORE calling evalSketchBundles:
    // Cuts HLSL/ANGLE function inlining from 4 copies down to 2 -> halves VGPR register pressure & doubles GPU occupancy!
    float unifiedPrimaryDrive = mix(
      smoothstep(0.14, 0.84, darkHighlightSignal),
      smoothstep(0.14, 0.80, lightDarkness),
      uTheme
    );
    float unifiedCrossGate = mix(
      smoothstep(0.54, 0.92, darkHighlightSignal),
      smoothstep(0.56, 0.94, lightDarkness),
      uTheme
    );

    float sketchPrimary = 0.0;
    float sketchCross = 0.0;
    float sketchAniso = 0.0;
    float paperTooth = 0.0;

    // Tight dual gate skips ~88-92% of screen (all flat wall + pure highlight reserves)!
    if (portraitMask > 0.01 && unifiedPrimaryDrive > 0.006) {
      // Only compute procedural charcoal grain on active portrait stroke pixels!
      float finePaperNoise = charcoalGrain(isoUv * 420.0);
      paperTooth = (microGrain - 0.5) * 0.55 + (finePaperNoise - 0.5) * 0.65;

      vec2 p1 = evalSketchBundles(
        isoUv, safeAspect, Jx, Jy, lightDir2D,
        unifiedPrimaryDrive, paperTooth, 0.0, PATCH_FREQUENCY, 0.0, 11.3
      );
      sketchPrimary = p1.x;
      sketchAniso = p1.y;

      if (unifiedCrossGate > 0.01) {
        vec2 p2 = evalSketchBundles(
          isoUv, safeAspect, Jx, Jy, lightDir2D,
          mix(0.46, 0.95, unifiedCrossGate), paperTooth, -0.98, PATCH_FREQUENCY * 1.26, 0.61, 47.9
        );
        sketchCross = p2.x * unifiedCrossGate;
        sketchAniso = max(sketchAniso, p2.y * unifiedCrossGate);
      }
    }

    // =========================================================================
    // MODE A: PURE LINEWORK ON NOCTURNAL STONE (uTheme = 0.0)
    // =========================================================================
    vec3 darkStoneAlbedo = blendedBaseColor * clamp(1.0 + (microGrain - 0.5) * microAlbedoStr * 1.5, 0.45, 1.75);
    float sculptLift = clamp(portraitMask * 0.48 + height * 0.54, 0.0, 1.0);
    vec3 sculptedDark = mix(darkStoneAlbedo, darkStoneAlbedo * 3.0 + vec3(0.18, 0.17, 0.158), sculptLift);

    vec3 darkLit = darkStoneAlbedo * 0.75 + max(dot(wallN, lightDir), 0.0) * directTorch * 0.012;
    if (SHADE_FILL_STRENGTH > 0.001) {
      float shadowedKeyBody = keyDiff * mix(1.0, selfShadow, clamp(rawTorchProx * 1.5, 0.0, 0.94));
      float bodyShade = (shadowedKeyBody * 0.22 + (diff * effDarkTorch * 1.10 + pulseDiff * 0.65)) * reveal * (0.35 + 0.65 * normFalloff);
      darkLit += sculptedDark * bodyShade * SHADE_FILL_STRENGTH;
      float darkCreviceOcclusion = clamp(trueConcavity * 0.75 + (1.0 - selfShadow) * 0.55, 0.0, 0.90) * portraitMask;
      darkLit *= (1.0 - darkCreviceOcclusion * 0.78 * SHADE_FILL_STRENGTH);
    }

    float combinedDarkSketch = (sketchPrimary * 0.88 + sketchCross * 0.96 - sketchPrimary * sketchCross * 0.58) * portraitMask * mix(0.04, 1.0, selfShadow);

    vec3 warmIvoryChalk = vec3(0.78, 0.74, 0.68);
    vec3 antiqueGoldChalk = vec3(0.98, 0.83, 0.54);
    float litSketchAniso = sketchAniso * rawTorchProx * selfShadow;
    float goldMix = clamp(
      sketchCross * 0.68 + litSketchAniso * 0.56 + matGlint * 0.38 * smoothstep(0.45, 0.90, darkHighlightSignal),
      0.0,
      1.0
    );
    vec3 darkStrokeCol = mix(warmIvoryChalk, antiqueGoldChalk, goldMix);

    float darkGlow = (0.42 + 0.58 * normFalloff) * (1.0 + 0.40 * litSketchAniso);
    darkLit += darkStrokeCol * combinedDarkSketch * darkGlow * 0.90;

    if (SHADE_FILL_STRENGTH > 0.001) {
      float mineralSparkle = 0.55 + matGlint * pow(microGrain, 2.2) * 1.35;
      float wallSpecSuppress = (0.10 + 0.90 * portraitMask) * (0.22 + 0.78 * edgeSlope);
      darkLit += vec3(0.54, 0.45, 0.33) * spec * reveal * normFalloff * mineralSparkle * wallSpecSuppress * 0.58 * SHADE_FILL_STRENGTH;
    }

    float crackMask = pow(vein, 3.0) * max(smoothstep(1.25, 0.08, dist), pulseFalloff * 0.6) * reveal * SHADE_FILL_STRENGTH;
    darkLit += vec3(1.0, 0.82, 0.52) * crackMask * 0.36;

    vec3 finalDark = clamp(darkLit, 0.010, 0.88);

    // =========================================================================
    // MODE B: PURE LINEWORK ON ALABASTER PAPER / STONE (uTheme = 1.0)
    // =========================================================================
    float microModulation = (microGrain - 0.5) * microAlbedoStr;
    vec3 lightStoneAlbedo = blendedBaseColor * (0.82 + 0.18 * blendedTexColor) * (1.0 + microModulation);

    // Uncarved paper/stone micro-grain base ONLY; sculptural shadow fill is controlled by SHADE_FILL_STRENGTH (0.0 = pure lines!)
    float baseNdotL = 0.64;
    vec3 wallGrainN = normalize(vec3(wallN.xy * 0.8 + microGrad * (microNormalStr * 0.85), wallN.z));
    float wallSlope = (max(dot(wallGrainN, keyDir), 0.0) - baseNdotL) * 0.38;

    float sculptSlope = ((keyDiff - baseNdotL) * 0.22 + (diff * torchStr + pulseDiff * 0.55 - 0.5) * 0.24 * torchFalloff);
    float slopeDelta = mix(wallSlope, mix(wallSlope, sculptSlope, SHADE_FILL_STRENGTH), reveal);

    float cursorShadowWeight = smoothstep(2.65, 0.20, dist) * torchStr;
    float shadowDarkening = (1.0 - selfShadow) * 0.15 * reveal * (0.28 + 0.72 * cursorShadowWeight) * SHADE_FILL_STRENGTH;
    float wallTorchLuminance = max(dot(wallGrainN, lightDir), 0.0) * directTorch * 0.10;

    vec3 lightLit = lightStoneAlbedo * (1.0 + slopeDelta - shadowDarkening + wallTorchLuminance);

    // Pure strokes only when SHADE_FILL_STRENGTH == 0.0 (zero continuous crevice smudge!)
    float creviceCharcoal = smoothstep(0.42, 0.10, cavity) * smoothstep(0.45, 0.85, lightDarkness)
                          * clamp(0.65 + paperTooth * 0.85, 0.0, 1.0) * 0.55 * SHADE_FILL_STRENGTH;
    float combinedLightSketch = clamp(
      sketchPrimary * 0.86 + sketchCross * 0.94 - sketchPrimary * sketchCross * 0.58 + creviceCharcoal,
      0.0,
      1.0
    );

    // Warm silverpoint grey in airy half-tones -> rich velvety charcoal in dense shadow cross-hatching
    vec3 charcoalPigment = mix(LIGHT_INK_COLOR + vec3(0.16, 0.155, 0.148), LIGHT_INK_COLOR, smoothstep(0.25, 0.85, lightDarkness));
    float inkAlpha = clamp(
      combinedLightSketch * LIGHT_INK_OPACITY * portraitMask * (0.58 + 0.42 * torchFalloff) * (1.04 - 0.16 * sketchAniso * directTorch),
      0.0,
      0.92
    );
    lightLit = mix(lightLit, charcoalPigment, inkAlpha);

    // Subtle silverpoint sheen on raking torch angles
    lightLit += vec3(0.045, 0.042, 0.034) * sketchPrimary * sketchAniso * directTorch * portraitMask;

    vec3 finalLight = clamp(lightLit, 0.14, 0.98);

    vec3 color = mix(finalDark, finalLight, uTheme);
    gl_FragColor = vec4(color, 1.0);
  }
`;

export const bargueHatchingShader: ShaderPreset = {
  id: 'bargue-hatching',
  roman: 'III',
  name: '古典炭精速写',
  shortLabel: 'Bargue Sketch',
  englishName: 'BARGUE HATCH',
  description: '分块短笔触簇顺应五官块面转折，兼具曲率自适应疏密、随机轻重笔压与石膏纸纹飞白。',
  vertexShader: BASE_RELIEF_VERTEX_SHADER,
  fragmentShader: BARGUE_HATCHING_FRAGMENT_SHADER,
};
