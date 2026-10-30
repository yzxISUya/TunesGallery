import React, { useMemo, useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { generatePortraitReliefMaps } from '../utils/proceduralRelief';

export type ThemeMode = 'obsidian' | 'alabaster';

interface BasReliefSceneProps {
  isPlaying: boolean;
  activeMotif: 'fuji' | 'clockwork' | 'silk' | 'eclipse' | 'echo';
  scrollProgress: number;
  themeMode: ThemeMode;
}

const VERTEX_SHADER = /* glsl */ `
  uniform sampler2D uHeightMap;
  uniform sampler2D uTrailMap;
  uniform vec2 uMouseUv;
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

    // Sample portrait height (0 on flat wall, >0 on Eason figure)
    float portraitHeight = texture2D(uHeightMap, vPortraitUv).r;

    // Sample fading mouse trail mask (0 far from cursor trail, 1 along recent cursor path)
    float trail = texture2D(uTrailMap, uv).r;

    // Also compute tight radial distance to current cursor in aspect-corrected UV space
    vec2 diffUv = (uv - uMouseUv) * vec2(uPlaneAspect, 1.0);
    float cursorDist = length(diffUv);
    float tightCursorSpot = smoothstep(0.32, 0.04, cursorDist);

    // Combined local reveal mask: 0.0 far away (model height is 100% ZERO!), 1.0 under cursor/trail
    float revealMask = smoothstep(0.04, 0.65, max(trail, tightCursorSpot));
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
    float trail = texture2D(uTrailMap, vUv).r;

    // Tight aspect-corrected distance to cursor
    vec2 diffUv = (vUv - uMouseUv) * vec2(uPlaneAspect, 1.0);
    float cursorDist = length(diffUv);
    float tightSpot = smoothstep(0.34, 0.03, cursorDist);

    // Local sculptural reveal mask: 0.0 far from cursor (flat wall), 1.0 where cursor reveals the sculpture!
    float reveal = smoothstep(0.03, 0.62, max(trail * 0.95, tightSpot));

    // Effective height is scaled by reveal (0 far from mouse!)
    float rawHeight = texture2D(uHeightMap, vPortraitUv).r;
    float height = rawHeight * reveal;
    float vein = texture2D(uVeinMap, vPortraitUv).r;

    // Blend between flat undisturbed stone wall normal (reveal=0) and sculpted portrait normal (reveal=1)
    vec3 wallN = texture2D(uWallNormalMap, vPortraitUv).rgb * 2.0 - 1.0;
    vec3 portraitN = texture2D(uPortraitNormalMap, vPortraitUv).rgb * 2.0 - 1.0;
    vec3 blendedN = mix(wallN, portraitN, reveal);
    vec3 normal = normalize(vec3(blendedN.xy * mix(0.8, 1.55, reveal), blendedN.z));

    // 3D Flashlight vector from surface to cursor point light
    vec3 lightVec = uLightPos - vWorldPos;
    float dist = length(lightVec);
    vec3 lightDir = normalize(lightVec);

    // Focused flashlight falloff (much tighter than before so far areas stay dark/unlit)
    float torchFalloff = smoothstep(2.15, 0.15, dist);

    // Soft Heightfield Self-Shadowing (scaled by reveal so flat wall has zero portrait shadow)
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

    // Diffuse & Specular from cursor torch
    float diff = max(dot(normal, lightDir), 0.0) * selfShadow;

    // Studio directional light for sculptural shading inside the revealed zone
    vec3 keyDir = normalize(vec3(-0.45, 0.62, 0.65));
    float keyDiff = max(dot(normal, keyDir), 0.0);

    vec3 viewDir = normalize(vec3(0.0, 0.0, 4.2) - vWorldPos);
    vec3 halfDir = normalize(lightDir + viewDir);
    float spec = pow(max(dot(normal, halfDir), 0.0), 28.0) * selfShadow;

    float edgeSlope = clamp(length(normal.xy), 0.0, 1.0);

    // =========================================================================
    // MODE A: OBSIDIAN DARK MARBLE (Faithful to immersive-g.com/the-studio/)
    // Far from cursor: pitch-dark obsidian wall. Near cursor: Eason relief emerges!
    // =========================================================================
    vec3 darkWall = vec3(0.028, 0.028, 0.030);
    vec3 sculptedStone = mix(darkWall, vec3(0.17, 0.16, 0.148), height * 0.85 + vein * 0.18 * reveal);

    // Ambient is very low; illumination is concentrated in the tight reveal & torch zone
    vec3 darkLit = darkWall * 0.75;
    darkLit += sculptedStone * (keyDiff * 0.55 + diff * 0.85) * reveal * (0.45 + 0.55 * torchFalloff);
    darkLit += vec3(0.45, 0.40, 0.34) * spec * reveal * torchFalloff * (0.4 + edgeSlope * 0.6);

    // Subtle golden kintsugi crack glow only right under the cursor
    float crackMask = pow(vein, 2.8) * smoothstep(1.35, 0.08, dist) * reveal;
    vec3 crackGlow = vec3(0.82, 0.64, 0.38) * crackMask * (0.65 + uIsPlaying * 0.35);

    vec3 finalDark = clamp(darkLit + crackGlow, 0.02, 0.46);

    // =========================================================================
    // MODE B: ALABASTER PLASTER (Faithful to immersive-g.com Home Page)
    // Far from cursor: flat matte grey-white plaster wall. Near cursor: relief rises!
    // =========================================================================
    vec3 plasterAlbedo = vec3(0.79, 0.786, 0.776);
    float baseNdotL = 0.64; // N=(0,0,1) dot keyDir
    float slopeDelta = ((keyDiff - baseNdotL) * 0.68 + (diff - 0.5) * 0.42 * torchFalloff) * reveal;
    float shadowDarkening = (1.0 - selfShadow) * 0.38 * reveal;

    float sculpturalLuminance = 1.0 + slopeDelta - shadowDarkening;
    vec3 plasterLit = plasterAlbedo * sculpturalLuminance;

    // Subtle warm iridescent halo at the edge of the revealed relief (like ig_mouse_move.png)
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

function SculpturalBasRelief({
  isPlaying,
  scrollProgress,
  themeMode,
}: BasReliefSceneProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const shaderMatRef = useRef<THREE.ShaderMaterial>(null);
  const { viewport } = useThree();

  // Offscreen canvas for localized mouse trail reveal (fades to pure 0 black so far areas have 0 height!)
  const { trailCtx, trailTexture } = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'rgb(0, 0, 0)';
    ctx.fillRect(0, 0, 256, 256);

    // Small initial focal reveal on Eason's eyes/face when page first opens
    const initGrad = ctx.createRadialGradient(128, 102, 4, 128, 102, 34);
    initGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    initGrad.addColorStop(0.55, 'rgba(140, 140, 140, 0.45)');
    initGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = initGrad;
    ctx.fillRect(0, 0, 256, 256);

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return { trailCanvas: canvas, trailCtx: ctx, trailTexture: tex };
  }, []);

  const placeholder = useMemo(() => createPlaceholderTexture(), []);

  const uniforms = useMemo(
    () => ({
      uPortraitNormalMap: { value: placeholder },
      uWallNormalMap: { value: placeholder },
      uHeightMap: { value: placeholder },
      uVeinMap: { value: placeholder },
      uTrailMap: { value: trailTexture },
      uLightPos: { value: new THREE.Vector3(0, 0.2, 1.15) },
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

  useEffect(() => {
    let mounted = true;
    generatePortraitReliefMaps('/images/eason-portrait.jpg', 1200, 800)
      .then((maps) => {
        if (!mounted || !shaderMatRef.current) return;
        shaderMatRef.current.uniforms.uPortraitNormalMap.value = maps.portraitNormalMap;
        shaderMatRef.current.uniforms.uWallNormalMap.value = maps.wallNormalMap;
        shaderMatRef.current.uniforms.uHeightMap.value = maps.heightMap;
        shaderMatRef.current.uniforms.uVeinMap.value = maps.veinMap;
        shaderMatRef.current.uniforms.uImageAspect.value = maps.aspect;
        shaderMatRef.current.needsUpdate = true;
      })
      .catch((err) => console.error('Failed to generate portrait relief maps:', err));
    return () => {
      mounted = false;
    };
  }, []);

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

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const elapsed = state.clock.getElapsedTime();

    const lerpFactor = 1.0 - Math.exp(-6.5 * dt);
    smoothedMouse.current.lerp(mouseTarget.current, lerpFactor);

    // Fade trail canvas back to pure black (rgb(0,0,0)) so unvisited / old areas sink back into flat stone!
    trailCtx.globalCompositeOperation = 'source-over';
    trailCtx.fillStyle = 'rgba(0, 0, 0, 0.045)';
    trailCtx.fillRect(0, 0, 256, 256);

    const uvX = smoothedMouse.current.x * 0.5 + 0.5;
    const uvY = smoothedMouse.current.y * 0.5 + 0.5;
    const cx = uvX * 256;
    const cy = (1.0 - uvY) * 256;

    // Tight brush radius (26px out of 256px) matching immersive-g.com's localized reveal
    trailCtx.globalCompositeOperation = 'lighter';
    const radius = isPlaying ? 30 : 25;
    const grad = trailCtx.createRadialGradient(cx, cy, 2, cx, cy, radius);
    grad.addColorStop(0, 'rgba(95, 95, 95, 0.65)');
    grad.addColorStop(0.55, 'rgba(40, 40, 40, 0.28)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    trailCtx.fillStyle = grad;
    trailCtx.beginPath();
    trailCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    trailCtx.fill();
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
      u.uPlaneAspect.value = planeWidth / planeHeight;

      const worldX = smoothedMouse.current.x * viewport.width * 0.52;
      const worldY = smoothedMouse.current.y * viewport.height * 0.52;
      u.uLightPos.value.set(worldX, worldY, 1.15);
      u.uMouseUv.value.set(uvX, uvY);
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
  isPlaying,
  activeMotif,
  scrollProgress,
  themeMode,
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
          isPlaying={isPlaying}
          activeMotif={activeMotif}
          scrollProgress={scrollProgress}
          themeMode={themeMode}
        />
      </Canvas>
    </div>
  );
};
