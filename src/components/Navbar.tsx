import React from 'react';
import { ArtistProfile, Track } from '../data/tracks';
import { ThemeMode } from './BasReliefCanvas';

interface NavbarProps {
  artists: ArtistProfile[];
  activeArtist: ArtistProfile;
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
  const isLight = themeMode === 'alabaster' && !isMenuOpen;
  const textColor = isLight ? 'text-[#161616]' : 'text-[#eae6df]';
  const mutedColor = isLight ? 'text-[#161616]/50' : 'text-[#eae6df]/45';
  const dividerColor = isLight ? 'bg-[#161616]/20' : 'bg-[#eae6df]/20';

  return (
    <>
      {/* Top Bar: Left/Center Horizontal Artist Switcher + Right Minimalist Studio Controls */}
      <header
        className={`fixed top-0 inset-x-0 z-50 px-6 md:px-12 py-7 flex items-center justify-between pointer-events-none transition-colors duration-500 ${textColor}`}
      >
        {/* Top Horizontal Artist Switcher (横向切换歌手) */}
        <div className="pointer-events-auto flex items-center gap-3 sm:gap-5">
          <button
            onClick={() => onCycleArtist(-1)}
            className={`p-1.5 text-xs hover:opacity-100 transition-opacity cursor-pointer ${mutedColor}`}
            title="上一位歌手 (Previous Artist)"
            aria-label="Previous Artist"
          >
            ‹
          </button>

          <div className="flex items-center gap-4 sm:gap-6">
            {artists.map((artist, idx) => {
              const isSelected = artist.id === activeArtist.id;
              return (
                <React.Fragment key={artist.id}>
                  <button
                    onClick={() => onSelectArtist(artist.id)}
                    className={`group relative flex items-baseline gap-2 py-1 transition-all duration-500 cursor-pointer ${
                      isSelected ? 'opacity-100' : `${mutedColor} hover:opacity-85`
                    }`}
                  >
                    <span className="font-serif-display italic text-[11px] tracking-widest opacity-65">
                      {artist.roman}.
                    </span>
                    <span className="font-serif-display text-sm sm:text-base tracking-[0.06em]">
                      {artist.name}
                    </span>
                    <span className="hidden md:inline-block text-[10px] tracking-[0.2em] uppercase opacity-60">
                      {artist.englishName}
                    </span>

                    {/* Subtle animated architectural underline for active artist */}
                    <span
                      className={`absolute -bottom-0.5 left-0 right-0 h-[1px] transition-all duration-500 origin-left ${
                        isLight ? 'bg-[#161616]/75' : 'bg-[#e5d3b3]/85'
                      } ${isSelected ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0 group-hover:scale-x-50 group-hover:opacity-40'}`}
                    />
                  </button>

                  {idx < artists.length - 1 && (
                    <span className={`w-[1px] h-3 ${dividerColor}`} />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          <button
            onClick={() => onCycleArtist(1)}
            className={`p-1.5 text-xs hover:opacity-100 transition-opacity cursor-pointer ${mutedColor}`}
            title="下一位歌手 (Next Artist)"
            aria-label="Next Artist"
          >
            ›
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
            title="切换暗曜大理石 / 古典白石膏浮雕"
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
        className={`fixed inset-0 z-40 flex flex-col items-center justify-center transition-all duration-700 ${
          isMenuOpen
            ? 'opacity-100 pointer-events-auto bg-[#070708]/78 backdrop-blur-sm'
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
                className={`text-xs tracking-[0.24em] uppercase pb-1 border-b transition-all cursor-pointer ${
                  isSelected
                    ? 'text-[#f5efe6] border-[#e5d3b3]/80'
                    : 'text-[#eae6df]/40 border-transparent hover:text-[#eae6df]/75'
                }`}
              >
                {artist.roman}. {artist.name} · {artist.englishName}
              </button>
            );
          })}
        </div>

        <p className="text-[10px] tracking-[0.28em] uppercase text-[#eae6df]/40 mb-5">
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
          {activeArtist.englishName} Private Anthology · {activeArtist.eraSpan}
        </div>
      </div>
    </>
  );
};
