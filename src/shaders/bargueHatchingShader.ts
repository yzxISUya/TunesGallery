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
  uniform float uTheme; // 0.0 = White Pen on Black Cardstock, 1.0 = Black Dip Pen on Sketch Paper
  uniform float uIsPlaying;
  uniform float uSonicPhase;
  uniform float uArtistMix;

  varying vec2 vUv;
  varying vec2 vPortraitUv;
  varying vec2 vPrevPortraitUv;
  varying vec3 vWorldPos;
  varying float vWaveSweep;

  // ===========================================================================
  // 人类细尖钢笔排线素描核心参数 (Alphonse Dunn Fine-Nib Pen & Ink Config)
  // ===========================================================================
  // 全局钢笔排线基准密度：控制细钢笔平行线间距，数值越大排线越细腻绵密（推荐：165.0 ~ 235.0）
  const float BASE_STROKE_DENSITY = 190.0;
  // 手腕单笔纵向分段频率：控制单根钢笔线的起收笔长度，越大笔触越短促松动（推荐：10.0 ~ 18.0）
  const float STROKE_SEG_FREQ = 13.8;
  // 钢笔笔尖粗细基准倍率：模拟 0.15~0.35mm 针管笔/蘸水钢笔尖（推荐：0.75 ~ 1.35）
  const float STROKE_THICKNESS = 0.80;
  // 五官与结构外轮廓细勾线强度：0.0=纯排线，1.0=自然钢笔起稿勾边，1.4=鲜明速写勾线
  const float CONTOUR_LINE_STRENGTH = 0.80;
  // 顺应块面起伏的手腕微弧度：0.0=纯平行斜线，1.0=自然包裹五官/衣褶起伏（推荐：0.40 ~ 1.40）
  const float FORM_FOLLOW_STRENGTH = 0.78;
  // 手绘松弛与不均匀度：控制邻线间距微抖、单笔长短错落与轻重笔压（推荐：0.30 ~ 0.85）
  const float STROKE_IRREGULARITY = 0.56;
  // 受光面高光留白比例：越大亮部白纸/暗部黑卡留空越干脆透气（推荐：0.32 ~ 0.62）
  const float HIGHLIGHT_RESERVE = 0.90;
  // 干笔中段概率断触率：模拟钢笔快速掠过粗糙画纸凹谷时的中段飞白断触（0.0=不断触，推荐：0.18 ~ 0.42）
  const float DRY_SKIP_PROBABILITY = 0.28;
  // 粗糙画纸对笔触边缘的刮擦毛边感：0.0=顺滑纸面，1.0=粗纹画纸干擦（推荐：0.25 ~ 0.80）
  const float DRY_SCRAPE_ROUGHNESS = 0.50;
  // [预留升级开关] 断触空白处点缀微墨点的概率：默认 0.0 关闭；调至 0.35~0.65 即开启断触点墨
  const float DRY_SKIP_DOT_STRENGTH = 0.42;

  // 浅色主题（白纸/白石膏）古典铁胆钢笔墨色（微暖深炭黑）
  const vec3 LIGHT_INK_COLOR = vec3(0.115, 0.110, 0.105);
  // 深色主题（黑卡纸）高光白钢笔墨色（樱花/百乐高光白笔微暖钛白）
  const vec3 DARK_WHITE_INK_COLOR = vec3(0.94, 0.928, 0.902);

  float decodeHeight16Lod0(sampler2D tex, vec2 uv) {
    vec4 raw = textureLod(tex, uv, 0.0);
    return (raw.r * 65280.0 + raw.g * 255.0) / 65535.0;
  }

  // Deterministic sin-less 2D -> 2D hash (Dave Hoskins)
  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }

  // Smooth 2D value noise for subtle wrist wave & cold-press paper fiber tooth
  float paperNoise(vec2 uv) {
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
   * Evaluates one fine-nib pen-and-ink hatching pass:
   * - Slender 0.15~0.35mm steel-nib gauge (builds rich darks via multi-angle cross-hatching, never fat woodcut bars!)
   * - Finite wrist-length strokes with staggered starts/ends, slight wrist-flick angle variance & needle-sharp tips
   * - Feathered tonal reach across the terminator (width tapers to razor hairline, zero Bayer barcode dithering)
   * - Probabilistic mid-stroke dry-nib skip over rough paper valleys (with optional micro ink dot hook)
   */
  float evalPenHatchLayer(
    vec2 isoUv,
    vec2 Jx,
    vec2 Jy,
    vec2 gradSmoothH,
    float smoothH,
    vec2 macroN,
    float grooveCut,
    float layerTone,
    float paperValley,
    float wristWaveBase,
    float musicRipple,
    float strokeAngle,
    float densityScale,
    float curveSign,
    float seed
  ) {
    if (layerTone <= 0.012) return 0.0;

    vec2 tDir = vec2(cos(strokeAngle), sin(strokeAngle));
    vec2 nDir = vec2(-tDir.y, tDir.x);

    float arcScale = 0.020 * curveSign * FORM_FOLLOW_STRENGTH;
    float normArcScale = 0.009 * curveSign * FORM_FOLLOW_STRENGTH;
    float wristWave = wristWaveBase * 0.0022 * STROKE_IRREGULARITY;

    float freq = BASE_STROKE_DENSITY * densityScale;
    float uRaw = dot(isoUv, nDir) + smoothH * arcScale + dot(macroN, nDir) * normArcScale + wristWave;
    float uCoord = uRaw * freq;
    float sRaw = dot(isoUv, tDir);

    // Exact chain-rule screen-space footprint (computed from uniform-flow Jx/Jy)
    float duDx = dot(Jx, nDir) + gradSmoothH.x * arcScale;
    float duDy = dot(Jy, nDir) + gradSmoothH.y * arcScale;
    float fwU = max((abs(duDx) + abs(duDy)) * freq, 1e-4);
    float invFwU = 1.0 / fwU;

    float dsDx = dot(Jx, tDir);
    float dsDy = dot(Jy, tDir);
    float fwS = max(abs(dsDx) + abs(dsDy), 1e-5);

    float strokeId = floor(uCoord);
    float cellU = uCoord - strokeId;

    // Subtle 3-4 line wrist cadence grouping
    float groupId = floor(strokeId * 0.29);
    vec2 hTrack = hash22(vec2(strokeId * 1.17, seed));
    vec2 hGroup = hash22(vec2(groupId * 1.73, seed + 9.1));

    // Fine steel-nib duty cycle: ~13% width in airy halftones -> ~33% in heavy shadow strokes (never fat marker bars!)
    float baseHalfDuty = mix(0.064, 0.168, layerTone * (0.45 + 0.55 * layerTone)) * STROKE_THICKNESS;
    float toothScrape = 1.0 - paperValley * mix(0.38, 0.12, layerTone) * DRY_SCRAPE_ROUGHNESS;
    float creaseLift = 1.0 - grooveCut * 0.55;

    float layerInk = 0.0;

    // Two half-period staggered longitudinal stroke relays along each track
    for (int r = 0; r < 2; r++) {
      float fr = float(r);
      float sCoord = sRaw * STROKE_SEG_FREQ + hTrack.x * 6.73 + hGroup.x * 2.31 + fr * 0.5;
      float segId = floor(sCoord);
      float localS = (sCoord - segId) - 0.5;

      vec2 hSeg = hash22(vec2(strokeId * 1.39 + fr * 19.7, segId * 2.53 + seed));

      // Feathered tonal reach: staggered stroke tips extend organically across shadow->light transitions
      float reachRand = 0.62 * hSeg.y + 0.38 * hGroup.y;
      float reachThresh = 0.01 + reachRand * 0.48;
      float toneMargin = layerTone - reachThresh;

      if (toneMargin > 0.0) {
        // Finite wrist stroke length: leaves subtle breathing gaps in halftones, knits smoothly in shadows
        float segHalfLen = mix(0.25, 0.38, smoothstep(0.15, 0.78, layerTone))
                         * (1.0 + (hSeg.x - 0.5) * 0.28 * STROKE_IRREGULARITY);
        float normS = abs(localS) / max(segHalfLen, 0.14);

        if (normS < 1.0) {
          // Subtle per-stroke wrist flick slant so consecutive segments aren't collinear ruler tracks
          float wristFlick = (fract(hSeg.x * 4.3 + hSeg.y) - 0.5) * 0.34 * STROKE_IRREGULARITY * localS;
          float centerPos = 0.5 + ((hTrack.y - 0.5) * 0.24 + (hSeg.x - 0.5) * 0.18) * STROKE_IRREGULARITY + wristFlick;
          float distPx = abs(cellU - centerPos) * invFwU;

          // Needle-sharp spindle taper at stroke entry & lift-off exit
          float spindle = 1.0 - normS * normS;
          float tipTaper = smoothstep(0.0, 0.36, spindle) * (0.32 + 0.68 * spindle);
          // Width-based feathering into highlight reserve (never muddy semi-transparent alpha!)
          float featherTaper = smoothstep(0.0, 0.14, toneMargin);
          float pressureVar = mix(1.0, 0.76 + 0.48 * fract(hSeg.x * 3.71 + hSeg.y * 5.13), STROKE_IRREGULARITY);

          // Mid-stroke probabilistic dry-nib skip over rough paper valleys
          float dryNibPinch = 1.0;
          float skipDotInk = 0.0;
          if (DRY_SKIP_PROBABILITY > 0.001 && spindle > 0.20) {
            float skipFreq = 64.0;
            float skipCoord = sRaw * skipFreq + hTrack.y * 23.1 + fr * 7.7;
            float skipCell = floor(skipCoord);
            float skipLocal = (skipCoord - skipCell) - 0.5;
            vec2 hSkip = hash22(vec2(strokeId * 1.93 + seed, skipCell * 2.69 + fr * 13.0));

            float skipChance = DRY_SKIP_PROBABILITY
                             * (0.42 + 1.25 * paperValley)
                             * mix(1.0, 0.24, smoothstep(0.58, 0.94, layerTone));

            if (hSkip.x < skipChance) {
              float skipCenter = (hSkip.y - 0.5) * 0.24;
              float gapHalf = (0.16 + 0.16 * fract(hSkip.x * 13.7)) * (0.78 + 0.52 * paperValley);
              float gapDist = abs(skipLocal - skipCenter);
              dryNibPinch = smoothstep(gapHalf * 0.50, gapHalf * 1.12, gapDist);

              // Optional upgrade hook: micro ink bead deposited inside the dry-nib skip gap
              if (DRY_SKIP_DOT_STRENGTH > 0.001 && fract(hSkip.y * 9.31) < DRY_SKIP_DOT_STRENGTH) {
                float alongSkipPx = gapDist / max(fwS * skipFreq, 1e-4);
                float dotRadPx = clamp(baseHalfDuty * invFwU * 0.82, 0.60, 1.55);
                skipDotInk = 1.0 - smoothstep(dotRadPx - 0.48, dotRadPx + 0.48, length(vec2(distPx, alongSkipPx)));
              }
            }
          }

          float effHalfDuty = baseHalfDuty * pressureVar * tipTaper * featherTaper
                            * dryNibPinch * creaseLift * toothScrape * musicRipple;
          float halfWidthPx = effHalfDuty * invFwU;

          float strokeInk = 0.0;
          if (halfWidthPx > 0.12) {
            // Ensure sub-pixel fine hairlines on 1x displays stay crisp without vanishing
            float aaCenter = max(halfWidthPx, 0.36);
            float subPxGain = clamp(halfWidthPx / 0.36, 0.0, 1.0);
            strokeInk = (1.0 - smoothstep(aaCenter - 0.48, aaCenter + 0.48, distPx)) * subPxGain;
          }
          layerInk = max(layerInk, max(strokeInk, skipDotInk));
        }
      }
    }

    // Graceful anti-moire fallback only under extreme window minification (< 2.2px per period)
    float minification = smoothstep(0.46, 0.88, fwU);
    return mix(layerInk, clamp(layerTone * 0.42, 0.0, 1.0), minification);
  }

  void main() {
    float fieldVal = textureLod(uTrailMap, vUv, 0.0).r;
    float reveal = max(smoothstep(0.02, 0.70, fieldVal), vWaveSweep * 0.82);

    // 1. Decode 16-bit sculptural height & multi-scale features in uniform control flow
    float rawHeight = decodeHeight16Lod0(uHeightMap, vPortraitUv);
    float smoothH = textureLod(uShadowHeightMap, vPortraitUv, 0.0).r;
    float cavity = textureLod(uCavityMap, vPortraitUv, 0.0).r;
    float cavityMid = textureLod(uCavityMap, vPortraitUv, 1.75).r;
    float vein = textureLod(uVeinMap, vPortraitUv, 0.0).r;
    vec3 portraitN = textureLod(uPortraitNormalMap, vPortraitUv, 0.0).rgb * 2.0 - 1.0;
    vec3 portraitNMid = textureLod(uPortraitNormalMap, vPortraitUv, 1.75).rgb * 2.0 - 1.0;
    vec2 macroN = textureLod(uPortraitNormalMap, vPortraitUv, 3.2).rg * 2.0 - 1.0;

    if (uArtistMix < 0.999) {
      float prevWeight = 1.0 - smoothstep(0.0, 0.72, uArtistMix);
      float currWeight = smoothstep(0.18, 1.0, uArtistMix);

      float prevRawH = decodeHeight16Lod0(uPrevHeightMap, vPrevPortraitUv);
      rawHeight = prevRawH * prevWeight + rawHeight * currWeight;
      smoothH = mix(rawHeight, smoothH, currWeight);

      float prevCavity = textureLod(uPrevCavityMap, vPrevPortraitUv, 0.0).r;
      float prevCavityMid = textureLod(uPrevCavityMap, vPrevPortraitUv, 1.75).r;
      cavity = mix(prevCavity, cavity, currWeight);
      cavityMid = mix(prevCavityMid, cavityMid, currWeight);

      float prevVein = textureLod(uPrevVeinMap, vPrevPortraitUv, 0.0).r;
      vein = mix(prevVein, vein, uArtistMix);

      vec3 prevPortraitN = textureLod(uPrevPortraitNormalMap, vPrevPortraitUv, 0.0).rgb * 2.0 - 1.0;
      vec3 prevPortraitNMid = textureLod(uPrevPortraitNormalMap, vPrevPortraitUv, 1.75).rgb * 2.0 - 1.0;
      portraitN = normalize(mix(
        mix(vec3(0.0, 0.0, 1.0), prevPortraitN, prevWeight),
        portraitN,
        currWeight
      ));
      portraitNMid = normalize(mix(
        mix(vec3(0.0, 0.0, 1.0), prevPortraitNMid, prevWeight),
        portraitNMid,
        currWeight
      ));
      vec2 prevMacroN = textureLod(uPrevPortraitNormalMap, vPrevPortraitUv, 3.2).rg * 2.0 - 1.0;
      macroN = mix(prevMacroN, macroN, currWeight);
    } else {
      portraitN = normalize(portraitN);
      portraitNMid = normalize(portraitNMid);
    }

    // Tight Mip-1.75 Difference-of-Gaussians isolates strictly 1~2px fine-nib anatomical lines
    // without ever flood-filling wide hollows (like neck shadow or shirt folds)!
    float concavity = max(0.5 - cavity, 0.0) * 2.0;
    float convexity = max(cavity - 0.5, 0.0) * 2.0;
    float fineCrease = max(cavityMid - cavity, 0.0) * 7.2;
    float fineRidge = max(cavity - cavityMid, 0.0) * 7.2;
    float normalBreak = length(portraitN - portraitNMid);
    float edgeSlope = clamp(length(portraitN.xy), 0.0, 1.0);

    // Precompute ALL screen-space derivatives in uniform control flow (100% ANGLE/D3D11 safe)
    float safeAspect = max(uImageAspect, 0.5);
    vec2 isoUv = vec2(vPortraitUv.x * safeAspect, vPortraitUv.y);
    vec2 Jx = dFdx(isoUv);
    vec2 Jy = dFdy(isoUv);
    vec2 gradSmoothH = vec2(dFdx(smoothH), dFdy(smoothH));
    float heightCliff = fwidth(rawHeight) * 42.0;

    float portraitMask = smoothstep(0.008, 0.044, rawHeight) * smoothstep(0.02, 0.36, reveal);
    vec3 wallN = textureLod(uWallNormalMap, vUv, 0.0).rgb * 2.0 - 1.0;
    vec3 blendedN = mix(wallN, portraitN, reveal);

    // 2. Cold-press sketch paper / cardstock tactile surface grain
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
    float torchStr = mix(uPrevTorchStr, uCurrTorchStr, uMaterialMix);
    vec3 blendedBaseColor = mix(uPrevBaseColor, uCurrBaseColor, uMaterialMix);

    // Amplify 2.5D bas-relief XY normal tilt into full 3D sculptural roundness so cheeks,
    // brows, nose bridge & chin develop rich chiaroscuro halftones instead of flat frontal wash!
    vec3 fullRoundN = normalize(vec3(blendedN.xy * mix(1.0, 2.55, reveal), blendedN.z));

    // 3. Raking Chiaroscuro Light & 8-Tap Horizon Soft-Cone Self-Shadowing
    vec3 lightVec = uLightPos - vWorldPos;
    float dist = length(lightVec);
    vec3 lightDir = lightVec / max(dist, 1e-4);
    // Preserve classical 3/4 raking sculptural angle even when cursor hovers directly over the face,
    // while dynamically steering light direction as the cursor orbits around the portrait!
    vec3 sketchLightDir = normalize(vec3(lightVec.xy * 1.45 + vec2(-0.56, 0.46), 0.48));

    vec3 pulseVec = uPulseLightPos - vWorldPos;
    float pulseDist = length(pulseVec);
    vec3 pulseDir = normalize(vec3(pulseVec.xy * 1.40 + vec2(-0.35, 0.35), 0.52));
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
        float shadowFloor = mix(0.05, 0.18, uTheme);
        selfShadow = mix(1.0, shadowFloor, shapedOcc * reveal * shadowFade);
      }
    }

    float cleanAo = mix(1.0, 0.68 + 0.32 * cavity, reveal);
    vec3 keyDir = normalize(vec3(-0.68, 0.56, 0.47));
    float cleanDiff = max(dot(fullRoundN, sketchLightDir), 0.0) * selfShadow * cleanAo;
    float cleanPulseDiff = max(dot(fullRoundN, pulseDir), 0.0) * pulseFalloff * cleanAo;
    float cleanKeyDiff = max(dot(fullRoundN, keyDir), 0.0) * cleanAo;

    // =========================================================================
    // 4. Sculptural Chiaroscuro Drivers (Light Black Pen vs Dark White Pen)
    // =========================================================================
    // Light Mode: studio 3/4 key + interactive cursor raking light -> never blows out eyes/nose on hover!
    float litExposure = mix(
      cleanKeyDiff * 0.96 + 0.03,
      cleanDiff * 0.68 + cleanKeyDiff * 0.34 + cleanPulseDiff * 0.32,
      clamp(torchFalloff * 1.05, 0.0, 1.0)
    );
    float litRimClear = convexity * smoothstep(0.42, 0.78, litExposure) * 0.22;
    float rawShade = (1.0 - litExposure) * 0.98 + (1.0 - selfShadow) * 0.36 + concavity * 0.20 - litRimClear;
    float reserveCutoff = mix(0.08, 0.35, HIGHLIGHT_RESERVE);
    float lightInkDrive = pow(smoothstep(reserveCutoff, 0.92, rawShade), 0.88);

    // Dark Mode: White Gel Pen Highlight Sketch on Black Cardstock
    float effDarkTorch = clamp(mix(0.92, torchStr, 0.35), 0.80, 1.10);
    float darkIllum = mix(
      cleanKeyDiff * 0.96,
      cleanDiff * effDarkTorch * 0.84 + cleanKeyDiff * 0.34 + cleanPulseDiff * 0.42,
      clamp(torchFalloff * 1.05, 0.0, 1.0)
    );
    float ridgeCatch = convexity * smoothstep(0.16, 0.58, darkIllum) * 0.34;
    float darkGrooveCut = smoothstep(0.10, 0.34, concavity);
    float rawWhiteSignal = (darkIllum + ridgeCatch)
                         * mix(0.04, 1.0, selfShadow * selfShadow)
                         * (1.0 - darkGrooveCut * 0.92)
                         * (0.56 + 0.44 * normFalloff);
    float darkReserveCutoff = mix(0.09, 0.35, HIGHLIGHT_RESERVE);
    float darkWhiteDrive = pow(smoothstep(darkReserveCutoff, 0.92, rawWhiteSignal), 1.06);

    float activeDrive = mix(darkWhiteDrive, lightInkDrive, uTheme);
    float activeGrooveCut = mix(darkGrooveCut, smoothstep(0.32, 0.62, concavity), uTheme);

    float strokeLayer1 = 0.0;
    float strokeLayer2 = 0.0;
    float strokeLayer3 = 0.0;
    float strokeLayer4 = 0.0;
    float contourInk = 0.0;

    if (portraitMask > 0.008) {
      float fineTooth = paperNoise(isoUv * 380.0);
      float paperValley = clamp((0.55 - microGrain) * 0.68 + (0.62 - fineTooth) * 0.86, 0.0, 1.0);
      float wristWaveBase = paperNoise(isoUv * 7.6 + 3.1) - 0.5;

      // Subtle living-sketchbook nib breath when audio is playing
      float sonicWave = sin(dot(isoUv, vec2(9.5, 6.2)) - uSonicPhase * 2.2);
      float musicRipple = 1.0 + uIsPlaying * sonicWave * 0.07;

      // -----------------------------------------------------------------------
      // A. Fine-Nib Structural Contour Layer (1~2px DoG Creases & Silhouette Rims)
      // -----------------------------------------------------------------------
      if (CONTOUR_LINE_STRENGTH > 0.01) {
        float contourSkipNoise = paperNoise(isoUv * 105.0 + 17.4);
        float cStr = clamp(CONTOUR_LINE_STRENGTH, 0.35, 1.6);

        // Light Mode: core features (eyes, pupils, nostrils, lips) stay crisp even under direct light,
        // while minor lit skin/cloth edges thin out with lost-and-found dry-nib breaks!
        float shadeWeight = clamp(1.0 - litExposure * 0.82 + (1.0 - selfShadow) * 0.48, 0.0, 1.0);
        float creaseGateL = mix(0.32, 0.18, shadeWeight) / cStr;
        float creaseLineL = smoothstep(creaseGateL, creaseGateL + 0.20, fineCrease);

        float silSignalL = normalBreak * 1.55 + heightCliff * smoothstep(0.48, 0.82, edgeSlope);
        float silGateL = mix(0.62, 0.36, shadeWeight) / sqrt(cStr);
        float silLineL = smoothstep(silGateL, silGateL + 0.25, silSignalL) * smoothstep(0.015, 0.050, rawHeight);

        float litContourSkip = smoothstep(0.18 * DRY_SKIP_PROBABILITY, 0.52 * DRY_SKIP_PROBABILITY + 0.06,
                                          contourSkipNoise + shadeWeight * 0.38 + fineCrease * 0.55);
        float lightContour = max(creaseLineL, silLineL) * litContourSkip;

        // Dark Mode: crisp white gel-pen catch-lights on lit rims + subtle reflected whisper on shadow-side eye/jaw
        float litRimWeight = clamp(darkIllum * 1.15, 0.0, 1.0) * mix(0.12, 1.0, selfShadow);
        float rimGateD = mix(0.46, 0.20, litRimWeight) / cStr;
        float rimLineD = smoothstep(rimGateD, rimGateD + 0.20, fineRidge);

        float silGateD = mix(0.72, 0.40, litRimWeight) / sqrt(cStr);
        float silLineD = smoothstep(silGateD, silGateD + 0.25, silSignalL) * smoothstep(0.18, 0.54, litRimWeight);

        float darkContourSkip = smoothstep(0.18 * DRY_SKIP_PROBABILITY, 0.52 * DRY_SKIP_PROBABILITY + 0.06,
                                           contourSkipNoise + litRimWeight * 0.38 + fineRidge * 0.50);
        float darkContour = max(rimLineD, silLineD)
                          * smoothstep(0.06, 0.24, litRimWeight + fineRidge * 0.18)
                          * (1.0 - darkGrooveCut)
                          * darkContourSkip;

        contourInk = mix(darkContour, lightContour, uTheme) * min(CONTOUR_LINE_STRENGTH, 1.25);
      }

      // -----------------------------------------------------------------------
      // B. Four-Stage Fine-Nib Progressive Cross-Hatching (Zero Flat Bucket Fill!)
      // -----------------------------------------------------------------------
      if (activeDrive > 0.008) {
        // Layer 1: Primary ergonomic right-handed diagonal (+38 deg) — delicate halftones & form turn
        float tone1 = smoothstep(0.0, 0.62, activeDrive);
        strokeLayer1 = evalPenHatchLayer(
          isoUv, Jx, Jy, gradSmoothH, smoothH, macroN, activeGrooveCut,
          tone1, paperValley, wristWaveBase, musicRipple,
          0.6632, 1.00, 1.00, 13.7
        );

        // Layer 2: Acute lozenge cross-hatch (+12 deg -> 26 deg diamond mesh) — core shadow & upper mid-darks
        float tone2 = smoothstep(0.32, 0.82, activeDrive);
        if (tone2 > 0.012) {
          strokeLayer2 = evalPenHatchLayer(
            isoUv, Jx, Jy, gradSmoothH, smoothH, macroN, activeGrooveCut,
            tone2, paperValley, -wristWaveBase, musicRipple,
            0.2094, 0.95, 0.80, 47.3
          );
        }

        // Layer 3: Counter-diagonal cross-hatch (-26 deg) — deep form & cast shadows
        float tone3 = smoothstep(0.58, 0.95, activeDrive);
        if (tone3 > 0.012) {
          strokeLayer3 = evalPenHatchLayer(
            isoUv, Jx, Jy, gradSmoothH, smoothH, macroN, activeGrooveCut,
            tone3, paperValley, wristWaveBase * 0.85, musicRipple,
            -0.4538, 0.90, 0.62, 89.1
          );
        }

        // Layer 4: Steep accent hatch (+68 deg) — deepest occlusion crevices (builds rich darks with breathing paper pinpoints!)
        float tone4 = smoothstep(0.78, 1.00, activeDrive);
        if (tone4 > 0.012) {
          strokeLayer4 = evalPenHatchLayer(
            isoUv, Jx, Jy, gradSmoothH, smoothH, macroN, activeGrooveCut,
            tone4, paperValley, -wristWaveBase * 0.7, musicRipple,
            1.1868, 1.06, 0.50, 131.9
          );
        }
      }
    }

    // True multi-pass pen ink accumulation (zero flat comic-book puddle!)
    float hatchInk = 1.0 - (1.0 - strokeLayer1) * (1.0 - strokeLayer2) * (1.0 - strokeLayer3) * (1.0 - strokeLayer4);
    float totalInk = clamp(max(hatchInk, contourInk * 0.94) * portraitMask, 0.0, 1.0);

    // =========================================================================
    // MODE A: WHITE GEL PEN HIGHLIGHT SKETCH ON BLACK CARDSTOCK (uTheme = 0.0)
    // =========================================================================
    vec3 wallGrainN = normalize(vec3(wallN.xy * 0.75 + microGrad * (microNormalStr * 0.80), wallN.z));
    float cardGrainMod = (microGrain - 0.5) * microAlbedoStr * 0.65;
    vec3 blackCardBase = clamp(blendedBaseColor * 1.15 + vec3(0.014, 0.014, 0.016), 0.018, 0.066)
                       * (1.0 + cardGrainMod);
    blackCardBase += vec3(0.016, 0.016, 0.018) * max(dot(wallGrainN, lightDir), 0.0) * directTorch;

    float multiLayerWhite = clamp(strokeLayer1 * strokeLayer2 + strokeLayer2 * strokeLayer3 + contourInk * 0.45, 0.0, 1.0);
    vec3 whitePenInk = mix(DARK_WHITE_INK_COLOR * 0.92, vec3(0.985, 0.980, 0.968), multiLayerWhite);

    vec3 finalDark = mix(blackCardBase, whitePenInk, totalInk * 0.93);
    finalDark = clamp(finalDark, 0.012, 0.98);

    // =========================================================================
    // MODE B: BLACK IRON-GALL DIP PEN ON ALABASTER SKETCH PAPER (uTheme = 1.0)
    // =========================================================================
    float paperModulation = (microGrain - 0.5) * microAlbedoStr;
    vec3 sketchPaperBase = blendedBaseColor * (0.84 + 0.16 * blendedTexColor) * (1.0 + paperModulation);

    float baseNdotL = 0.64;
    float paperToothShade = (max(dot(wallGrainN, keyDir), 0.0) - baseNdotL) * 0.34;
    float paperTorchWarmth = max(dot(wallGrainN, lightDir), 0.0) * directTorch * 0.08;
    vec3 lightPaper = sketchPaperBase * (1.0 + paperToothShade + paperTorchWarmth);

    // Crisp iron-gall ink: clean dark sepia-black in single hairlines, deepest velvet black where cross-hatching overlaps
    float overlapRichness = clamp(strokeLayer1 * strokeLayer2 + strokeLayer2 * strokeLayer3 + strokeLayer3 * strokeLayer4 + contourInk * 0.4, 0.0, 1.0);
    vec3 blackPenInk = mix(LIGHT_INK_COLOR + vec3(0.045, 0.042, 0.038), LIGHT_INK_COLOR * 0.52, overlapRichness);

    vec3 finalLight = mix(lightPaper, blackPenInk, totalInk * 0.94);
    finalLight = clamp(finalLight, 0.05, 0.98);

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
  description: '现代细尖钢笔斜向微弧排线与五官虚实勾边，兼具高光留白、干笔飞白概率断触与黑卡白钢笔速写。',
  vertexShader: BASE_RELIEF_VERTEX_SHADER,
  fragmentShader: BARGUE_HATCHING_FRAGMENT_SHADER,
};
