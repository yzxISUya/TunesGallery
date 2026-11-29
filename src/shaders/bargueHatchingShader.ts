import { ShaderPreset } from './types';
import { BASE_RELIEF_VERTEX_SHADER } from './commonVertex';

export const BARGUE_HATCHING_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uPortraitNormalMap;
  uniform sampler2D uPrevPortraitNormalMap;
  uniform sampler2D uWallNormalMap;
  uniform sampler2D uHeightMap;
  uniform sampler2D uPrevHeightMap;
  uniform sampler2D uShadowHeightMap;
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
  // 人类细尖钢笔排线素描核心参数 (Alphonse Dunn 3-Tier Quantized Pen & Ink)
  // ===========================================================================
  // 最深暗部（第 3 档 1.0x）基准线密；中灰第 2 档自动抽稀为 1.7x，大面积亮灰第 1 档抽稀为 3.0x 疏线（推荐：175.0 ~ 235.0）
  const float BASE_STROKE_DENSITY = 198.0;
  // 手腕单笔纵向分段频率：越小单根笔触越修长舒展，越大笔触越短促松动（推荐：10.0 ~ 18.0）
  const float STROKE_SEG_FREQ = 13.2;
  // 钢笔笔尖基准粗细倍率（对应亮部第 1 档细针管笔基准线宽，推荐：0.75 ~ 1.30）
  const float STROKE_THICKNESS = 0.94;
  // 明暗区域三档粗细最大倍率：亮部细档 1.0x -> 中灰中档自动取中值(1.4x) -> 暗部粗档 1.8x（1.0=全局等粗，推荐：1.50 ~ 2.10）
  const float STROKE_TIER_MAX_MULT = 2.00;
  // 副排线（交叉菱形网眼）出现比例总控：越小画面越以单向主排线为主导，越大交叉暗部越重（推荐：0.40 ~ 1.00）
  const float CROSS_HATCH_AMOUNT = 0.78;
  // 五官与外轮廓勾边物理粗细：0.0=关闭勾边；只改变描边像素粗细（0.35=极细游丝，0.75=标准细钢笔，1.00=重压粗勾线），墨色恒定实黑不发灰！
  const float CONTOUR_THICKNESS = 0.15;
  // 五官与衣纹勾边丰富度：只控制“勾多少细节”（0.45=仅勾眼瞳/唇缝/主轮廓，1.0=标准结构线，1.45=丰富衣纹细节），不改变墨色深浅！
  const float CONTOUR_AMOUNT = 0.85;
  // 顺应块面起伏的手腕微弧度：0.0=纯平行斜线，1.0=自然包裹五官/衣褶起伏（推荐：0.40 ~ 1.40）
  const float FORM_FOLLOW_STRENGTH = 0.76;
  // 手绘松弛与不均匀度：控制邻线间距微抖、单笔长短错落与轻重笔压（推荐：0.30 ~ 0.85）
  const float STROKE_IRREGULARITY = 0.56;
  // 受光面高光留白比例：越大亮部白纸留空越广，调小则让 3.0x 稀疏细线更早轻掠过灰亮转折面（推荐：0.30 ~ 0.62）
  const float HIGHLIGHT_RESERVE = 0.38;
  // 干笔中段概率断触率：亮部疏线轻快掠过时断触率更高，暗部重压时更连贯（0.0=不断触，推荐：0.18 ~ 0.42）
  const float DRY_SKIP_PROBABILITY = 0.28;
  // 粗糙画纸对笔触边缘的刮擦毛边感：0.0=顺滑纸面，1.0=粗纹画纸干擦（推荐：0.25 ~ 0.80）
  const float DRY_SCRAPE_ROUGHNESS = 0.50;
  // [预留升级开关] 断触空白处点缀微墨点的概率：默认 0.0 关闭；调至 0.35~0.65 即开启断触点墨
  const float DRY_SKIP_DOT_STRENGTH = 0.50;

  // 浅色主题（白纸/白石膏）古典铁胆钢笔墨色（微暖深炭黑）
  const vec3 LIGHT_INK_COLOR = vec3(0.165, 0.155, 0.150);
  // 深色主题（黑卡纸）高光白钢笔墨色（樱花/百乐高光白笔微暖钛白）
  const vec3 DARK_WHITE_INK_COLOR = vec3(0.942, 0.930, 0.904);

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
   * Samples a razor-sharp ~1px anatomical crease (x), convex catch-light ridge (y), and silhouette break (z)
   * seed signal so morphological pen-nib disk dilation scales physical stroke width cleanly with 100% solid ink!
   */
  vec3 sampleContourSignals(sampler2D cavTex, sampler2D normTex, vec2 pUv) {
    float c0 = textureLod(cavTex, pUv, 0.0).r;
    float cRef = textureLod(cavTex, pUv, 1.55).r;
    vec3 n0 = normalize(textureLod(normTex, pUv, 0.0).rgb * 2.0 - 1.0);
    vec3 nRef = normalize(textureLod(normTex, pUv, 1.65).rgb * 2.0 - 1.0);

    float crease = max(cRef - c0, 0.0) * 8.2;
    float ridge = max(c0 - cRef, 0.0) * 8.2;
    float silBreak = length(n0 - nRef) * 2.35;
    return vec3(crease, ridge, silBreak);
  }

  /**
   * Evaluates one fine-nib pen-and-ink hatching pass with quantized multi-tier track spacing
   * and explicit Primary vs. Subordinate stroke hierarchy (weightMult):
   * - tierMode == 3 (Hero Primary Layer): broad 3.0x sparse zone -> 1.7x midtone -> compact 1.0x shadow core
   * - tierMode == 2 (Subordinate Cross Layer): 2.0x open diamond mesh -> 1.0x deep core diamond
   * - tierMode == 1 (Restrained Crevice Accent): deepest occlusion only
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
    float weightMult,
    float curveSign,
    float seed,
    int tierMode
  ) {
    if (layerTone <= 0.010) return 0.0;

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

    float groupId = floor(strokeId * 0.29);
    vec2 hTrack = hash22(vec2(strokeId * 1.17, seed));
    vec2 hGroup = hash22(vec2(groupId * 1.73, seed + 9.1));

    // Quantized spacing tiers with generously expanded 3.0x sparse & 1.7x mid plateaus,
    // holding 1.0x dense infill strictly for deep shadow cores!
    float tierBase = 0.02;
    float tierSpan = 0.50;

    if (tierMode == 3) {
      float macro3 = floor(strokeId * 0.33333334);
      int slot3 = int(clamp(floor(strokeId - macro3 * 3.0 + 0.5), 0.0, 2.0));
      float superBlock = floor(macro3 * 0.16666667);
      vec2 hSuper = hash22(vec2(superBlock * 2.13, seed + 3.7));
      int anchorSlot = int(floor(hSuper.x * 1.99));
      int relSlot = slot3 - anchorSlot;
      if (relSlot < 0) relSlot += 3;

      vec2 hMac3 = hash22(vec2(macro3 * 1.61, seed + 11.3));

      if (relSlot == 0) {
        // Tier 1 (3.0x wide spacing): dominates bright & mid halftones [0.008 .. 0.48]
        tierBase = 0.008;
        tierSpan = 0.16;
      } else if (relSlot == 2 && hMac3.x < 0.77) {
        // Tier 2 (1.7x medium spacing): models mid-to-shadow planes [0.48 .. 0.78]
        tierBase = 0.48;
        tierSpan = 0.18;
      } else {
        // Tier 3 (1.0x dense spacing): reserved strictly for the deepest shadow core [0.78 .. 0.96]
        tierBase = 0.78;
        tierSpan = 0.17;
      }
    } else if (tierMode == 2) {
      float macro2 = floor(strokeId * 0.5);
      int slot2 = int(clamp(floor(strokeId - macro2 * 2.0 + 0.5), 0.0, 1.0));
      float superBlock2 = floor(macro2 * 0.22);
      int anchor2 = int(floor(hash22(vec2(superBlock2 * 1.91, seed + 5.3)).x * 1.99));

      if (slot2 == anchor2) {
        // Cross Tier 1 (2.0x open diamond): light subordinate cross-strokes
        tierBase = 0.02;
        tierSpan = 0.28;
      } else {
        // Cross Tier 2 (1.0x tight diamond): only in the darkest core crevices
        tierBase = 0.58;
        tierSpan = 0.28;
      }
    }

    // 3-Tier Quantized Micron Pen Gauge (Bright Fine 1.0x -> Mid-Gray Medium 1.4x -> Shadow Bold 1.8x):
    // Three distinct flat plateaus aligned with the 3 tonal zones, joined by short smooth steps so lines never kink!
    float halfStep = (max(STROKE_TIER_MAX_MULT, 1.0) - 1.0) * 0.5;
    float tierStepMid  = smoothstep(0.36, 0.48, layerTone);
    float tierStepBold = smoothstep(0.72, 0.84, layerTone);
    float micronTierMult = 1.0 + halfStep * (tierStepMid + tierStepBold);

    // Base duty ~0.088 ensures even Tier-1 (1.0x) sits cleanly above sub-pixel clamp (~0.95px crisp solid line),
    // so 1.4x (~1.35px) and 1.8x (~1.72px) render with true, un-clamped physical width separation!
    float baseHalfDuty = 0.088 * micronTierMult * STROKE_THICKNESS * weightMult;
    float toothScrape = 1.0 - paperValley * mix(0.32, 0.12, tierStepMid) * DRY_SCRAPE_ROUGHNESS;
    float creaseLift = 1.0 - grooveCut * 0.55;

    // Brisker dry-nib skipping (1.45x) on light sparse strokes; firmer ink contact in deep shadows
    float toneSkipMod = mix(1.45, 1.00, smoothstep(0.05, 0.46, layerTone))
                      * mix(1.00, 0.26, smoothstep(0.68, 0.96, layerTone));

    float layerInk = 0.0;

    for (int r = 0; r < 2; r++) {
      float fr = float(r);
      float sCoord = sRaw * STROKE_SEG_FREQ + hTrack.x * 6.73 + hGroup.x * 2.31 + fr * 0.5;
      float segId = floor(sCoord);
      float localS = (sCoord - segId) - 0.5;

      vec2 hSeg = hash22(vec2(strokeId * 1.39 + fr * 19.7, segId * 2.53 + seed));

      float reachRand = 0.64 * hSeg.y + 0.36 * hGroup.y;
      float reachThresh = tierBase + reachRand * tierSpan;
      float toneMargin = layerTone - reachThresh;

      if (toneMargin > 0.0) {
        float segHalfLen = clamp(
          mix(0.25, 0.38, smoothstep(0.16, 0.80, layerTone))
          * (1.0 + (hSeg.x - 0.5) * 0.28 * STROKE_IRREGULARITY),
          0.14, 0.49
        );
        // Normalized stroke progress along right-handed wrist pull (+localS touch-down -> -localS flick-off):
        // strokeU = 0.0 at upper-right nib landing, strokeU = 1.0 at lower-left lift-off flick
        float strokeU = 0.5 - localS / (2.0 * segHalfLen);

        if (strokeU > 0.0 && strokeU < 1.0) {
          // Asymmetric Micron Pen Longitudinal Profile:
          // 1) Short rounded touch-down (~6%, u in [0.00, 0.06]): semicircular nib landing + subtle micro dwell
          float headT = clamp(strokeU / 0.06, 0.0, 1.0);
          float headCap = sqrt(headT * (2.0 - headT));
          float startDwell = 1.0 + 0.06 * sin(clamp((strokeU - 0.012) / 0.075, 0.0, 1.0) * 3.14159265);

          // 2) Clean uniform Micron shaft across middle ~75%–80% (flat at 1.0 through 0.74; >=92% up to 0.805)
          // 3) Elongated wrist flick (~26%, u in [0.74, 1.00]): C1-smooth lift-off sweeping to a razor needle tip
          float tailT = clamp((strokeU - 0.74) / 0.26, 0.0, 1.0);
          float tailCap = pow(1.0 - tailT * tailT, 1.45);
          float tipTaper = headCap * startDwell * tailCap;

          // Steady wrist track on landing & shaft, with brisk slight whip acceleration into the flick tail
          float flickDeflect = (strokeU - 0.35 + 0.42 * tailT * tailT) * segHalfLen * 2.0;
          float wristFlick = (fract(hSeg.x * 4.3 + hSeg.y) - 0.5) * 0.24 * STROKE_IRREGULARITY * flickDeflect;
          float centerPos = 0.5 + ((hTrack.y - 0.5) * 0.22 + (hSeg.x - 0.5) * 0.16) * STROKE_IRREGULARITY + wristFlick;
          float distPx = abs(cellU - centerPos) * invFwU;

          float featherTaper = smoothstep(0.0, 0.06, toneMargin);
          // Restrained ±5% technical-pen touch keeps the 3 regional Micron gauges clean & readable
          float micronSteady = mix(1.0, 0.95 + 0.10 * fract(hSeg.x * 3.71 + hSeg.y * 5.13), STROKE_IRREGULARITY);

          // Mid-stroke probabilistic dry-nib skip: firm ink at touch-down (>0.10), brisker toward accelerated tail (<0.86)
          float dryNibPinch = 1.0;
          float skipDotInk = 0.0;
          if (DRY_SKIP_PROBABILITY > 0.001 && strokeU > 0.10 && strokeU < 0.86) {
            float skipFreq = 64.0;
            float skipCoord = sRaw * skipFreq + hTrack.y * 23.1 + fr * 7.7;
            float skipCell = floor(skipCoord);
            float skipLocal = (skipCoord - skipCell) - 0.5;
            vec2 hSkip = hash22(vec2(strokeId * 1.93 + seed, skipCell * 2.69 + fr * 13.0));

            float speedSkipBias = mix(0.72, 1.32, smoothstep(0.16, 0.78, strokeU));
            float skipChance = DRY_SKIP_PROBABILITY * (0.42 + 1.25 * paperValley) * toneSkipMod * speedSkipBias;

            if (hSkip.x < skipChance) {
              float skipCenter = (hSkip.y - 0.5) * 0.24;
              float gapHalf = (0.16 + 0.16 * fract(hSkip.x * 13.7)) * (0.78 + 0.52 * paperValley);
              float gapDist = abs(skipLocal - skipCenter);
              dryNibPinch = smoothstep(gapHalf * 0.50, gapHalf * 1.12, gapDist);

              // Optional upgrade hook: micro ink bead deposited inside active stroke dry-nib skip gaps
              if (DRY_SKIP_DOT_STRENGTH > 0.001 && featherTaper > 0.35 && fract(hSkip.y * 9.31) < DRY_SKIP_DOT_STRENGTH) {
                float alongSkipPx = gapDist / max(fwS * skipFreq, 1e-4);
                float dotRadPx = clamp(baseHalfDuty * featherTaper * invFwU * 0.80, 0.52, 1.50);
                skipDotInk = 1.0 - smoothstep(dotRadPx - 0.48, dotRadPx + 0.48, length(vec2(distPx, alongSkipPx)));
              }
            }
          }

          // Lock 100% solid shaft floor first so every Micron tier renders dark & crisp even at 1x DPR,
          // then apply tipTaper so both the 6% rounded start apex and 26% flick tail taper smoothly to 0px!
          float shaftDuty = baseHalfDuty * micronSteady * creaseLift * toothScrape * musicRipple;
          float shaftHalfPx = max(shaftDuty * invFwU, 0.38);
          float halfWidthPx = shaftHalfPx * tipTaper * featherTaper * dryNibPinch;

          float strokeInk = 0.0;
          if (halfWidthPx > 0.03) {
            float aaCenter = max(halfWidthPx, 0.34);
            float tipGain = smoothstep(0.03, 0.36, halfWidthPx);
            strokeInk = (1.0 - smoothstep(aaCenter - 0.45, aaCenter + 0.45, distPx)) * tipGain;
          }
          layerInk = max(layerInk, max(strokeInk, skipDotInk));
        }
      }
    }

    float minification = smoothstep(0.46, 0.88, fwU);
    return mix(layerInk, clamp(layerTone * 0.32, 0.0, 1.0), minification);
  }

  void main() {
    float fieldVal = textureLod(uTrailMap, vUv, 0.0).r;
    float reveal = max(smoothstep(0.02, 0.70, fieldVal), vWaveSweep * 0.82);

    // 1. Decode 16-bit sculptural height & surface attributes in uniform control flow
    float rawHeight = decodeHeight16Lod0(uHeightMap, vPortraitUv);
    float smoothH = textureLod(uShadowHeightMap, vPortraitUv, 0.0).r;
    float cavity = textureLod(uCavityMap, vPortraitUv, 0.0).r;
    vec3 portraitN = textureLod(uPortraitNormalMap, vPortraitUv, 0.0).rgb * 2.0 - 1.0;
    vec2 macroN = textureLod(uPortraitNormalMap, vPortraitUv, 3.2).rg * 2.0 - 1.0;

    if (uArtistMix < 0.999) {
      float prevWeight = 1.0 - smoothstep(0.0, 0.72, uArtistMix);
      float currWeight = smoothstep(0.18, 1.0, uArtistMix);

      float prevRawH = decodeHeight16Lod0(uPrevHeightMap, vPrevPortraitUv);
      rawHeight = prevRawH * prevWeight + rawHeight * currWeight;
      smoothH = mix(rawHeight, smoothH, currWeight);

      float prevCavity = textureLod(uPrevCavityMap, vPrevPortraitUv, 0.0).r;
      cavity = mix(prevCavity, cavity, currWeight);

      vec3 prevPortraitN = textureLod(uPrevPortraitNormalMap, vPrevPortraitUv, 0.0).rgb * 2.0 - 1.0;
      portraitN = normalize(mix(
        mix(vec3(0.0, 0.0, 1.0), prevPortraitN, prevWeight),
        portraitN,
        currWeight
      ));
      vec2 prevMacroN = textureLod(uPrevPortraitNormalMap, vPrevPortraitUv, 3.2).rg * 2.0 - 1.0;
      macroN = mix(prevMacroN, macroN, currWeight);
    } else {
      portraitN = normalize(portraitN);
    }

    float concavity = max(0.5 - cavity, 0.0) * 2.0;
    float convexity = max(cavity - 0.5, 0.0) * 2.0;
    float edgeSlope = clamp(length(portraitN.xy), 0.0, 1.0);

    // Precompute ALL screen-space derivatives in uniform control flow (100% ANGLE/D3D11 safe)
    float safeAspect = max(uImageAspect, 0.5);
    vec2 isoUv = vec2(vPortraitUv.x * safeAspect, vPortraitUv.y);
    vec2 Jx = dFdx(isoUv);
    vec2 Jy = dFdy(isoUv);
    vec2 gradSmoothH = vec2(dFdx(smoothH), dFdy(smoothH));
    float heightCliff = fwidth(rawHeight) * 40.0;

    // Physical emerged relief height: zero on flat uncarved wall AND zero where spotlight height settles back to paper!
    float emergedHeight = rawHeight * reveal;
    float silhouetteMask = smoothstep(0.006, 0.036, rawHeight);
    float reliefEmergence = silhouetteMask * smoothstep(0.03, 0.64, reveal);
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

    // Balanced sculptural roundness: preserves open sunlit planes across face & shirt!
    vec3 fullRoundN = normalize(vec3(blendedN.xy * mix(1.0, 2.10, reveal), blendedN.z));

    // 3. Open Studio Chiaroscuro Light & 8-Tap Horizon Soft-Cone Self-Shadowing
    vec3 lightVec = uLightPos - vWorldPos;
    float dist = length(lightVec);
    vec3 lightDir = lightVec / max(dist, 1e-4);
    vec3 sketchLightDir = normalize(vec3(lightVec.xy * 1.35 + vec2(-0.48, 0.40), 0.60));

    vec3 pulseVec = uPulseLightPos - vWorldPos;
    float pulseDist = length(pulseVec);
    vec3 pulseDir = normalize(vec3(pulseVec.xy * 1.35 + vec2(-0.32, 0.32), 0.58));
    float pulseFalloff = smoothstep(2.4, 0.2, pulseDist) * uPulseStrength;

    float rawTorchProx = smoothstep(2.15, 0.15, dist);
    float directTorch = rawTorchProx * torchStr;
    float waveGlow = max(vWaveSweep * 0.9, matWaveBand * 0.95);
    float torchFalloff = max(directTorch, max(fieldVal * 0.95, waveGlow));
    float normFalloff = max(rawTorchProx, max(fieldVal * 0.92, waveGlow));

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
        float shadowFloor = mix(0.05, 0.22, uTheme);
        selfShadow = mix(1.0, shadowFloor, shapedOcc * reveal * shadowFade);
      }
    }

    float cleanAo = mix(1.0, 0.76 + 0.24 * cavity, reveal);
    vec3 keyDir = normalize(vec3(-0.56, 0.50, 0.66));
    float cleanDiff = max(dot(fullRoundN, sketchLightDir), 0.0) * selfShadow * cleanAo;
    float cleanPulseDiff = max(dot(fullRoundN, pulseDir), 0.0) * pulseFalloff * cleanAo;
    float cleanKeyDiff = max(dot(fullRoundN, keyDir), 0.0) * cleanAo;

    // =========================================================================
    // 4. Airy Paper-First Chiaroscuro Drivers (Generous White & 3.0x Sparse Zone!)
    // =========================================================================
    // Light Mode: brighter open exposure + concave gamma (1.42) keeps ~75% of portrait in
    // pure white paper + airy 3.0x/1.7x single hatching, reserving 1.0x & cross-hatch for true deep shadows!
    float litExposure = mix(
      cleanKeyDiff * 0.96 + 0.04,
      cleanDiff * 0.69 + cleanKeyDiff * 0.36 + cleanPulseDiff * 0.34 + 0.02,
      clamp(torchFalloff * 1.05, 0.0, 1.0)
    );
    float litRimClear = convexity * smoothstep(0.40, 0.76, litExposure) * 0.22;
    float rawShade = (1.0 - litExposure) * 0.96 + (1.0 - selfShadow) * 0.34 + concavity * 0.17 - litRimClear;
    float reserveCutoff = mix(0.06, 0.34, HIGHLIGHT_RESERVE);
    float lightInkDrive = pow(smoothstep(reserveCutoff, 0.95, rawShade), 1.30);

    // Dark Mode Mirror: broad 3.0x/1.7x white strokes across lit planes, compact 1.0x & subtle diamond only on peak highlights
    float effDarkTorch = clamp(mix(0.92, torchStr, 0.35), 0.80, 1.10);
    float darkIllum = mix(
      cleanKeyDiff * 0.96,
      cleanDiff * effDarkTorch * 0.82 + cleanKeyDiff * 0.32 + cleanPulseDiff * 0.42,
      clamp(torchFalloff * 1.05, 0.0, 1.0)
    );
    float ridgeCatch = convexity * smoothstep(0.18, 0.62, darkIllum) * 0.32;
    float darkGrooveCut = smoothstep(0.10, 0.34, concavity);
    float rawWhiteSignal = (darkIllum + ridgeCatch)
                         * mix(0.04, 1.0, selfShadow * selfShadow)
                         * (1.0 - darkGrooveCut * 0.92)
                         * (0.56 + 0.44 * normFalloff);
    float darkReserveCutoff = mix(0.08, 0.36, HIGHLIGHT_RESERVE);
    float darkWhiteDrive = pow(smoothstep(darkReserveCutoff, 0.95, rawWhiteSignal), 1.24);

    // Couple tonal drive directly to physical reliefEmergence:
    // As spotlight height sinks back into flat paper at the rim, dense hatching steps down to 1.7x -> 3.0x sparse
    // and terminates in crisp needle-sharp solid-ink tips (zero semi-transparent eraser haze!)
    float activeDrive = mix(darkWhiteDrive, lightInkDrive, uTheme) * reliefEmergence;
    float activeGrooveCut = mix(darkGrooveCut, smoothstep(0.32, 0.62, concavity), uTheme);

    float strokeLayer1 = 0.0;
    float strokeLayer2 = 0.0;
    float strokeLayer3 = 0.0;
    float contourInk = 0.0;

    if (emergedHeight > 0.0010) {
      float fineTooth = paperNoise(isoUv * 380.0);
      float paperValley = clamp((0.55 - microGrain) * 0.68 + (0.62 - fineTooth) * 0.86, 0.0, 1.0);
      float wristWaveBase = paperNoise(isoUv * 7.6 + 3.1) - 0.5;

      float sonicWave = sin(dot(isoUv, vec2(9.5, 6.2)) - uSonicPhase * 2.2);
      float musicRipple = 1.0 + uIsPlaying * sonicWave * 0.07;

      // -----------------------------------------------------------------------
      // A. True Variable-Width Solid-Ink Pen Contour Layer (Height-Emergence Driven)
      // -----------------------------------------------------------------------
      float contourEmergence = silhouetteMask * smoothstep(0.08, 0.56, reveal);
      if (CONTOUR_THICKNESS > 0.01 && CONTOUR_AMOUNT > 0.01 && contourEmergence > 0.02) {
        float contourSkipNoise = paperNoise(isoUv * 105.0 + 17.4);
        float cAmt = clamp(CONTOUR_AMOUNT, 0.25, 2.2);
        // Nib naturally lifts thinner as relief sinks back into flat paper near the spotlight rim!
        float cThick = max(CONTOUR_THICKNESS, 0.10) * (0.35 + 0.65 * contourEmergence);

        float shadeWeight = clamp(1.0 - litExposure * 0.85 + (1.0 - selfShadow) * 0.48, 0.0, 1.0);
        float litRimWeight = clamp(darkIllum * 1.12, 0.0, 1.0) * mix(0.10, 1.0, selfShadow);
        float activeEdgeWeight = mix(litRimWeight, shadeWeight, uTheme);

        // Reuse already-decoded Mip-0 cavity & portraitN at center pixel when static (saves 2 texture taps!)
        vec3 maxSig;
        if (uArtistMix < 0.999) {
          float pW = 1.0 - smoothstep(0.0, 0.72, uArtistMix);
          float cW = smoothstep(0.18, 1.0, uArtistMix);
          vec3 currSig = sampleContourSignals(uCavityMap, uPortraitNormalMap, vPortraitUv);
          vec3 prevSig = sampleContourSignals(uPrevCavityMap, uPrevPortraitNormalMap, vPrevPortraitUv);
          maxSig = prevSig * pW + currSig * cW;
        } else {
          float cRef0 = textureLod(uCavityMap, vPortraitUv, 1.55).r;
          vec3 nRef0 = normalize(textureLod(uPortraitNormalMap, vPortraitUv, 1.65).rgb * 2.0 - 1.0);
          maxSig = vec3(
            max(cRef0 - cavity, 0.0) * 8.2,
            max(cavity - cRef0, 0.0) * 8.2,
            length(portraitN - nRef0) * 2.35
          );
        }

        // Morphological circular pen-nib dilation (3 concentric staggered rings = solid round nib disk!)
        // Scales physical stroke width from ~0.9px hairline (0.35) up to ~6px bold dip-pen line (2.0+)!
        float nibPressureScale = mix(0.58, 1.26, activeEdgeWeight);
        float dilateIsoRad = max(cThick * nibPressureScale - 0.30, 0.0) * 0.00215;

        if (dilateIsoRad > 0.00005 && uArtistMix >= 0.999) {
          vec2 rOuter = vec2(dilateIsoRad / safeAspect, dilateIsoRad);
          vec2 rInner = rOuter * 0.38;
          vec2 rMidDiag = rOuter * (0.68 * 0.7071);
          vec2 rOutDiag = rOuter * 0.7071;

          // Ring 1 (0.38 R cardinal cross) + Ring 2 (0.68 R diagonal cross) + Ring 3 (1.0 R 8-point octagon)
          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2( rInner.x, 0.0), 0.002, 0.998)));
          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2(-rInner.x, 0.0), 0.002, 0.998)));
          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2(0.0,  rInner.y), 0.002, 0.998)));
          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2(0.0, -rInner.y), 0.002, 0.998)));

          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2( rMidDiag.x,  rMidDiag.y), 0.002, 0.998)));
          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2(-rMidDiag.x,  rMidDiag.y), 0.002, 0.998)));
          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2( rMidDiag.x, -rMidDiag.y), 0.002, 0.998)));
          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2(-rMidDiag.x, -rMidDiag.y), 0.002, 0.998)));

          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2( rOuter.x, 0.0), 0.002, 0.998)));
          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2(-rOuter.x, 0.0), 0.002, 0.998)));
          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2(0.0,  rOuter.y), 0.002, 0.998)));
          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2(0.0, -rOuter.y), 0.002, 0.998)));
          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2( rOutDiag.x,  rOutDiag.y), 0.002, 0.998)));
          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2(-rOutDiag.x,  rOutDiag.y), 0.002, 0.998)));
          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2( rOutDiag.x, -rOutDiag.y), 0.002, 0.998)));
          maxSig = max(maxSig, sampleContourSignals(uCavityMap, uPortraitNormalMap, clamp(vPortraitUv + vec2(-rOutDiag.x, -rOutDiag.y), 0.002, 0.998)));
        }

        // Scale crease/silhouette relief amplitude by physical contourEmergence:
        // Shallow creases drop below threshold first as height flattens, terminating in solid crisp ink!
        maxSig *= contourEmergence;

        // For ultra-thin hairlines (cThick < 0.65), slice higher up the ridge crest to narrow sub-2px grooves
        // with ZERO opacity dimming (100% solid dark ink at every thickness!)
        float thinPinch = mix(1.52, 1.00, smoothstep(0.20, 0.65, cThick));

        float creaseGateL = (mix(0.42, 0.22, shadeWeight) / cAmt) * thinPinch;
        float creaseLineL = smoothstep(creaseGateL - 0.05, creaseGateL + 0.05, maxSig.x);

        float silSignalL = maxSig.z + heightCliff * contourEmergence * smoothstep(0.54, 0.88, edgeSlope) * 0.45;
        float silGateL = (mix(0.66, 0.36, shadeWeight) / cAmt) * thinPinch;
        float silLineL = smoothstep(silGateL - 0.05, silGateL + 0.06, silSignalL);

        float litContourSkip = smoothstep(0.18 * DRY_SKIP_PROBABILITY, 0.52 * DRY_SKIP_PROBABILITY + 0.05,
                                          contourSkipNoise + shadeWeight * 0.40 + maxSig.x * 0.50);
        float lightContour = max(creaseLineL, silLineL) * litContourSkip;

        float rimGateD = (mix(0.48, 0.22, litRimWeight) / cAmt) * thinPinch;
        float rimLineD = smoothstep(rimGateD - 0.05, rimGateD + 0.05, maxSig.y);

        float silGateD = (mix(0.72, 0.40, litRimWeight) / cAmt) * thinPinch;
        float silLineD = smoothstep(silGateD - 0.05, silGateD + 0.06, silSignalL) * smoothstep(0.20, 0.56, litRimWeight);

        float darkContourSkip = smoothstep(0.18 * DRY_SKIP_PROBABILITY, 0.52 * DRY_SKIP_PROBABILITY + 0.05,
                                           contourSkipNoise + litRimWeight * 0.38 + maxSig.y * 0.48);
        float darkContour = max(rimLineD, silLineD)
                          * smoothstep(0.06, 0.22, litRimWeight + maxSig.y * 0.20)
                          * (1.0 - darkGrooveCut)
                          * darkContourSkip;

        // 100% solid ink at every CONTOUR_THICKNESS (zero gray fade!)
        contourInk = mix(darkContour, lightContour, uTheme);
      }

      // -----------------------------------------------------------------------
      // B. Clear Primary-Dominant Hatching Hierarchy (Hero Layer 1 + Restrained Cross Accents)
      // -----------------------------------------------------------------------
      if (activeDrive > 0.006) {
        // Layer 1 (HERO PRIMARY +38 deg, full 1.00x..1.80x 3-tier Micron gauge):
        // Carries ~75% of tonal modeling via 3.0x(fine) -> 1.7x(mid) -> 1.0x(bold)!
        float tone1 = smoothstep(0.0, 0.94, activeDrive);
        strokeLayer1 = evalPenHatchLayer(
          isoUv, Jx, Jy, gradSmoothH, smoothH, macroN, activeGrooveCut,
          tone1, paperValley, wristWaveBase, musicRipple,
          0.6632, 1.00, 1.00, 1.00, 13.7, 3
        );

        // Layer 2 (SUBORDINATE +13 deg, slimmer 0.66x Micron gauge, looser 0.84x density):
        // Enters ONLY inside true shadows (> 0.56), staying clearly finer than bold Primary strokes!
        float tone2 = smoothstep(0.56, 0.98, activeDrive) * CROSS_HATCH_AMOUNT;
        if (tone2 > 0.010) {
          strokeLayer2 = evalPenHatchLayer(
            isoUv, Jx, Jy, gradSmoothH, smoothH, macroN, activeGrooveCut,
            tone2, paperValley, -wristWaveBase, musicRipple,
            0.2269, 0.84, 0.66, 0.78, 47.3, 2
          );
        }

        // Layer 3 (DEEP OCCLUSION ACCENT -25 deg, delicate 0.62x Micron gauge):
        // Strictly confined to the deepest ~12% cast-shadow crevices (> 0.82)!
        float tone3 = smoothstep(0.82, 1.00, activeDrive) * CROSS_HATCH_AMOUNT;
        if (tone3 > 0.010) {
          strokeLayer3 = evalPenHatchLayer(
            isoUv, Jx, Jy, gradSmoothH, smoothH, macroN, activeGrooveCut,
            tone3, paperValley, wristWaveBase * 0.85, musicRipple,
            -0.4363, 0.78, 0.62, 0.60, 89.1, 1
          );
        }
      }
    }

    float hatchInk = 1.0 - (1.0 - strokeLayer1) * (1.0 - strokeLayer2) * (1.0 - strokeLayer3);
    // Pure binary ink coverage: zero alpha-mask feathering at the spotlight boundary!
    float totalInk = clamp(max(hatchInk, contourInk), 0.0, 1.0);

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

    float overlapRichness = clamp(strokeLayer1 * strokeLayer2 + strokeLayer2 * strokeLayer3 + contourInk * 0.38, 0.0, 1.0);
    vec3 blackPenInk = mix(LIGHT_INK_COLOR + vec3(0.045, 0.042, 0.038), LIGHT_INK_COLOR * 0.55, overlapRichness);

    vec3 finalLight = mix(lightPaper, blackPenInk, totalInk * 0.92);
    finalLight = clamp(finalLight, 0.06, 0.98);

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
  description: '主次分明的三档同轨倍距钢笔排线（3:1.7:1 亮疏暗密），克制局部锐角副排线，兼具实黑可变粗细勾边、干笔断触与黑卡白钢笔速写。',
  vertexShader: BASE_RELIEF_VERTEX_SHADER,
  fragmentShader: BARGUE_HATCHING_FRAGMENT_SHADER,
};
