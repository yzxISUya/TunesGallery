import React, { useMemo, useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { loadArtistReliefMaps, getMaterialTexture } from '../utils/proceduralRelief';
import { artists } from '../data/tracks';
import { MaterialPreset, defaultMaterial, materials } from '../data/materials';
import { ShaderPreset, defaultShader } from '../shaders';

export type ThemeMode = 'obsidian' | 'alabaster';

interface BasReliefSceneProps {
  portraitUrl: string;
  slideDirection: -1 | 1;
  activeMaterial?: MaterialPreset;
  materialSlideDirection?: -1 | 1;
  activeShader?: ShaderPreset;
  shaderSlideDirection?: -1 | 1;
  hotspots: Array<[number, number]>;
  isPlaying: boolean;
  scrollProgress: number;
  themeMode: ThemeMode;
  ambientPulseEnabled: boolean;
}

interface SculpturalBasReliefProps extends BasReliefSceneProps {
  snapshotCanvasRef: React.RefObject<HTMLCanvasElement | null>;
}

function getShaderWipeStops(eased: number, dir: -1 | 1) {
  const uvFront = dir > 0 ? 1.16 - eased * 1.32 : -0.16 + eased * 1.32;
  const centerPct = ((uvFront - 0.5) * 1.04 + 0.5) * 100;
  const featherPct = 11.5;
  return {
    p0: centerPct - featherPct,
    p1: centerPct + featherPct,
  };
}

function formatShaderWipeMask(eased: number, dir: -1 | 1): string {
  const { p0, p1 } = getShaderWipeStops(eased, dir);
  return dir > 0
    ? `linear-gradient(94deg, #000 ${p0.toFixed(2)}%, transparent ${p1.toFixed(2)}%)`
    : `linear-gradient(86deg, transparent ${p0.toFixed(2)}%, #000 ${p1.toFixed(2)}%)`;
}

function createPlaceholderTexture() {
  const data = new Uint8Array([128, 128, 255, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

function createShadowPlaceholderTexture() {
  const data = new Uint16Array([THREE.DataUtils.toHalfFloat(0)]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RedFormat, THREE.HalfFloatType);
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
  activeShader = defaultShader,
  shaderSlideDirection = 1,
  hotspots,
  isPlaying,
  scrollProgress,
  themeMode,
  ambientPulseEnabled,
  snapshotCanvasRef,
}: SculpturalBasReliefProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const shaderMatRef = useRef<THREE.ShaderMaterial>(null);
  const { viewport, scene, gl, camera } = useThree();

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

  const activeShaderIdRef = useRef<string>(activeShader.id);
  const shaderTransitionProgressRef = useRef<number>(1.0);
  const shaderWipeDirRef = useRef<-1 | 1>(shaderSlideDirection);
  const skipShaderCompileDeltaRef = useRef<boolean>(false);

  // Smooth directional snapshot wipe + sculptural wave crest on shader preset switch (plus instant Vite HMR GLSL reload)
  useEffect(() => {
    const mat = shaderMatRef.current;
    if (!mat) return;

    const isPresetSwitch = activeShaderIdRef.current !== activeShader.id;
    const isCodeChanged =
      mat.vertexShader !== activeShader.vertexShader ||
      mat.fragmentShader !== activeShader.fragmentShader;

    if (!isPresetSwitch && !isCodeChanged) return;

    if (!isPresetSwitch) {
      // Vite HMR edit on the currently active shader: hot-swap immediately in place
      mat.vertexShader = activeShader.vertexShader;
      mat.fragmentShader = activeShader.fragmentShader;
      mat.needsUpdate = true;
      return;
    }

    const snapCanvas = snapshotCanvasRef.current;
    const srcCanvas = gl.domElement;
    const w = srcCanvas.width;
    const h = srcCanvas.height;

    if (snapCanvas && w > 0 && h > 0) {
      // Render 1 guaranteed-fresh frame of the outgoing shader before swapping programs
      gl.render(scene, camera);

      const prevProgress = shaderTransitionProgressRef.current;
      const prevDir = shaderWipeDirRef.current;
      const resized = snapCanvas.width !== w || snapCanvas.height !== h;
      if (resized) {
        snapCanvas.width = w;
        snapCanvas.height = h;
      }

      const ctx = snapCanvas.getContext('2d');
      if (ctx) {
        if (!resized && prevProgress < 1.0) {
          // Rapid consecutive clicks: flatten the mid-wipe visual composite seamlessly with zero jump
          const prevEased = 1.0 - Math.pow(1.0 - prevProgress, 3.0);
          const { p0, p1 } = getShaderWipeStops(prevEased, prevDir);
          const grad = ctx.createLinearGradient(
            (p0 / 100) * w,
            prevDir > 0 ? h * 0.52 : h * 0.48,
            (p1 / 100) * w,
            prevDir > 0 ? h * 0.48 : h * 0.52
          );
          if (prevDir > 0) {
            grad.addColorStop(0, 'rgba(0,0,0,1)');
            grad.addColorStop(1, 'rgba(0,0,0,0)');
          } else {
            grad.addColorStop(0, 'rgba(0,0,0,0)');
            grad.addColorStop(1, 'rgba(0,0,0,1)');
          }
          ctx.globalCompositeOperation = 'destination-in';
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
          ctx.globalCompositeOperation = 'destination-over';
          ctx.drawImage(srcCanvas, 0, 0, w, h);
          ctx.globalCompositeOperation = 'source-over';
        } else {
          ctx.globalCompositeOperation = 'copy';
          ctx.drawImage(srcCanvas, 0, 0, w, h);
          ctx.globalCompositeOperation = 'source-over';
        }

        const initialMask = formatShaderWipeMask(0.0, shaderSlideDirection);
        snapCanvas.style.maskImage = initialMask;
        snapCanvas.style.webkitMaskImage = initialMask;
        snapCanvas.style.visibility = 'visible';
        snapCanvas.style.opacity = '1';
      }
    }

    activeShaderIdRef.current = activeShader.id;
    shaderWipeDirRef.current = shaderSlideDirection;
    shaderTransitionProgressRef.current = 0.0;
    skipShaderCompileDeltaRef.current = true;

    mat.uniforms.uShaderSlideDir.value = shaderSlideDirection;
    mat.uniforms.uShaderMix.value = 0.0;
    mat.vertexShader = activeShader.vertexShader;
    mat.fragmentShader = activeShader.fragmentShader;
    mat.needsUpdate = true;

    // Pre-compile & warm-render the incoming shader hidden behind the 100% opaque snapshot
    gl.render(scene, camera);
  }, [activeShader, shaderSlideDirection, gl, scene, camera, snapshotCanvasRef]);

  const placeholder = useMemo(() => createPlaceholderTexture(), []);
  const shadowPlaceholder = useMemo(() => createShadowPlaceholderTexture(), []);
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
      uShadowHeightMap: { value: shadowPlaceholder },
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
      uTheme: { value: defaultMaterial.themeMode === 'alabaster' ? 1.0 : 0.0 },
      uIsPlaying: { value: 0.0 },
      uSonicPhase: { value: 0.0 },
      uPlaneAspect: { value: 1.5 },
      uImageAspect: { value: 1.5 },
      uPrevImageAspect: { value: 1.5 },
      uWorldToPortraitUv: { value: new THREE.Vector2(0.18, 0.31) },
      uArtistMix: { value: 1.0 },
      uSlideDir: { value: 1.0 },
      uShaderMix: { value: 1.0 },
      uShaderSlideDir: { value: 1.0 },
    }),
    [placeholder, shadowPlaceholder, trailTexture, initialMatTexture]
  );

  // Clean up WebGL data textures on component unmount
  useEffect(() => {
    return () => {
      trailTexture.dispose();
      placeholder.dispose();
      shadowPlaceholder.dispose();
    };
  }, [trailTexture, placeholder, shadowPlaceholder]);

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
          u.uShadowHeightMap.value = maps.shadowHeightMap;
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
          u.uShadowHeightMap.value = maps.shadowHeightMap;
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

    // Advance Directional Shader Snapshot Wipe + Sculptural Wave Crest (duration ~ 0.72s)
    if (shaderTransitionProgressRef.current < 1.0) {
      if (skipShaderCompileDeltaRef.current) {
        skipShaderCompileDeltaRef.current = false;
      } else {
        shaderTransitionProgressRef.current = Math.min(
          1.0,
          shaderTransitionProgressRef.current + dt * 1.38
        );
      }
      const rawShaderT = shaderTransitionProgressRef.current;
      const easedShader = 1.0 - Math.pow(1.0 - rawShaderT, 3.0);
      const snapCanvas = snapshotCanvasRef.current;
      if (snapCanvas) {
        if (rawShaderT >= 1.0) {
          snapCanvas.style.opacity = '0';
          snapCanvas.style.visibility = 'hidden';
        } else {
          const wipeMask = formatShaderWipeMask(easedShader, shaderWipeDirRef.current);
          snapCanvas.style.maskImage = wipeMask;
          snapCanvas.style.webkitMaskImage = wipeMask;
        }
      }
    }
    const rawShaderT = shaderTransitionProgressRef.current;
    const easedShaderMix = 1.0 - Math.pow(1.0 - rawShaderT, 3.0);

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
      // Smoothly integrate musical phase so sonic grooves accelerate on Play and coast to a stop on Pause without rewinding
      u.uSonicPhase.value = (u.uSonicPhase.value + dt * u.uIsPlaying.value * 0.85) % 1000.0;
      u.uPlaneAspect.value = planeAspect;
      u.uArtistMix.value = easedArtistMix;
      u.uMaterialMix.value = easedMaterialMix;
      u.uShaderMix.value = easedShaderMix;

      // Exact isotropic conversion from world-space XY displacement to Cover-mapped Portrait UV
      const currImgAspect = Math.max(0.1, u.uImageAspect.value);
      const currScaleX = Math.min(planeAspect / currImgAspect, 1.0);
      const currScaleY = Math.min(currImgAspect / planeAspect, 1.0);
      u.uWorldToPortraitUv.value.set(currScaleX / planeWidth, currScaleY / planeHeight);

      const worldX = smoothedMouse.current.x * viewport.width * 0.52;
      const worldY = smoothedMouse.current.y * viewport.height * 0.52;
      u.uLightPos.value.set(worldX, worldY, 1.15);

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
      // Subtle 3D Y-axis rotational bank when horizontally switching artists or shaders
      const artistBankY = Math.sin(rawT * Math.PI) * slideDirection * -0.045;
      const shaderBankY = Math.sin(rawShaderT * Math.PI) * shaderWipeDirRef.current * -0.022;
      const targetRotX = -smoothedMouse.current.y * 0.018;
      const targetRotY = smoothedMouse.current.x * 0.022 + artistBankY + shaderBankY;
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
        vertexShader={activeShader.vertexShader}
        fragmentShader={activeShader.fragmentShader}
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
  activeShader = defaultShader,
  shaderSlideDirection = 1,
  hotspots,
  isPlaying,
  scrollProgress,
  themeMode,
  ambientPulseEnabled,
}) => {
  const snapshotCanvasRef = useRef<HTMLCanvasElement | null>(null);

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
          activeShader={activeShader}
          shaderSlideDirection={shaderSlideDirection}
          hotspots={hotspots}
          isPlaying={isPlaying}
          scrollProgress={scrollProgress}
          themeMode={themeMode}
          ambientPulseEnabled={ambientPulseEnabled}
          snapshotCanvasRef={snapshotCanvasRef}
        />
      </Canvas>
      <canvas
        ref={snapshotCanvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none will-change-[mask-image,opacity]"
        style={{ opacity: 0, visibility: 'hidden' }}
      />
    </div>
  );
};
