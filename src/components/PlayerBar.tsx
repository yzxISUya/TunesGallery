import React from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { Track } from '../data/tracks';
import { ThemeMode } from './BasReliefCanvas';

interface PlayerBarProps {
  currentTrack: Track;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  themeMode: ThemeMode;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onOpenIndex: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  themeMode,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onOpenIndex,
}) => {
  const isLight = themeMode === 'alabaster';
  const textColor = isLight ? 'text-[#141414]' : 'text-[#eae6df]';
  const mutedColor = isLight ? 'text-[#141414]/50' : 'text-[#eae6df]/50';
  const barGradient = isLight
    ? 'from-[#cfceca]/95 via-[#cfceca]/75 to-transparent'
    : 'from-[#070708]/95 via-[#070708]/75 to-transparent';

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-40 px-8 md:px-12 pb-6 pt-10 bg-gradient-to-t ${barGradient} pointer-events-none transition-colors duration-500 ${textColor}`}
    >
      <div className="w-full flex flex-col md:flex-row items-center justify-between gap-4 pointer-events-auto">
        {/* Bottom-Left: Immersive Garden Signature "See all tracks :" trigger */}
        <div className="flex items-center justify-between w-full md:w-auto gap-8">
          <button
            onClick={onOpenIndex}
            className="group flex items-center gap-3 text-[13px] tracking-[0.02em] cursor-pointer"
          >
            <span className="border-b border-transparent group-hover:border-current transition-all pb-0.5">
              See all tracks
            </span>
            <span className={`font-serif-display text-sm ${mutedColor}`}>:</span>
          </button>

          {/* Mobile mini play toggle */}
          <button
            onClick={onTogglePlay}
            className="md:hidden flex items-center gap-2 text-xs tracking-widest uppercase"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{currentTrack.title}</span>
          </button>
        </div>

        {/* Bottom-Center: Minimalist Frameless Editorial Audio Deck */}
        <div className="w-full md:max-w-xl flex items-center gap-5">
          {/* Prev / Play / Next */}
          <div className="flex items-center gap-3.5 shrink-0">
            <button
              onClick={onPrev}
              className={`hover:opacity-100 transition-opacity cursor-pointer ${mutedColor}`}
              title="Previous Track"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={onTogglePlay}
              className="w-7 h-7 rounded-full border border-current/30 flex items-center justify-center hover:border-current transition-colors cursor-pointer"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className="w-3 h-3 fill-current" />
              ) : (
                <Play className="w-3 h-3 fill-current ml-0.5" />
              )}
            </button>

            <button
              onClick={onNext}
              className={`hover:opacity-100 transition-opacity cursor-pointer ${mutedColor}`}
              title="Next Track"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Current Track Title + Ultra-thin Scrubber */}
          <div className="flex-1 flex flex-col gap-1 min-w-0">
            <div className="flex items-baseline justify-between text-[12px] gap-2">
              <div className="truncate font-serif-display tracking-wide">
                <span className="italic opacity-60 mr-2">{currentTrack.index}.</span>
                <span>{currentTrack.title}</span>
                <span className={`ml-2 text-[11px] font-sans-ui ${mutedColor}`}>
                  — {currentTrack.album}
                </span>
              </div>
              <div className={`font-mono text-[10px] tracking-widest shrink-0 ${mutedColor}`}>
                {formatTime(currentTime)} / {duration > 0 ? formatTime(duration) : currentTrack.duration}
              </div>
            </div>

            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 100}
              step={0.1}
              value={currentTime}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              className="luxury-slider w-full"
              aria-label="Audio Progress"
            />
          </div>
        </div>

        {/* Bottom-Right: Minimalist Volume & Signature Dot Indicator */}
        <div className="hidden md:flex items-center gap-5">
          <div className="flex items-center gap-2.5">
            <button
              onClick={onToggleMute}
              className={`hover:opacity-100 transition-opacity cursor-pointer ${mutedColor}`}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              className="luxury-slider w-16"
              aria-label="Volume"
            />
          </div>

          {/* Signature Immersive Garden bottom-right status dot */}
          <div className="flex items-center justify-center w-4 h-4">
            <span
              className={`w-1.5 h-1.5 rounded-full transition-transform duration-500 ${
                isLight ? 'bg-[#141414]' : 'bg-[#eae6df]'
              } ${isPlaying ? 'scale-125 animate-ping' : 'opacity-65'}`}
              style={{ animationDuration: '2.4s' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
