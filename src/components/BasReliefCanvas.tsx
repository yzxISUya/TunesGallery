import React, { useMemo, useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { generatePortraitReliefMaps } from '../utils/proceduralRelief';

export type ThemeMode = 'obsidian' | 'alabaster';

interface BasReliefSceneProps {
  portraitUrl: string;
  hotspots: Array<[number, number]>;
  isPlaying: boolean;
  activeMotif: 'fuji' | 'clockwork' | 'silk' | 'eclipse' | 'echo';
  scrollProgress: number;
  themeMode: ThemeMode;
  ambientPulseEnabled: boolean;
}

const VERTEX_SHADER = /* glsl */ `
  uniform sampler2D uHeightMap;
  uniform sampler2D uTrailMap;
  uniform float uTime;
  uniform float uScroll;
  uniform float uIsPlaying;
  uniform float uPlaneAspect;
  uniform float uImageAspect;

  varying vec2 vUv;
  varying vec2 vPortraitUv;
  varying vec3 vWorldPos;
  varying float vReveal;

  vec2 getContainUv(vec2 uv, float planeAspect, float imageAspect) {
    float scaleX = max(planeAspect / imageAspect, 1.0);
    float scaleY = max(imageAspect / planeAspect, 1.0);
    return vec2(
      (uv.x - 0.5) * scaleX + 0.5,
      (uv.y - 0.5) * scaleY + 0.5
    );
  }

  void main() {
    vUv = uv;
    vPortraitUv = clamp(getContainUv(uv, uPlaneAspect, uImageAspect), 0.002, 0.998);

    // Sample portrait height (0 on flat wall, >0 on artist figure)
    float portraitHeight = texture2D(uHeightMap, vPortraitUv).r;

    // Sample high-precision asymmetric reveal field (fast rise on approach, slow half-speed decay on leave + optional random pulse)
    float fieldVal = texture2D(uTrailMap, uv).r;
    float revealMask = smoothstep(0.02, 0.72, fieldVal);
    vReveal = revealMask;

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
  uniform sampler2D uWallNormalMap;
  uniform sampler2D uHeightMap;
  uniform sampler2D uVeinMap;
  uniform sampler2D uTrailMap;
  uniform vec3 uLightPos;
  uniform vec3 uPulseLightPos;
  uniform float uPulseStrength;
  uniform vec2 uMouseUv;
  uniform float uTime;
  uniform float uTheme; // 0.0 = Obsidian Dark Marble, 1.0 = Alabaster Plaster
  uniform float uIsPlaying;
  uniform float uPlaneAspect;

  varying vec2 vUv;
  varying vec2 vPortraitUv;
  varying vec3 vWorldPos;
  varying float vReveal;

  void main() {
    // High-precision reveal mask from floating-point field
    float fieldVal = texture2D(uTrailMap, vUv).r;
    float reveal = smoothstep(0.02, 0.70, fieldVal);

    // Effective height is scaled by reveal (0 far from active zones!)
    float rawHeight = texture2D(uHeightMap, vPortraitUv).r;
    float height = rawHeight * reveal;
    float vein = texture2D(uVeinMap, vPortraitUv).r;

    // Blend between flat undisturbed stone wall normal (reveal=0) and sculpted portrait normal (reveal=1)
    vec3 wallN = texture2D(uWallNormalMap, vPortraitUv).rgb * 2.0 - 1.0;
    vec3 portraitN = texture2D(uPortraitNormalMap, vPortraitUv).rgb * 2.0 - 1.0;
    vec3 blendedN = mix(wallN, portraitN, reveal);
    vec3 normal = normalize(vec3(blendedN.xy * mix(0.8, 1.55, reveal), blendedN.z));

    // Primary 3D Flashlight vector from surface to cursor point light
    vec3 lightVec = uLightPos - vWorldPos;
    float dist = length(lightVec);
    vec3 lightDir = normalize(lightVec);

    // Secondary soft illumination for autonomous random pulses AND lingering slow-fading trail
    vec3 pulseVec = uPulseLightPos - vWorldPos;
    float pulseDist = length(pulseVec);
    vec3 pulseDir = normalize(pulseVec);
    float pulseFalloff = smoothstep(2.4, 0.2, pulseDist) * uPulseStrength;

    // Torch falloff combines direct cursor proximity and lingering reveal glow so slow-fading relief stays softly lit while sinking!
    float directTorch = smoothstep(2.15, 0.15, dist);
    float lingeringGlow = reveal * 0.68;
    float torchFalloff = max(directTorch, max(lingeringGlow, pulseFalloff));

    // Soft Heightfield Self-Shadowing along active light direction
    vec2 lightDirUv = normalize(uMouseUv - vUv + vec2(0.0001));
    float shadow = 0.0;
    float stepSize = 0.0045;
    for (int i = 1; i <= 5; i++) {
      float fi = float(i);
      vec2 sampleUv = vPortraitUv + lightDirUv * (stepSize * fi);
      float sampleH = texture2D(uHeightMap, sampleUv).r * reveal;
      float heightDiff = sampleH - height - (fi * 0.012);
      if (heightDiff > 0.0) {
        shadow += heightDiff * (1.1 / fi);
      }
    }
    float selfShadow = clamp(1.0 - shadow * 3.2, 0.32, 1.0);

    // Diffuse & Specular from cursor torch + autonomous pulse light
    float diff = max(dot(normal, lightDir), 0.0) * selfShadow;
    float pulseDiff = max(dot(normal, pulseDir), 0.0) * selfShadow * pulseFalloff;

    // Studio directional light for sculptural shading inside any revealed zone
    vec3 keyDir = normalize(vec3(-0.45, 0.62, 0.65));
    float keyDiff = max(dot(normal, keyDir), 0.0);

    vec3 viewDir = normalize(vec3(0.0, 0.0, 4.2) - vWorldPos);
    vec3 halfDir = normalize(lightDir + viewDir);
    float spec = pow(max(dot(normal, halfDir), 0.0), 28.0) * selfShadow;

    float edgeSlope = clamp(length(normal.xy), 0.0, 1.0);

    // =========================================================================
    // MODE A: OBSIDIAN DARK MARBLE (Faithful to immersive-g.com/the-studio/)
    // =========================================================================
    vec3 darkWall = vec3(0.028, 0.028, 0.030);
    vec3 sculptedStone = mix(darkWall, vec3(0.175, 0.165, 0.152), height * 0.85 + vein * 0.18 * reveal);

    vec3 darkLit = darkWall * 0.75;
    darkLit += sculptedStone * (keyDiff * 0.58 + (diff + pulseDiff * 0.7) * 0.82) * reveal * (0.42 + 0.58 * torchFalloff);
    darkLit += vec3(0.45, 0.40, 0.34) * spec * reveal * torchFalloff * (0.4 + edgeSlope * 0.6);

    // Subtle golden kintsugi crack glow under cursor or active random swell
    float crackMask = pow(vein, 2.8) * max(smoothstep(1.35, 0.08, dist), pulseFalloff * 0.7) * reveal;
    vec3 crackGlow = vec3(0.82, 0.64, 0.38) * crackMask * (0.65 + uIsPlaying * 0.35);

    vec3 finalDark = clamp(darkLit + crackGlow, 0.02, 0.46);

    // =========================================================================
    // MODE B: ALABASTER PLASTER (Faithful to immersive-g.com Home Page)
    // =========================================================================
    vec3 plasterAlbedo = vec3(0.79, 0.786, 0.776);
    float baseNdotL = 0.64;
    float slopeDelta = ((keyDiff - baseNdotL) * 0.68 + (diff + pulseDiff * 0.6 - 0.5) * 0.42 * torchFalloff) * reveal;
    float shadowDarkening = (1.0 - selfShadow) * 0.38 * reveal;

    float sculpturalLuminance = 1.0 + slopeDelta - shadowDarkening;
    vec3 plasterLit = plasterAlbedo * sculpturalLuminance;
    plasterLit += vec3(0.035, 0.028, -0.01) * reveal * edgeSlope * torchFalloff;

    vec3 finalLight = clamp(plasterLit, 0.44, 0.92);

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

function SculpturalBasRelief({
  portraitUrl,
  hotspots,
  isPlaying,
  scrollProgress,
  themeMode,
  ambientPulseEnabled,
}: BasReliefSceneProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const shaderMatRef = useRef<THREE.ShaderMaterial>(null);
  const { viewport } = useThree();

  // High-precision floating-point reveal grid (128x128) for exact asymmetric Attack (fast rise) vs Decay (half-speed slow fade)
  const GRID_SIZE = 128;
  const { revealFloatGrid, revealBytes, trailTexture } = useMemo(() => {
    const floatGrid = new Float32Array(GRID_SIZE * GRID_SIZE);
    const bytes = new Uint8Array(GRID_SIZE * GRID_SIZE * 4);

    // Subtle initial focal reveal on portrait's primary focal point when page first loads
    for (let y = 0; y < GRID_SIZE; y++) {
      const v = y / (GRID_SIZE - 1);
      for (let x = 0; x < GRID_SIZE; x++) {
        const u = x / (GRID_SIZE - 1);
        const d = Math.hypot((u - 0.51) * 1.5, v - 0.60);
        const val = Math.max(0, 1.0 - d / 0.22);
        const smoothVal = val * val * (3 - 2 * val) * 0.85;
        floatGrid[y * GRID_SIZE + x] = smoothVal;
        const b = Math.floor(smoothVal * 255);
        const idx = (y * GRID_SIZE + x) * 4;
        bytes[idx] = b;
        bytes[idx + 1] = b;
        bytes[idx + 2] = b;
        bytes[idx + 3] = 255;
      }
    }

    const tex = new THREE.DataTexture(bytes, GRID_SIZE, GRID_SIZE, THREE.RGBAFormat);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;

    return { revealFloatGrid: floatGrid, revealBytes: bytes, trailTexture: tex };
  }, []);

  // Low-frequency autonomous pulses state
  const pulsesRef = useRef<AutonomousPulse[]>([]);
  const nextPulseTimerRef = useRef<number>(1.2);
  const lastHotspotIdxRef = useRef<number>(-1);

  const placeholder = useMemo(() => createPlaceholderTexture(), []);

  const uniforms = useMemo(
    () => ({
      uPortraitNormalMap: { value: placeholder },
      uWallNormalMap: { value: placeholder },
      uHeightMap: { value: placeholder },
      uVeinMap: { value: placeholder },
      uTrailMap: { value: trailTexture },
      uLightPos: { value: new THREE.Vector3(0, 0.2, 1.15) },
      uPulseLightPos: { value: new THREE.Vector3(0, 0, 1.25) },
      uPulseStrength: { value: 0.0 },
      uMouseUv: { value: new THREE.Vector2(0.5, 0.6) },
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uTheme: { value: 0.0 },
      uIsPlaying: { value: 0.0 },
      uPlaneAspect: { value: 1.5 },
      uImageAspect: { value: 1.5 },
    }),
    [placeholder, trailTexture]
  );

  // Load and switch 3D portrait relief maps whenever portraitUrl changes
  useEffect(() => {
    let mounted = true;
    generatePortraitReliefMaps(portraitUrl, 1200, 800)
      .then((maps) => {
        if (!mounted || !shaderMatRef.current) return;
        shaderMatRef.current.uniforms.uPortraitNormalMap.value = maps.portraitNormalMap;
        shaderMatRef.current.uniforms.uWallNormalMap.value = maps.wallNormalMap;
        shaderMatRef.current.uniforms.uHeightMap.value = maps.heightMap;
        shaderMatRef.current.uniforms.uVeinMap.value = maps.veinMap;
        shaderMatRef.current.uniforms.uImageAspect.value = maps.aspect;
        shaderMatRef.current.needsUpdate = true;

        // Trigger a gentle welcoming reveal swell around the new artist's face and upper shoulder
        const [focusX, focusY] = hotspots[0] ?? [0.5, 0.62];
        const [secX, secY] = hotspots[1] ?? [0.5, 0.42];
        pulsesRef.current = [
          {
            uvX: focusX,
            uvY: focusY,
            age: 0.55,
            duration: 4.5,
            radius: 0.27,
            intensity: 0.9,
          },
          {
            uvX: secX,
            uvY: secY,
            age: 0.25,
            duration: 4.2,
            radius: 0.23,
            intensity: 0.75,
          },
        ];
      })
      .catch((err) => console.error('Failed to generate portrait relief maps:', err));
    return () => {
      mounted = false;
    };
  }, [portraitUrl, hotspots]);

  const mouseTarget = useRef(new THREE.Vector2(0.0, 0.18));
  const smoothedMouse = useRef(new THREE.Vector2(0.0, 0.18));

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -(e.clientY / window.innerHeight) * 2 + 1;
      mouseTarget.current.set(x, y);
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  const planeWidth = viewport.width * 1.04;
  const planeHeight = viewport.height * 1.04;
  const planeAspect = planeWidth / planeHeight;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const elapsed = state.clock.getElapsedTime();

    const lerpFactor = 1.0 - Math.exp(-6.5 * dt);
    smoothedMouse.current.lerp(mouseTarget.current, lerpFactor);

    const uvX = smoothedMouse.current.x * 0.5 + 0.5;
    const uvY = smoothedMouse.current.y * 0.5 + 0.5;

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
          duration: 4.2 + Math.random() * 1.8, // Slow, meditative 4.2s - 6.0s breathing cycle
          radius: 0.22 + Math.random() * 0.06,
          intensity: 0.72 + Math.random() * 0.18,
        });

        // Low-frequency interval before next autonomous swell (2.6s - 4.2s)
        nextPulseTimerRef.current = 2.6 + Math.random() * 1.6;
      }
    }

    // Advance active autonomous pulses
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

    // 2. Update Asymmetric Reveal Field:
    // - Fast Attack (rate = 14.0/s) when cursor approaches
    // - Half-Speed Slow Decay (rate = 0.26/s -> takes ~3.8 seconds to gently subside) when cursor leaves
    const attackRate = 14.0;
    const decayRate = 0.26;
    const cursorRadius = isPlaying ? 0.26 : 0.23;

    for (let y = 0; y < GRID_SIZE; y++) {
      const gv = y / (GRID_SIZE - 1);
      for (let x = 0; x < GRID_SIZE; x++) {
        const gu = x / (GRID_SIZE - 1);
        const idx = y * GRID_SIZE + x;

        // Cursor target contribution at (gu, gv)
        const dx = (gu - uvX) * planeAspect;
        const dy = gv - uvY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        let targetVal = 0.0;
        if (dist < cursorRadius) {
          const t = 1.0 - dist / cursorRadius;
          targetVal = t * t * (3.0 - 2.0 * t);
        }

        // Autonomous pulse contribution (if any active)
        for (const p of activePulses) {
          const pdx = (gu - p.uvX) * planeAspect;
          const pdy = gv - p.uvY;
          const pDist = Math.sqrt(pdx * pdx + pdy * pdy);
          if (pDist < p.radius) {
            const pt = 1.0 - pDist / p.radius;
            const pSpatial = pt * pt * (3.0 - 2.0 * pt);
            const pTimeEnv = Math.sin((p.age / p.duration) * Math.PI);
            const pVal = pSpatial * pTimeEnv * p.intensity;
            if (pVal > targetVal) {
              targetVal = pVal;
            }
          }
        }

        const currentVal = revealFloatGrid[idx];
        let nextVal: number;
        if (targetVal > currentVal) {
          // Fast emergence when cursor approaches
          nextVal = currentVal + (targetVal - currentVal) * Math.min(1.0, attackRate * dt);
        } else {
          // Slow, graceful half-speed recession when cursor leaves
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
      u.uTime.value = elapsed;
      u.uScroll.value = THREE.MathUtils.lerp(u.uScroll.value, scrollProgress, dt * 5);
      u.uTheme.value = THREE.MathUtils.lerp(
        u.uTheme.value,
        themeMode === 'alabaster' ? 1.0 : 0.0,
        dt * 4.5
      );
      u.uIsPlaying.value = THREE.MathUtils.lerp(u.uIsPlaying.value, isPlaying ? 1.0 : 0.0, dt * 4);
      u.uPlaneAspect.value = planeAspect;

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
      const targetRotX = -smoothedMouse.current.y * 0.018;
      const targetRotY = smoothedMouse.current.x * 0.022;
      meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, targetRotX, dt * 3);
      meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, targetRotY, dt * 3);

      const targetY = scrollProgress * 0.28;
      meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, targetY, dt * 4);
    }
  });

  return (
    <mesh ref={meshRef} position={[0, 0, 0]}>
      <planeGeometry args={[planeWidth, planeHeight, 256, 170]} />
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
  hotspots,
  isPlaying,
  activeMotif,
  scrollProgress,
  themeMode,
  ambientPulseEnabled,
}) => {
  return (
    <div
      className={`fixed inset-0 z-0 pointer-events-none select-none overflow-hidden transition-colors duration-700 ${
        themeMode === 'alabaster' ? 'bg-[#cbc9c4]' : 'bg-[#09090a]'
      }`}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 4.2], fov: 40, near: 0.1, far: 25 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
        }}
      >
        <SculpturalBasRelief
          portraitUrl={portraitUrl}
          hotspots={hotspots}
          isPlaying={isPlaying}
          activeMotif={activeMotif}
          scrollProgress={scrollProgress}
          themeMode={themeMode}
          ambientPulseEnabled={ambientPulseEnabled}
        />
      </Canvas>
    </div>
  );
};
