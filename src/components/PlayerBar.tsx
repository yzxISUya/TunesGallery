import React from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { Track } from '../data/tracks';
import { ThemeMode } from './BasReliefCanvas';
import { MaterialPreset, materials as defaultMaterials } from '../data/materials';

interface PlayerBarProps {
  currentTrack: Track;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  themeMode: ThemeMode;
  materials?: MaterialPreset[];
  activeMaterial?: MaterialPreset;
  onCycleMaterial?: (direction: -1 | 1) => void;
  onSelectMaterial?: (materialId: string) => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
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
  materials,
  activeMaterial,
  onCycleMaterial,
  onSelectMaterial,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
}) => {
  const isLight = themeMode === 'alabaster';
  const textColor = isLight ? 'text-[#141414]' : 'text-[#eae6df]';
  const mutedColor = isLight ? 'text-[#141414]/50' : 'text-[#eae6df]/50';
  const barGradient = isLight
    ? 'from-[#cfceca]/95 via-[#cfceca]/75 to-transparent'
    : 'from-[#070708]/95 via-[#070708]/75 to-transparent';

  const materialList = materials || defaultMaterials;
  const currentMat = activeMaterial || materialList[0];
  const activeMaterialIdx = Math.max(0, materialList.findIndex((m) => m.id === currentMat.id));

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-40 px-8 md:px-12 pb-6 pt-10 bg-gradient-to-t ${barGradient} pointer-events-none transition-colors duration-500 ${textColor}`}
    >
      <div className="w-full flex flex-col md:flex-row items-center justify-between gap-4 pointer-events-auto">
        {/* Bottom-Left: Minimalist Pure-Text Material Sliding Window (与左上角歌手窗口完全对称) */}
        <div className="flex items-center justify-between w-full md:w-auto gap-4 sm:gap-6">
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Left Arrow Button */}
            <button
              onClick={() => onCycleMaterial?.(-1)}
              className={`p-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                isLight
                  ? 'hover:bg-[#161616]/5 text-[#161616]/50 hover:text-[#161616]'
                  : 'hover:bg-[#eae6df]/10 text-[#eae6df]/50 hover:text-[#eae6df]'
              }`}
              title="上一款材质 (←)"
              aria-label="Previous Material"
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                className="w-3.5 h-3.5 transition-transform duration-300 hover:-translate-x-0.5"
              >
                <path
                  d="M10 3.5L5.5 8L10 12.5"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {/* Fixed-Width Sliding Viewport with bilateral gradient fade masks */}
            <div
              className="relative overflow-hidden w-36 sm:w-44 md:w-52 h-7 flex items-center select-none"
              style={{
                maskImage:
                  'linear-gradient(to right, transparent, black 16%, black 84%, transparent)',
                WebkitMaskImage:
                  'linear-gradient(to right, transparent, black 16%, black 84%, transparent)',
              }}
            >
              <div
                className="flex items-center w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                style={{
                  transform: `translate3d(-${activeMaterialIdx * 100}%, 0, 0)`,
                }}
              >
                {materialList.map((mat, idx) => {
                  const isActive = idx === activeMaterialIdx;
                  return (
                    <div
                      key={mat.id}
                      onClick={() => {
                        if (!isActive) {
                          onSelectMaterial?.(mat.id);
                        } else {
                          onCycleMaterial?.(1);
                        }
                      }}
                      className="w-full shrink-0 flex items-center justify-center text-center cursor-pointer px-1"
                      title={`切换石材材质 · ${mat.name}`}
                    >
                      <span
                        className={`font-serif-display text-[12px] sm:text-[13px] tracking-[0.16em] uppercase whitespace-nowrap transition-all duration-500 ${
                          isActive
                            ? `${textColor} opacity-100 font-medium scale-100`
                            : `${mutedColor} opacity-40 hover:opacity-80 scale-95`
                        }`}
                      >
                        {mat.englishName}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Arrow Button */}
            <button
              onClick={() => onCycleMaterial?.(1)}
              className={`p-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                isLight
                  ? 'hover:bg-[#161616]/5 text-[#161616]/50 hover:text-[#161616]'
                  : 'hover:bg-[#eae6df]/10 text-[#eae6df]/50 hover:text-[#eae6df]'
              }`}
              title="下一款材质 (→)"
              aria-label="Next Material"
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                className="w-3.5 h-3.5 transition-transform duration-300 hover:translate-x-0.5"
              >
                <path
                  d="M6 3.5L10.5 8L6 12.5"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>

          {/* Mobile mini play toggle */}
          <button
            onClick={onTogglePlay}
            className="md:hidden flex items-center gap-2 text-xs tracking-widest uppercase ml-auto"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span className="truncate max-w-[120px]">{currentTrack.title}</span>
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
