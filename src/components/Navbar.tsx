import React from 'react';
import { Track } from '../data/tracks';
import { ThemeMode } from './BasReliefCanvas';

interface NavbarProps {
  tracks: Track[];
  currentTrack: Track;
  isPlaying: boolean;
  themeMode: ThemeMode;
  ambientPulseEnabled: boolean;
  isMenuOpen: boolean;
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
  tracks,
  currentTrack,
  isPlaying,
  themeMode,
  ambientPulseEnabled,
  isMenuOpen,
  onToggleTheme,
  onToggleAmbientPulse,
  onToggleMenu,
  onSelectTrackFromMenu,
}) => {
  const isLight = themeMode === 'alabaster' && !isMenuOpen;
  const textColor = isLight ? 'text-[#161616]' : 'text-[#eae6df]';
  const mutedColor = isLight ? 'text-[#161616]/55' : 'text-[#eae6df]/50';

  return (
    <>
      {/* Top Right Minimalist Corner Control — exact Immersive Garden placement */}
      <header
        className={`fixed top-0 right-0 z-50 px-8 md:px-12 py-8 flex items-center gap-6 md:gap-7 pointer-events-auto transition-colors duration-500 ${textColor}`}
      >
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
          <span>Pulse {ambientPulseEnabled ? 'On' : 'Off'}</span>
        </button>

        {/* Material Theme Toggle */}
        <button
          onClick={onToggleTheme}
          className={`text-[12px] tracking-[0.04em] hover:opacity-100 transition-opacity cursor-pointer ${mutedColor}`}
          title="切换暗曜大理石 / 古典白石膏浮雕"
        >
          {themeMode === 'obsidian' ? 'Alabaster Plaster' : 'Obsidian Marble'}
        </button>

        {/* Studio Index Trigger */}
        <button
          onClick={onToggleMenu}
          className="flex items-center gap-3.5 text-[13px] tracking-[0.02em] cursor-pointer group"
        >
          <span className="group-hover:opacity-70 transition-opacity">
            {isMenuOpen ? 'Close' : 'Index'}
          </span>
          <CrestIcon className="w-3.5 h-4 transition-transform duration-500 group-hover:scale-105" />
        </button>
      </header>

      {/* Fullscreen Studio-Style Track Index Overlay (like immersive-g.com/the-studio) */}
      <div
        className={`fixed inset-0 z-40 flex flex-col items-center justify-center transition-all duration-700 ${
          isMenuOpen
            ? 'opacity-100 pointer-events-auto bg-[#070708]/72 backdrop-blur-sm'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        <p className="text-[10px] tracking-[0.28em] uppercase text-[#eae6df]/40 mb-5">
          CURATED SONIC INDEX · 馆藏曲目目录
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
                    ? 'text-[#f5efe6] scale-[1.03]'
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
                  <span className="w-1.5 h-1.5 rounded-full bg-[#e5d3b3] self-center ml-1 animate-pulse" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-10 text-[11px] tracking-[0.16em] text-[#eae6df]/40">
          Eason Chan Private Anthology · 2000 — 2015
        </div>
      </div>
    </>
  );
};
