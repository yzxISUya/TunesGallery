import React, { useEffect, useRef, useState, useCallback } from 'react';
import Lenis from 'lenis';
import { artists, ArtistProfile, Track } from './data/tracks';
import { BasReliefCanvas, ThemeMode } from './components/BasReliefCanvas';
import { Navbar, CrestIcon } from './components/Navbar';
import { TrackList } from './components/TrackList';
import { PlayerBar } from './components/PlayerBar';

export function App() {
  const [activeArtist, setActiveArtist] = useState<ArtistProfile>(artists[0]);
  const [currentTrack, setCurrentTrack] = useState<Track>(artists[0].tracks[0]);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [themeMode, setThemeMode] = useState<ThemeMode>('obsidian');
  const [ambientPulseEnabled, setAmbientPulseEnabled] = useState<boolean>(true);
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const cursorLabelRef = useRef<HTMLDivElement | null>(null);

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
    };
  }, []);

  // Floating "Click to enable sound" cursor follower (exact Immersive Garden behavior)
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (cursorLabelRef.current) {
        cursorLabelRef.current.style.transform = `translate3d(${e.clientX + 14}px, ${e.clientY + 12}px, 0)`;
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  // Sync audio playback when track changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.src = currentTrack.audioSrc;
    audio.load();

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

  const handleSelectArtist = useCallback(
    (artistId: string) => {
      const targetArtist = artists.find((a) => a.id === artistId);
      if (!targetArtist || targetArtist.id === activeArtist.id) return;

      setActiveArtist(targetArtist);
      setCurrentTrack(targetArtist.tracks[0]);
      setCurrentTime(0);

      // Smoothly scroll back to top so the user immediately sees the new artist's 3D portrait relief
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { duration: 1.1 });
      }
    },
    [activeArtist.id]
  );

  const handleCycleArtist = useCallback(
    (direction: -1 | 1) => {
      const currentIndex = artists.findIndex((a) => a.id === activeArtist.id);
      const nextIndex = (currentIndex + direction + artists.length) % artists.length;
      const nextArtist = artists[nextIndex];
      handleSelectArtist(nextArtist.id);
    },
    [activeArtist.id, handleSelectArtist]
  );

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
      setCurrentTrack(track);
      setIsPlaying(true);
      const el = document.getElementById(track.id);
      if (el && lenisRef.current) {
        lenisRef.current.scrollTo(el, { offset: -80 });
      }
    },
    []
  );

  const handlePrev = useCallback(() => {
    const artistTracks = activeArtist.tracks;
    const idx = artistTracks.findIndex((t) => t.id === currentTrack.id);
    const prevIdx = idx >= 0 ? (idx - 1 + artistTracks.length) % artistTracks.length : 0;
    setCurrentTrack(artistTracks[prevIdx]);
    setIsPlaying(true);
  }, [activeArtist.tracks, currentTrack.id]);

  const handleNext = useCallback(() => {
    const artistTracks = activeArtist.tracks;
    const idx = artistTracks.findIndex((t) => t.id === currentTrack.id);
    const nextIdx = idx >= 0 ? (idx + 1) % artistTracks.length : 0;
    setCurrentTrack(artistTracks[nextIdx]);
    setIsPlaying(true);
  }, [activeArtist.tracks, currentTrack.id]);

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

  const scrollToCollection = useCallback(() => {
    const el = document.getElementById('collection-section');
    if (el && lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: 0 });
    }
  }, []);

  const isLight = themeMode === 'alabaster';
  const primaryText = isLight ? 'text-[#141414]' : 'text-[#f2efe9]';
  const mutedText = isLight ? 'text-[#141414]/50' : 'text-[#eae6df]/50';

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

      {/* Fullscreen 3D Bas-Relief Interactive Canvas (switches dynamically between Eason & Kay Tse) */}
      <BasReliefCanvas
        portraitUrl={activeArtist.portraitUrl}
        hotspots={activeArtist.hotspots}
        isPlaying={isPlaying}
        activeMotif={currentTrack.reliefMotif}
        scrollProgress={scrollProgress}
        themeMode={themeMode}
        ambientPulseEnabled={ambientPulseEnabled}
      />

      {/* Signature Immersive Garden Floating Cursor Prompt ("Click to enable sound") */}
      <div
        ref={cursorLabelRef}
        className="fixed top-0 left-0 z-30 pointer-events-none hidden md:flex flex-col gap-1 transition-opacity duration-500"
        style={{
          opacity: scrollProgress < 0.12 ? 1 : 0,
        }}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            isLight ? 'bg-[#141414]' : 'bg-[#f2efe9]'
          }`}
        />
        <span className={`text-[11px] tracking-[0.02em] ${mutedText}`}>
          {isPlaying ? `Playing · ${currentTrack.title}` : 'Click to enable sound'}
        </span>
      </div>

      {/* Top Horizontal Artist Switcher & Minimalist Studio Controls */}
      <Navbar
        artists={artists}
        activeArtist={activeArtist}
        tracks={activeArtist.tracks}
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        themeMode={themeMode}
        ambientPulseEnabled={ambientPulseEnabled}
        isMenuOpen={isMenuOpen}
        onSelectArtist={handleSelectArtist}
        onCycleArtist={handleCycleArtist}
        onToggleTheme={() =>
          setThemeMode((prev) => (prev === 'obsidian' ? 'alabaster' : 'obsidian'))
        }
        onToggleAmbientPulse={() => setAmbientPulseEnabled((prev) => !prev)}
        onToggleMenu={() => setIsMenuOpen((prev) => !prev)}
        onSelectTrackFromMenu={handleSelectTrackFromMenu}
      />

      {/* Main Scrollytelling Content */}
      <main className="relative z-10">
        {/* 1. INTRO BASELINE SCREEN (100% Faithful to immersive-g.com Hero Baseline) */}
        <section
          onClick={handleTogglePlay}
          className="h-screen w-full px-8 md:px-16 lg:px-24 flex items-center cursor-pointer select-none"
        >
          <div className="w-full max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-12 items-baseline gap-y-6">
            {/* Col 1-4: Crest + Spaced Serif Brand Name */}
            <div className="md:col-start-1 md:col-span-4 flex items-center gap-5">
              <CrestIcon className="w-4 h-5 shrink-0" />
              <span className="font-serif-display text-xs md:text-[13px] tracking-[0.28em] uppercase">
                {activeArtist.shortBrand}
              </span>
            </div>

            {/* Col 5-9: Center Classical Serif Baseline */}
            <div className="md:col-start-5 md:col-span-5">
              <p className="font-serif-display text-2xl sm:text-3xl md:text-[2.1rem] font-normal tracking-[-0.01em] leading-snug">
                {activeArtist.baselineSubtitle}
              </p>
            </div>

            {/* Col 10-12: Scroll down prompt */}
            <div className="md:col-start-10 md:col-span-3 md:text-right">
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
            <div className="md:col-start-2 md:col-span-6">
              <h1 className="font-serif-display text-4xl sm:text-5xl md:text-[3.5rem] font-normal leading-[1.15] tracking-[-0.015em]">
                {activeArtist.heroStatement}
              </h1>
            </div>
          </div>
        </section>

        {/* 3. ASYMMETRIC CURATED TRACK GALLERY */}
        <TrackList
          artist={activeArtist}
          tracks={activeArtist.tracks}
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          themeMode={themeMode}
          onSelectTrack={handleSelectTrack}
        />

        {/* 4. MINIMALIST ARCHITECTURAL FOOTER */}
        <footer className="w-full px-8 md:px-16 lg:px-24 pb-36 pt-20">
          <div className="max-w-[1380px] mx-auto border-t border-current/10 pt-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-4">
              <CrestIcon className="w-3.5 h-4 opacity-70" />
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
      <PlayerBar
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        isMuted={isMuted}
        themeMode={themeMode}
        onTogglePlay={handleTogglePlay}
        onPrev={handlePrev}
        onNext={handleNext}
        onSeek={handleSeek}
        onVolumeChange={handleVolumeChange}
        onToggleMute={() => setIsMuted((prev) => !prev)}
        onOpenIndex={() => setIsMenuOpen(true)}
      />
    </div>
  );
}

export default App;
