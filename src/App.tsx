import React, { useEffect, useRef, useState, useCallback } from 'react';
import Lenis from 'lenis';
import { artists, ArtistProfile, Track } from './data/tracks';
import { BasReliefCanvas, ThemeMode } from './components/BasReliefCanvas';
import { Navbar, CrestIcon } from './components/Navbar';
import { TrackList } from './components/TrackList';
import { PlayerBar } from './components/PlayerBar';
import { CurvedScrollbar } from './components/CurvedScrollbar';
import { SplashScreen } from './components/SplashScreen';
import { materials, MaterialPreset, defaultMaterial } from './data/materials';
import { shaderPresets, defaultShader } from './shaders';

export function App() {
  const [activeArtist, setActiveArtist] = useState<ArtistProfile>(artists[0]);
  const [slideDirection, setSlideDirection] = useState<-1 | 1>(1);
  const [activeMaterial, setActiveMaterial] = useState<MaterialPreset>(defaultMaterial);
  const [materialSlideDir, setMaterialSlideDir] = useState<-1 | 1>(1);
  const [activeShaderId, setActiveShaderId] = useState<string>(defaultShader.id);
  const [shaderSlideDir, setShaderSlideDir] = useState<-1 | 1>(1);
  const activeShader = shaderPresets.find((s) => s.id === activeShaderId) ?? defaultShader;
  const [isEntering, setIsEntering] = useState<boolean>(false);
  const [currentTrack, setCurrentTrack] = useState<Track>(artists[0].tracks[0]);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.3);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [themeMode, setThemeMode] = useState<ThemeMode>('alabaster');
  const [ambientPulseEnabled, setAmbientPulseEnabled] = useState<boolean>(true);
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [isSplashComplete, setIsSplashComplete] = useState<boolean>(false);
  const [isSplashRevealing, setIsSplashRevealing] = useState<boolean>(false);
  const [isHeroIconVisible, setIsHeroIconVisible] = useState<boolean>(false);

  // Freeze scrolling while splash animation is running
  useEffect(() => {
    if (!isSplashComplete) {
      lenisRef.current?.stop();
      document.body.style.overflow = 'hidden';
      window.scrollTo(0, 0);
    } else {
      lenisRef.current?.start();
      document.body.style.overflow = '';
    }
  }, [isSplashComplete]);

  // Dynamic document title reflecting the active artist
  useEffect(() => {
    document.title = `${activeArtist.englishName} — NOCTURNE ARCHIVE`;
  }, [activeArtist]);

  // Sync HTML/Body class and background color for light/dark theme parity
  useEffect(() => {
    if (themeMode === 'alabaster') {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
      document.documentElement.style.backgroundColor = '#eae8e3';
      document.documentElement.style.color = '#141414';
      document.body.style.backgroundColor = '#eae8e3';
      document.body.style.color = '#141414';
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
      document.documentElement.style.backgroundColor = '#0b0b0c';
      document.documentElement.style.color = '#eae6df';
      document.body.style.backgroundColor = '#0b0b0c';
      document.body.style.color = '#eae6df';
    }
  }, [themeMode]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const cursorLabelRef = useRef<HTMLDivElement | null>(null);
  const rafIdsRef = useRef<number[]>([]);

  // Initialize Lenis smooth scrolling
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.35,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ({ progress }: { progress: number }) => {
      setScrollProgress(progress);
    });

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      rafIdsRef.current.forEach((id) => cancelAnimationFrame(id));
      rafIdsRef.current = [];
    };
  }, []);

  // Floating "Click to enable sound" cursor follower with smooth spring/inertia damping
  useEffect(() => {
    let animId: number | null = null;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let vx = 0;
    let vy = 0;
    let lastTime = performance.now();
    let isInitialized = false;

    // 弹簧阻尼动力学参数（轻微弹性拖尾，高阻尼丝滑过渡）
    const stiffness = 160;
    const damping = 22;

    const updateFollower = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (isInitialized) {
        const fx = (targetX - currentX) * stiffness;
        const fy = (targetY - currentY) * stiffness;

        vx += (fx - damping * vx) * dt;
        vy += (fy - damping * vy) * dt;

        currentX += vx * dt;
        currentY += vy * dt;

        if (cursorLabelRef.current) {
          cursorLabelRef.current.style.transform = `translate3d(${currentX + 14}px, ${currentY + 12}px, 0)`;
        }
      }

      animId = requestAnimationFrame(updateFollower);
    };

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!isInitialized) {
        currentX = e.clientX;
        currentY = e.clientY;
        isInitialized = true;
        if (cursorLabelRef.current) {
          cursorLabelRef.current.style.transform = `translate3d(${currentX + 14}px, ${currentY + 12}px, 0)`;
        }
      }
    };

    animId = requestAnimationFrame(updateFollower);
    window.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onMove);
      if (animId !== null) cancelAnimationFrame(animId);
    };
  }, []);

  // Sync audio playback when track changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.src = currentTrack.audioSrc;
    audio.load();
    setCurrentTime(0);

    if (isPlaying) {
      audio.play().catch(() => {
        setIsPlaying(false);
      });
    }
  }, [currentTrack]);

  // Sync volume & mute
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  // Single-Pass Choreographed Horizontal Artist Transition (zero double-trigger)
  const triggerArtistTransition = useCallback(
    (targetArtist: ArtistProfile, dir: -1 | 1) => {
      rafIdsRef.current.forEach((id) => cancelAnimationFrame(id));
      rafIdsRef.current = [];

      // Update direction, artist, and initial slide-in offset atomically in the same render!
      setSlideDirection(dir);
      setActiveArtist(targetArtist);
      setIsEntering(true);

      if (lenisRef.current && window.scrollY > 40) {
        lenisRef.current.scrollTo(0, { duration: 1.0 });
      }

      // Double-rAF ensures the browser commits the starting offset before gliding to 0
      const r1 = requestAnimationFrame(() => {
        const r2 = requestAnimationFrame(() => {
          setIsEntering(false);
        });
        rafIdsRef.current.push(r2);
      });
      rafIdsRef.current.push(r1);
    },
    []
  );

  const handleSelectArtist = useCallback(
    (artistId: string) => {
      const targetIdx = artists.findIndex((a) => a.id === artistId);
      const currentIdx = artists.findIndex((a) => a.id === activeArtist.id);
      if (targetIdx < 0 || targetIdx === currentIdx) return;

      const dir: -1 | 1 = targetIdx > currentIdx ? 1 : -1;
      triggerArtistTransition(artists[targetIdx], dir);
    },
    [activeArtist.id, triggerArtistTransition]
  );

  const handleCycleArtist = useCallback(
    (direction: -1 | 1) => {
      const currentIndex = artists.findIndex((a) => a.id === activeArtist.id);
      const nextIndex = (currentIndex + direction + artists.length) % artists.length;
      triggerArtistTransition(artists[nextIndex], direction);
    },
    [activeArtist.id, triggerArtistTransition]
  );

  const handleSelectMaterial = useCallback(
    (materialId: string) => {
      const targetIdx = materials.findIndex((m) => m.id === materialId);
      const currentIdx = materials.findIndex((m) => m.id === activeMaterial.id);
      if (targetIdx < 0 || targetIdx === currentIdx) return;

      const dir: -1 | 1 = targetIdx > currentIdx ? 1 : -1;
      setMaterialSlideDir(dir);
      const nextMat = materials[targetIdx];
      setActiveMaterial(nextMat);
      setThemeMode(nextMat.themeMode);
    },
    [activeMaterial.id]
  );

  const handleCycleMaterial = useCallback(
    (direction: -1 | 1) => {
      const currentIdx = materials.findIndex((m) => m.id === activeMaterial.id);
      const nextIdx = (currentIdx + direction + materials.length) % materials.length;
      setMaterialSlideDir(direction);
      const nextMat = materials[nextIdx];
      setActiveMaterial(nextMat);
      setThemeMode(nextMat.themeMode);
    },
    [activeMaterial.id]
  );

  const handleSelectShader = useCallback(
    (shaderId: string) => {
      const targetIdx = shaderPresets.findIndex((s) => s.id === shaderId);
      const currentIdx = Math.max(0, shaderPresets.findIndex((s) => s.id === activeShaderId));
      if (targetIdx < 0 || targetIdx === currentIdx) return;

      setShaderSlideDir(targetIdx > currentIdx ? 1 : -1);
      setActiveShaderId(shaderId);
    },
    [activeShaderId]
  );

  const handleCycleShader = useCallback(
    (direction: -1 | 1) => {
      const currentIdx = Math.max(0, shaderPresets.findIndex((s) => s.id === activeShaderId));
      const nextIdx = (currentIdx + direction + shaderPresets.length) % shaderPresets.length;
      setShaderSlideDir(direction);
      setActiveShaderId(shaderPresets[nextIdx].id);
    },
    [activeShaderId]
  );

  // Keyboard Left/Right arrow support for horizontal artist switching
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft') {
        handleCycleArtist(-1);
      } else if (e.key === 'ArrowRight') {
        handleCycleArtist(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCycleArtist]);

  const handleTogglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => {
          console.error('Audio playback failed:', err);
          setIsPlaying(false);
        });
    }
  }, [isPlaying]);

  const handleSelectTrack = useCallback(
    (track: Track) => {
      if (track.id === currentTrack.id) {
        handleTogglePlay();
      } else {
        setCurrentTrack(track);
        setIsPlaying(true);
      }
    },
    [currentTrack.id, handleTogglePlay]
  );

  const handleSelectTrackFromMenu = useCallback(
    (track: Track) => {
      setIsMenuOpen(false);
      if (track.id === currentTrack.id) {
        if (!isPlaying) {
          const audio = audioRef.current;
          if (audio) {
            audio
              .play()
              .then(() => setIsPlaying(true))
              .catch((err) => {
                console.error('Audio playback failed:', err);
                setIsPlaying(false);
              });
          }
        }
      } else {
        setCurrentTrack(track);
        setIsPlaying(true);
      }
      const el = document.getElementById(track.id);
      if (el && lenisRef.current) {
        lenisRef.current.scrollTo(el, { offset: -80 });
      }
    },
    [currentTrack.id, isPlaying]
  );

  const getPlayingArtistTracks = useCallback(() => {
    return artists.find((a) => a.id === currentTrack.artistId)?.tracks ?? activeArtist.tracks;
  }, [currentTrack.artistId, activeArtist.tracks]);

  const handlePrev = useCallback(() => {
    const artistTracks = getPlayingArtistTracks();
    const idx = artistTracks.findIndex((t) => t.id === currentTrack.id);
    const prevIdx = idx >= 0 ? (idx - 1 + artistTracks.length) % artistTracks.length : 0;
    setCurrentTrack(artistTracks[prevIdx]);
    setIsPlaying(true);
  }, [getPlayingArtistTracks, currentTrack.id]);

  const handleNext = useCallback(() => {
    const artistTracks = getPlayingArtistTracks();
    const idx = artistTracks.findIndex((t) => t.id === currentTrack.id);
    const nextIdx = idx >= 0 ? (idx + 1) % artistTracks.length : 0;
    setCurrentTrack(artistTracks[nextIdx]);
    setIsPlaying(true);
  }, [getPlayingArtistTracks, currentTrack.id]);

  const handleSeek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = time;
    setCurrentTime(time);
  }, []);

  const handleVolumeChange = useCallback((val: number) => {
    setVolume(val);
    if (val > 0) setIsMuted(false);
  }, []);

  const handleScrollToProgress = useCallback((targetProgress: number, immediate = false) => {
    if (!lenisRef.current) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const targetY = targetProgress * maxScroll;
    if (immediate) {
      lenisRef.current.scrollTo(targetY, { immediate: true });
    } else {
      lenisRef.current.scrollTo(targetY, { duration: 0.8 });
    }
  }, []);

  const scrollToCollection = useCallback(() => {
    const el = document.getElementById('collection-section');
    if (el && lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: 0 });
    }
  }, []);

  const isLight = themeMode === 'alabaster';
  const primaryText = isLight ? 'text-[#141414]' : 'text-[#f2efe9]';
  const mutedText = isLight ? 'text-[#141414]/50' : 'text-[#eae6df]/50';

  // Compute single-pass GPU-accelerated horizontal slide transform for staggered DOM elements
  const getSlideStyle = (staggerMs = 0, distancePx = 42): React.CSSProperties => {
    if (isEntering) {
      return {
        opacity: 0,
        transform: `translate3d(${slideDirection * distancePx}px, 0, 0)`,
        filter: 'blur(4px)',
        transition: 'none',
      };
    }
    return {
      opacity: 1,
      transform: 'translate3d(0, 0, 0)',
      filter: 'blur(0px)',
      transition: `opacity 680ms cubic-bezier(0.16, 1, 0.3, 1) ${staggerMs}ms, transform 720ms cubic-bezier(0.16, 1, 0.3, 1) ${staggerMs}ms, filter 520ms ease ${staggerMs}ms`,
    };
  };

  return (
    <div className={`relative min-h-screen transition-colors duration-700 ${primaryText}`}>
      {/* Native HTML5 Audio Engine */}
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={handleNext}
      />

      {/* Fullscreen 3D Bas-Relief Interactive Canvas (GPU Horizontal Slide & Sculptural Wave Morph) */}
      <BasReliefCanvas
        portraitUrl={activeArtist.portraitUrl}
        slideDirection={slideDirection}
        activeMaterial={activeMaterial}
        materialSlideDirection={materialSlideDir}
        activeShader={activeShader}
        shaderSlideDirection={shaderSlideDir}
        hotspots={activeArtist.hotspots}
        isPlaying={isPlaying}
        scrollProgress={scrollProgress}
        themeMode={themeMode}
        ambientPulseEnabled={ambientPulseEnabled}
      />

      {/* Signature Immersive Garden Floating Cursor Prompt ("Click to enable sound") */}
      <div
        ref={cursorLabelRef}
        className="fixed top-0 left-0 z-30 pointer-events-none hidden md:flex flex-col gap-1 transition-opacity duration-500"
        style={{
          opacity: (isSplashComplete || isSplashRevealing) && scrollProgress < 0.12 ? 1 : 0,
        }}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            isLight ? 'bg-[#141414]' : 'bg-[#f2efe9]'
          }`}
        />
        <span className={`text-[10px] tracking-[0.02em] ${mutedText}`}>
          {isPlaying ? `Playing · ${currentTrack.title}` : 'CLICK TO PLAY :-)'}
        </span>
      </div>

      {/* Top Architectural Horizontal Artist Switcher & Minimalist Studio Controls */}
      <div className={`transition-opacity duration-700 ${isSplashComplete || isSplashRevealing ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
      <Navbar
        artists={artists}
        activeArtist={activeArtist}
        isTransitioning={isEntering}
        tracks={activeArtist.tracks}
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        themeMode={themeMode}
        ambientPulseEnabled={ambientPulseEnabled}
        shaders={shaderPresets}
        activeShader={activeShader}
        isMenuOpen={isMenuOpen}
        onSelectArtist={handleSelectArtist}
        onCycleArtist={handleCycleArtist}
        onSelectShader={handleSelectShader}
        onCycleShader={handleCycleShader}
        onToggleAmbientPulse={() => setAmbientPulseEnabled((prev) => !prev)}
        onToggleMenu={() => setIsMenuOpen((prev) => !prev)}
        onSelectTrackFromMenu={handleSelectTrackFromMenu}
      />
      </div>

      {/* Elegant Curved Gold S-Line Scrollbar */}
      <CurvedScrollbar
        scrollProgress={scrollProgress}
        onScrollTo={handleScrollToProgress}
        themeMode={themeMode}
      />

      {/* Main Scrollytelling Content */}
      <main className="relative z-10 overflow-x-hidden">
        {/* 1. INTRO BASELINE SCREEN (100% Faithful to immersive-g.com Hero Baseline) */}
        <section
          onClick={handleTogglePlay}
          className="h-screen w-full px-8 md:px-16 lg:px-24 flex items-center cursor-pointer select-none"
        >
          <div className="w-full max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-12 items-baseline gap-y-6">
            {/* Col 1-4: Crest + Spaced Serif Brand Name */}
            <div
              className="md:col-start-1 md:col-span-4 flex items-center gap-5 will-change-transform"
              style={getSlideStyle(0, 32)}
            >
              <CrestIcon id="hero-crest-icon" className={`h-7 sm:h-12 w-auto shrink-0 ${isHeroIconVisible || isSplashComplete ? 'opacity-100' : 'opacity-0'}`} />
              <span className="font-serif-display text-xs md:text-[13px] tracking-[0.28em] uppercase">
                {activeArtist.shortBrand}
              </span>
            </div>

            {/* Col 5-9: Center Classical Serif Baseline */}
            <div
              className="md:col-start-5 md:col-span-5 will-change-transform"
              style={getSlideStyle(55, 44)}
            >
              <p className="font-serif-display text-2xl sm:text-3xl md:text-[2.1rem] font-normal tracking-[-0.01em] leading-snug">
                {activeArtist.baselineSubtitle}
              </p>
            </div>

            {/* Col 10-12: Scroll down prompt */}
            <div
              className="md:col-start-10 md:col-span-3 md:text-right will-change-transform"
              style={getSlideStyle(105, 24)}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  scrollToCollection();
                }}
                className={`text-[12.5px] tracking-[0.02em] hover:opacity-100 transition-opacity cursor-pointer ${mutedText}`}
              >
                Scroll down
              </button>
            </div>
          </div>
        </section>

        {/* 2. SECOND SCREEN: LEFT-ALIGNED MONUMENTAL SERIF STATEMENT */}
        <section className="min-h-[75vh] w-full px-8 md:px-16 lg:px-24 flex items-center">
          <div className="w-full max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-12">
            <div
              className="md:col-start-2 md:col-span-6 will-change-transform"
              style={getSlideStyle(90, 48)}
            >
              <h1 className="font-serif-display text-4xl sm:text-5xl md:text-[3.5rem] font-normal leading-[1.15] tracking-[-0.015em]">
                {activeArtist.heroStatement}
              </h1>
            </div>
          </div>
        </section>

        {/* 3. ASYMMETRIC CURATED TRACK GALLERY */}
        <div className="will-change-transform" style={getSlideStyle(130, 40)}>
          <TrackList
            artist={activeArtist}
            tracks={activeArtist.tracks}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            themeMode={themeMode}
            onSelectTrack={handleSelectTrack}
          />
        </div>

        {/* 4. MINIMALIST ARCHITECTURAL FOOTER */}
        <footer className="w-full px-8 md:px-16 lg:px-24 pb-36 pt-20">
          <div className="max-w-[1380px] mx-auto border-t border-current/10 pt-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-4">
              <CrestIcon className="h-8 w-auto opacity-75 shrink-0" />
              <span className="font-serif-display tracking-[0.22em] uppercase">
                IMMERSIVE SONIC ARCHIVE · {activeArtist.englishName}
              </span>
            </div>
            <div className={mutedText}>
              Crafted with WebGL Bas-Relief Raymarched Shadows &amp; Lenis Smooth Scroll
            </div>
          </div>
        </footer>
      </main>

      {/* Persistent Minimalist Bottom Bar */}
      <div className={`transition-opacity duration-700 ${isSplashComplete || isSplashRevealing ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
      <PlayerBar
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        isMuted={isMuted}
        themeMode={themeMode}
        materials={materials}
        activeMaterial={activeMaterial}
        onCycleMaterial={handleCycleMaterial}
        onSelectMaterial={handleSelectMaterial}
        onTogglePlay={handleTogglePlay}
        onPrev={handlePrev}
        onNext={handleNext}
        onSeek={handleSeek}
        onVolumeChange={handleVolumeChange}
        onToggleMute={() => setIsMuted((prev) => !prev)}
      />
      </div>
      {/* Luxury Editorial Opening Animation & Texture Preloader */}
      {!isSplashComplete && (
        <SplashScreen
          onComplete={() => setIsSplashComplete(true)}
          onRevealStart={() => setIsSplashRevealing(true)}
          onLanding={() => setIsHeroIconVisible(true)}
        />
      )}
    </div>
  );
}

export default App;
