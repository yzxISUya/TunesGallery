export const BASE_RELIEF_VERTEX_SHADER = /* glsl */ `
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
