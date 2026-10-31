import React, { useRef, useState, useLayoutEffect, useEffect } from 'react';
import { ArtistProfile, Track } from '../data/tracks';
import { ThemeMode } from './BasReliefCanvas';

interface NavbarProps {
  artists: ArtistProfile[];
  activeArtist: ArtistProfile;
  isTransitioning: boolean;
  tracks: Track[];
  currentTrack: Track;
  isPlaying: boolean;
  themeMode: ThemeMode;
  ambientPulseEnabled: boolean;
  isMenuOpen: boolean;
  onSelectArtist: (artistId: string) => void;
  onCycleArtist: (direction: -1 | 1) => void;
  onToggleTheme: () => void;
  onToggleAmbientPulse: () => void;
  onToggleMenu: () => void;
  onSelectTrackFromMenu: (track: Track) => void;
}

export const CrestIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-5' }) => (
  <svg
    viewBox="0 0 22 26"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M2 2H17M2 2V15C2 20 6 23.5 11 24.5C16 23.5 20 20 20 15V11H11M2 2L11 24.5M11 6V24.5M6 12H16"
      stroke="currentColor"
      strokeWidth="1.35"
    />
  </svg>
);

export const Navbar: React.FC<NavbarProps> = ({
  artists,
  activeArtist,
  isTransitioning,
  tracks,
  currentTrack,
  isPlaying,
  themeMode,
  ambientPulseEnabled,
  isMenuOpen,
  onSelectArtist,
  onCycleArtist,
  onToggleTheme,
  onToggleAmbientPulse,
  onToggleMenu,
  onSelectTrackFromMenu,
}) => {
  const isLight = themeMode === 'alabaster';
  const textColor = isLight ? 'text-[#161616]' : 'text-[#eae6df]';
  const mutedColor = isLight ? 'text-[#161616]/45' : 'text-[#eae6df]/42';

  const railRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicatorStyle, setIndicatorStyle] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });

  const activeIdx = artists.findIndex((a) => a.id === activeArtist.id);

  // Measure active artist tab for GPU-accelerated translate3d sliding indicator
  const updateIndicator = () => {
    const activeEl = itemRefs.current[activeArtist.id];
    const railEl = railRef.current;
    if (activeEl && railEl) {
      setIndicatorStyle({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
      });
    }
  };

  useLayoutEffect(() => {
    updateIndicator();
  }, [activeArtist.id]);

  useEffect(() => {
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [activeArtist.id]);

  return (
    <>
      {/* Top Bar: Left/Center Architectural Exhibition Rail + Right Minimalist Studio Controls */}
      <header
        className={`fixed top-0 inset-x-0 z-50 px-6 md:px-12 py-6 flex items-center justify-between pointer-events-none transition-colors duration-500 ${textColor}`}
      >
        {/* Top Architectural Horizontal Artist Switcher (兼具性能与美感的展厅级横向滑轨) */}
        <div className="pointer-events-auto flex items-center gap-2.5 sm:gap-4">
          {/* Left Magnetic Circular Arrow */}
          <button
            onClick={() => onCycleArtist(-1)}
            className={`group relative w-7 h-7 rounded-full border flex items-center justify-center transition-all duration-500 cursor-pointer ${
              isLight
                ? 'border-[#161616]/15 hover:border-[#161616]/60 hover:bg-[#161616]/5'
                : 'border-[#eae6df]/15 hover:border-[#e5d3b3]/60 hover:bg-[#eae6df]/5'
            }`}
            title="上一位歌手 (←)"
            aria-label="Previous Artist"
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              className="w-3 h-3 transition-transform duration-500 ease-out group-hover:-translate-x-0.5"
            >
              <path
                d="M10 3.5L5.5 8L10 12.5"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {/* Horizontal Gallery Track with GPU translate3d Sliding Frame */}
          <div
            ref={railRef}
            className={`relative flex items-center px-1.5 py-1 rounded-full border backdrop-blur-md transition-colors duration-500 ${
              isLight
                ? 'bg-[#dcdad5]/45 border-[#161616]/10'
                : 'bg-[#0e0e10]/55 border-[#eae6df]/10 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)]'
            }`}
          >
            {/* GPU-Composited Sliding Capsule & Golden Architectural Underline */}
            <div
              className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
              style={{
                width: `${indicatorStyle.width}px`,
                transform: `translate3d(${indicatorStyle.left}px, 0, 0)`,
              }}
            >
              {/* Soft inner pill highlight */}
              <div
                className={`w-full h-full rounded-full transition-colors duration-500 ${
                  isLight
                    ? 'bg-[#161616]/[0.07] border border-[#161616]/15'
                    : 'bg-[#eae6df]/[0.07] border border-[#e5d3b3]/25 shadow-[inset_0_1px_8px_rgba(229,211,179,0.08)]'
                }`}
              />
              {/* Luminous golden baseline bar */}
              <span
                className={`absolute -bottom-[1px] left-4 right-4 h-[1.5px] rounded-full transition-all duration-700 ${
                  isLight
                    ? 'bg-[#161616]/80'
                    : 'bg-gradient-to-r from-transparent via-[#e5d3b3] to-transparent shadow-[0_0_10px_#e5d3b3]'
                } ${isTransitioning ? 'scale-x-110 opacity-100' : 'scale-x-100 opacity-90'}`}
              />
            </div>

            {artists.map((artist, idx) => {
              const isSelected = artist.id === activeArtist.id;
              return (
                <React.Fragment key={artist.id}>
                  <button
                    ref={(el) => {
                      itemRefs.current[artist.id] = el;
                    }}
                    onClick={() => onSelectArtist(artist.id)}
                    className={`group relative z-10 flex items-baseline gap-2 px-3.5 sm:px-4 py-1.5 rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer select-none ${
                      isSelected ? 'opacity-100' : `${mutedColor} hover:opacity-80`
                    }`}
                  >
                    {/* Roman Hall Number */}
                    <span
                      className={`font-serif-display italic text-[11px] tracking-widest transition-all duration-500 ${
                        isSelected
                          ? isLight
                            ? 'text-[#161616] opacity-90'
                            : 'text-[#e5d3b3] opacity-95'
                          : 'opacity-50'
                      }`}
                    >
                      {artist.roman}.
                    </span>

                    {/* Artist Chinese Name */}
                    <span
                      className={`font-serif-display text-sm sm:text-[15px] tracking-[0.08em] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isSelected ? 'translate-x-0 font-normal' : 'group-hover:translate-x-0.5'
                      }`}
                    >
                      {artist.name}
                    </span>

                    {/* Artist English Name */}
                    <span className="hidden md:inline-block text-[10px] tracking-[0.2em] uppercase opacity-65">
                      {artist.englishName}
                    </span>

                    {/* Constant-width Track Count Badge (prevents layout width shift mid-slide) */}
                    <span
                      className={`hidden lg:inline-flex items-center transition-opacity duration-500 ml-1 ${
                        isSelected ? 'opacity-55' : 'opacity-25'
                      }`}
                    >
                      <span className="text-[9px] tracking-[0.16em] uppercase whitespace-nowrap border-l border-current/25 pl-2">
                        {String(artist.tracks.length).padStart(2, '0')} 首
                      </span>
                    </span>
                  </button>

                  {/* Animated Horizontal Light Bridge between Artists */}
                  {idx < artists.length - 1 && (
                    <div className="relative w-6 sm:w-10 h-[1px] mx-0.5 overflow-hidden bg-current/15 self-center shrink-0">
                      <span
                        className={`absolute top-0 bottom-0 w-1/2 rounded-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
                          isLight ? 'bg-[#161616]/70' : 'bg-[#e5d3b3] shadow-[0_0_6px_#e5d3b3]'
                        }`}
                        style={{
                          transform: `translate3d(${activeIdx > idx ? '100%' : '0%'}, 0, 0)`,
                        }}
                      />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Right Magnetic Circular Arrow */}
          <button
            onClick={() => onCycleArtist(1)}
            className={`group relative w-7 h-7 rounded-full border flex items-center justify-center transition-all duration-500 cursor-pointer ${
              isLight
                ? 'border-[#161616]/15 hover:border-[#161616]/60 hover:bg-[#161616]/5'
                : 'border-[#eae6df]/15 hover:border-[#e5d3b3]/60 hover:bg-[#eae6df]/5'
            }`}
            title="下一位歌手 (→)"
            aria-label="Next Artist"
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              className="w-3 h-3 transition-transform duration-500 ease-out group-hover:translate-x-0.5"
            >
              <path
                d="M6 3.5L10.5 8L6 12.5"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* Top Right Minimalist Controls */}
        <div className="pointer-events-auto flex items-center gap-5 md:gap-7">
          {/* Optional Toggle: Low-frequency autonomous random relief pulse */}
          <button
            onClick={onToggleAmbientPulse}
            className={`flex items-center gap-2 text-[12px] tracking-[0.04em] hover:opacity-100 transition-opacity cursor-pointer ${
              ambientPulseEnabled ? 'opacity-90' : mutedColor
            }`}
            title="切换低频率随机浮雕隆起 (Ambient Autonomous Relief Pulse)"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full transition-all duration-500 ${
                ambientPulseEnabled
                  ? isLight
                    ? 'bg-[#161616] scale-110'
                    : 'bg-[#e5d3b3] shadow-[0_0_6px_#e5d3b3] scale-110'
                  : 'bg-current opacity-30'
              }`}
            />
            <span className="hidden sm:inline">Pulse {ambientPulseEnabled ? 'On' : 'Off'}</span>
          </button>

          {/* Material Theme Toggle */}
          <button
            onClick={onToggleTheme}
            className={`hidden sm:inline-block text-[12px] tracking-[0.04em] hover:opacity-100 transition-opacity cursor-pointer ${mutedColor}`}
            title="switch theme"
          >
            {themeMode === 'obsidian' ? 'Alabaster Plaster' : 'Obsidian Marble'}
          </button>

          {/* Studio Index Trigger */}
          <button
            onClick={onToggleMenu}
            className="flex items-center gap-3 text-[13px] tracking-[0.02em] cursor-pointer group"
          >
            <span className="group-hover:opacity-70 transition-opacity">
              {isMenuOpen ? 'Close' : 'Index'}
            </span>
            <CrestIcon className="w-3.5 h-4 transition-transform duration-500 group-hover:scale-105" />
          </button>
        </div>
      </header>

      {/* Fullscreen Studio-Style Track Index Overlay (like immersive-g.com/the-studio) */}
      <div
        className={`fixed inset-0 z-[45] flex flex-col items-center justify-center transition-all duration-700 ${
          isMenuOpen
            ? isLight
              ? 'opacity-100 pointer-events-auto bg-[#eae8e3]/92 backdrop-blur-md'
              : 'opacity-100 pointer-events-auto bg-[#070708]/82 backdrop-blur-md'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Horizontal Artist Switcher inside Index Overlay */}
        <div className="flex items-center gap-6 mb-7">
          {artists.map((artist) => {
            const isSelected = artist.id === activeArtist.id;
            return (
              <button
                key={artist.id}
                onClick={() => onSelectArtist(artist.id)}
                className={`text-xs tracking-[0.24em] uppercase pb-1 border-b transition-all duration-500 cursor-pointer ${
                  isSelected
                    ? isLight
                      ? 'text-[#161616] border-[#161616]/80'
                      : 'text-[#f5efe6] border-[#e5d3b3]/80'
                    : isLight
                      ? 'text-[#161616]/40 border-transparent hover:text-[#161616]/80'
                      : 'text-[#eae6df]/40 border-transparent hover:text-[#eae6df]/75'
                }`}
              >
                {artist.roman}. {artist.name} · {artist.englishName}
              </button>
            );
          })}
        </div>

        <p
          className={`text-[10px] tracking-[0.28em] uppercase mb-5 ${
            isLight ? 'text-[#161616]/50' : 'text-[#eae6df]/40'
          }`}
        >
          CURATED SONIC INDEX · {activeArtist.name}馆藏曲目目录
        </p>

        <nav className="flex flex-col items-center gap-1.5 md:gap-2 px-6">
          {tracks.map((track) => {
            const isActive = currentTrack.id === track.id;
            return (
              <button
                key={track.id}
                onClick={() => onSelectTrackFromMenu(track)}
                className={`group flex items-baseline gap-4 font-serif-display text-2xl sm:text-3xl md:text-4xl font-light tracking-tight transition-all duration-500 cursor-pointer ${
                  isActive
                    ? isLight
                      ? 'text-[#141414] scale-[1.03]'
                      : 'text-[#f5efe6] scale-[1.03]'
                    : isLight
                      ? 'text-[#141414]/45 hover:text-[#141414]'
                      : 'text-[#eae6df]/45 hover:text-[#f5efe6]'
                }`}
              >
                <span className="text-sm md:text-base italic tracking-widest opacity-55 group-hover:opacity-90">
                  {track.index}.
                </span>
                <span>{track.title}</span>
                <span className="hidden sm:inline-block font-sans-ui text-[11px] tracking-[0.18em] uppercase opacity-35 group-hover:opacity-70">
                  {track.englishTitle}
                </span>
                {isActive && isPlaying && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full self-center ml-1 animate-pulse ${
                      isLight ? 'bg-[#141414]' : 'bg-[#e5d3b3]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div
          className={`mt-10 text-[11px] tracking-[0.16em] ${
            isLight ? 'text-[#161616]/45' : 'text-[#eae6df]/40'
          }`}
        >
          {activeArtist.englishName} Private Anthology · {activeArtist.eraSpan}
        </div>
      </div>
    </>
  );
};
