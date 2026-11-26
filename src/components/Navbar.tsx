import React, { useState, useRef, useEffect } from 'react';
import { ArtistProfile, Track } from '../data/tracks';
import { ThemeMode } from './BasReliefCanvas';
import { ShaderPreset } from '../shaders';

interface NavbarProps {
  artists: ArtistProfile[];
  activeArtist: ArtistProfile;
  isTransitioning: boolean;
  tracks: Track[];
  currentTrack: Track;
  isPlaying: boolean;
  themeMode: ThemeMode;
  ambientPulseEnabled: boolean;
  shaders: ShaderPreset[];
  activeShader: ShaderPreset;
  isMenuOpen: boolean;
  onSelectArtist: (artistId: string) => void;
  onCycleArtist: (direction: -1 | 1) => void;
  onSelectShader: (shaderId: string) => void;
  onCycleShader: (direction: -1 | 1) => void;
  onToggleAmbientPulse: () => void;
  onToggleMenu: () => void;
  onSelectTrackFromMenu: (track: Track) => void;
}

export const CrestIcon: React.FC<{ className?: string; id?: string; style?: React.CSSProperties }> = ({ className = 'h-5 w-auto', id, style }) => (
  <svg
    id={id}
    style={style}
    viewBox="0 0 801 492"
    fill="currentColor"
    fillRule="evenodd"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Personal Signature Monogram"
  >
    <path d="M381.46 143.26C381.70 142.46 381.99 141.51 382.23 140.69C385.09 138.61 388.13 137.25 391.37 135.72C399.81 131.92 408.14 127.91 416.61 124.15C439.14 113.91 462.04 103.98 485.36 95.66C496.99 90.90 508.90 86.01 520.96 82.49C533.13 79.43 545.14 76.34 557.40 73.64C561.87 72.41 565.55 71.45 568.98 68.38C569.16 67.33 569.36 66.13 569.54 65.11C568.83 64.22 568.03 63.23 567.33 62.34C561.53 60.97 556.37 62.50 550.56 63.71C538.89 66.02 527.96 69.86 516.60 73.21C510.11 74.88 504.42 75.81 498.84 71.72C497.14 68.08 496.25 64.75 495.59 60.75C495.54 54.81 496.30 48.55 495.41 42.99C494.63 43.04 493.53 43.10 492.73 43.15C486.01 52.00 485.89 64.64 488.54 75.05C490.08 77.44 491.85 79.44 493.76 81.43C486.83 85.54 478.24 87.99 470.56 90.88C458.63 95.70 446.71 100.52 434.78 105.34C425.06 109.59 415.39 113.95 405.67 118.19C400.74 120.43 395.61 123.30 390.52 124.45C397.85 107.77 407.96 92.09 413.22 74.50C414.74 68.55 416.57 63.61 415.06 57.56C414.25 56.73 413.34 55.80 412.53 54.98C411.24 54.70 409.85 54.40 408.56 54.12C401.82 55.90 398.22 60.04 393.63 65.08C383.26 76.86 372.21 87.76 363.25 100.68C357.81 108.50 351.62 115.72 345.64 123.12C337.82 133.63 330.55 144.43 321.48 153.95C310.02 160.74 296.70 165.31 284.58 170.97C268.82 178.99 252.37 188.26 235.65 193.86C235.43 193.37 235.26 192.99 235.04 192.50C236.80 185.10 238.87 177.76 240.77 170.39C244.32 154.67 248.71 139.25 253.54 123.88C256.02 116.16 259.14 108.71 258.86 100.67C257.96 99.99 256.91 99.20 256.00 98.51C253.54 98.53 252.30 98.70 249.96 99.44C244.41 105.01 243.24 114.93 240.71 122.33C234.60 141.63 229.66 161.09 224.38 180.63C222.50 187.19 221.04 193.94 219.09 200.43C218.12 201.09 217.05 201.80 216.04 202.48C198.24 209.66 180.57 217.39 163.18 225.53C148.02 231.65 132.85 237.91 117.83 244.39C95.78 252.65 73.56 260.48 51.56 268.89C38.91 273.50 26.21 278.66 14.07 284.49C8.83 286.98 4.76 289.34 2.00 294.50C2.16 295.65 2.34 296.97 2.50 298.11C8.53 302.31 14.44 299.91 20.99 297.49C33.71 292.91 46.37 287.73 58.81 282.41C82.36 273.83 105.73 264.36 128.54 253.97C147.79 244.41 167.36 235.49 187.39 227.72C196.26 223.91 205.35 219.99 214.51 217.13C214.74 217.63 214.92 218.00 215.15 218.50C213.60 226.08 212.51 233.66 211.85 241.34C205.71 247.03 198.06 251.66 191.25 256.64C177.32 267.40 163.26 277.88 149.78 289.21C128.09 308.64 107.66 328.98 88.41 350.83C72.69 368.28 58.35 386.48 46.41 406.76C35.41 425.50 23.28 444.03 24.09 466.50C24.63 469.86 25.28 472.78 26.60 475.92C36.49 490.27 56.81 483.18 70.56 479.00C90.59 472.76 109.42 464.60 127.52 454.02C145.01 442.88 160.80 429.39 176.85 416.32C193.97 401.75 209.52 385.68 224.62 369.05C263.75 328.01 296.41 281.32 328.02 234.40C335.08 223.44 342.10 212.47 349.05 201.44C354.11 192.93 358.63 183.79 364.30 175.73C380.15 168.72 396.98 163.09 413.52 157.86C447.23 145.61 482.55 137.42 517.56 129.94C532.54 126.14 547.51 122.31 562.56 118.87C568.60 117.26 575.03 115.12 580.98 114.61C572.10 123.94 560.86 132.07 550.72 140.11C527.60 159.31 503.05 177.00 480.34 196.58C480.75 196.70 481.05 196.78 481.46 196.89C486.17 193.97 490.83 190.97 495.36 187.78C502.68 183.27 509.86 178.38 516.88 173.41C532.98 162.99 548.42 151.58 564.07 140.51C578.10 129.60 591.79 118.18 605.91 107.42C618.41 102.02 632.24 98.67 645.25 94.57C663.03 88.11 680.69 81.51 697.73 73.26C705.88 68.80 713.47 63.75 721.16 58.56C737.37 54.22 755.95 54.56 772.56 56.14C778.93 57.02 784.71 57.76 789.42 62.24C790.13 64.47 790.44 66.20 790.70 68.50C789.06 74.04 785.41 77.71 781.40 81.82C775.68 87.69 769.40 93.23 764.09 99.39C764.52 99.47 764.83 99.53 765.26 99.61C769.81 96.58 774.19 93.30 778.56 90.01C785.21 85.16 792.17 80.11 797.06 73.45C797.96 70.72 798.50 68.35 798.87 65.50C798.45 62.66 797.85 60.35 796.85 57.67C795.44 55.91 794.14 54.57 792.42 53.09C775.41 43.43 755.20 47.87 737.03 46.36C745.18 38.51 755.05 32.53 760.92 22.39C762.01 19.36 762.66 16.67 763.16 13.50C762.80 11.46 762.48 9.58 761.93 7.56C761.38 6.87 760.77 6.11 760.21 5.40C749.53 2.00 737.01 9.17 727.39 13.70C698.32 27.01 673.20 46.66 646.26 63.60C638.63 66.38 630.46 67.92 622.56 69.89C609.88 73.24 597.24 76.69 584.59 80.20C552.26 90.05 520.03 100.80 487.41 109.66C464.80 116.75 442.16 123.78 419.52 130.77C412.20 133.20 404.89 135.68 397.56 138.10C392.37 140.03 386.55 142.36 381.46 143.26ZM345.10 183.68C340.93 193.46 334.20 202.77 328.30 211.70C318.43 227.06 308.49 242.42 297.63 257.10C262.97 308.85 222.59 357.94 176.83 400.28C165.75 409.90 154.30 419.09 142.73 428.11C121.91 444.88 98.92 456.63 73.56 464.96C64.30 467.94 51.68 473.68 42.47 469.13C36.76 457.32 41.66 444.56 47.15 433.56C58.68 411.20 71.74 389.67 87.94 370.35C110.17 344.17 133.68 319.63 159.14 296.58C177.00 281.28 195.86 267.19 214.89 253.40C215.45 253.24 216.00 253.08 216.56 252.92C218.92 253.83 221.10 254.43 223.56 254.97C230.25 254.56 235.09 252.80 240.65 249.08C245.54 245.35 249.99 241.10 254.58 237.01C264.15 229.20 273.71 221.70 282.90 213.41C293.77 206.29 305.68 200.38 317.44 194.86C325.97 190.68 336.02 185.15 345.10 183.68ZM622.75 80.44C616.44 86.67 608.68 92.58 601.35 97.66C584.35 103.79 566.18 107.89 548.56 111.95C513.92 120.49 479.11 128.25 444.59 137.22C429.19 142.01 413.90 147.04 398.56 151.98C390.35 154.91 380.70 159.61 372.46 160.42C375.64 155.05 383.59 153.75 389.40 151.73C403.83 146.09 418.75 141.51 433.49 136.77C473.26 123.84 513.38 111.74 553.44 99.72C568.68 94.72 584.08 90.07 599.56 85.89C606.97 83.70 615.32 80.55 622.75 80.44ZM750.17 15.46C750.40 16.34 750.72 17.56 750.96 18.50C747.95 25.26 741.60 29.75 735.96 34.43C729.57 39.70 722.88 44.79 716.06 49.48C707.97 51.27 699.77 52.73 691.63 54.33C685.89 55.55 679.93 57.17 674.22 57.36C678.80 53.13 684.67 49.97 689.91 46.40C702.68 37.68 715.54 29.55 729.54 22.94C735.53 20.19 741.40 17.09 747.56 14.79C748.39 15.01 749.34 15.25 750.17 15.46ZM399.56 75.36C398.72 82.56 393.98 90.56 390.77 97.31C384.98 109.37 379.20 122.16 371.91 133.34C364.07 137.26 353.70 142.86 345.44 143.58C352.98 131.78 362.08 121.15 370.60 110.04C379.39 97.74 388.31 85.55 399.56 75.36ZM288.60 190.31C284.39 195.23 279.82 200.04 275.12 204.53C267.41 210.00 258.70 214.30 250.33 218.67C242.92 222.85 235.40 227.74 227.69 231.07C227.38 224.41 229.08 217.27 231.34 210.74C243.00 204.91 256.14 201.17 268.45 196.75C274.91 194.38 282.20 190.95 288.60 190.31ZM693.76 63.56C688.79 67.42 682.50 69.71 676.58 72.09C669.08 75.45 661.39 78.43 653.65 81.20C646.20 84.03 637.67 87.78 630.06 88.36C636.06 82.46 643.90 76.81 651.38 72.70C665.03 68.61 679.76 65.77 693.76 63.56ZM355.70 164.73C353.37 169.53 348.63 170.29 343.73 172.25C337.28 174.69 330.97 177.44 324.56 180.00C319.95 182.13 314.83 184.79 310.30 185.51C316.56 177.27 326.91 175.13 336.34 171.64C342.60 169.17 349.49 166.06 355.70 164.73ZM364.59 148.50C361.47 151.71 357.11 152.81 352.78 154.33C346.08 157.10 338.42 160.73 331.46 161.57C337.95 158.41 344.76 155.54 351.56 153.04C355.78 151.18 360.22 149.11 364.59 148.50Z" />
  </svg>
);

export const SignatureIcon = CrestIcon;

export const Navbar: React.FC<NavbarProps> = ({
  artists,
  activeArtist,
  isTransitioning,
  tracks,
  currentTrack,
  isPlaying,
  themeMode,
  ambientPulseEnabled,
  shaders,
  activeShader,
  isMenuOpen,
  onSelectArtist,
  onCycleArtist,
  onSelectShader,
  onCycleShader,
  onToggleAmbientPulse,
  onToggleMenu,
  onSelectTrackFromMenu,
}) => {
  const isLight = themeMode === 'alabaster';
  const textColor = isLight ? 'text-[#161616]' : 'text-[#eae6df]';
  const mutedColor = isLight ? 'text-[#161616]/45' : 'text-[#eae6df]/42';

  const [isShaderMenuOpen, setIsShaderMenuOpen] = useState(false);
  const shaderMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isShaderMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (shaderMenuRef.current && !shaderMenuRef.current.contains(e.target as Node)) {
        setIsShaderMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsShaderMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isShaderMenuOpen]);

  const activeIdx = artists.findIndex((a) => a.id === activeArtist.id);

  return (
    <>
      {/* Top Bar: Left Minimalist Pure-Text Sliding Window + Right Minimalist Studio Controls */}
      <header
        className={`fixed top-0 inset-x-0 z-50 px-5 sm:px-6 md:px-12 py-4 md:py-6 flex items-center justify-between pointer-events-none transition-colors duration-500 ${textColor}`}
      >
        {/* Minimalist Pure-Text Artist Sliding Window (全局无框纯文字滑动窗口) */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-2">
          {/* Left Arrow Button (极简纯净无框微箭头) */}
          <button
            onClick={() => onCycleArtist(-1)}
            className={`p-1.5 rounded-full transition-all duration-300 cursor-pointer ${
              isLight
                ? 'hover:bg-[#161616]/5 text-[#161616]/50 hover:text-[#161616]'
                : 'hover:bg-[#eae6df]/10 text-[#eae6df]/50 hover:text-[#eae6df]'
            }`}
            aria-label="Previous Artist"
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
            className="relative overflow-hidden w-44 sm:w-52 md:w-60 h-7 flex items-center select-none"
            style={{
              maskImage: 'linear-gradient(to right, transparent, black 16%, black 84%, transparent)',
              WebkitMaskImage: 'linear-gradient(to right, transparent, black 16%, black 84%, transparent)',
            }}
          >
            {/* GPU-Accelerated Horizontal Track (translate3d by -activeIdx * 100%) */}
            <div
              className="flex items-center w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
              style={{
                transform: `translate3d(-${activeIdx * 100}%, 0, 0)`,
              }}
            >
              {artists.map((artist) => {
                const isSelected = artist.id === activeArtist.id;
                return (
                  <div
                    key={artist.id}
                    className="w-full shrink-0 flex items-center justify-center text-center cursor-pointer px-1"
                    onClick={() => {
                      if (!isSelected) {
                        onSelectArtist(artist.id);
                      } else {
                        onCycleArtist(1);
                      }
                    }}
                  >
                    <span
                      className={`font-serif-display text-[13px] sm:text-sm md:text-[15px] tracking-[0.24em] uppercase font-light whitespace-nowrap transition-all duration-500 ${
                        isSelected
                          ? isLight
                            ? `text-[#161616] ${isTransitioning ? 'opacity-70 scale-95' : 'opacity-100 scale-100'} font-normal`
                            : `text-[#f5efe6] ${isTransitioning ? 'opacity-70 scale-95' : 'opacity-100 scale-100'} font-normal`
                          : `${mutedColor} scale-90`
                      }`}
                    >
                      {artist.englishName}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Arrow Button (极简纯净无框微箭头) */}
          <button
            onClick={() => onCycleArtist(1)}
            className={`p-1.5 rounded-full transition-all duration-300 cursor-pointer ${
              isLight
                ? 'hover:bg-[#161616]/5 text-[#161616]/50 hover:text-[#161616]'
                : 'hover:bg-[#eae6df]/10 text-[#eae6df]/50 hover:text-[#eae6df]'
            }`}
            aria-label="Next Artist"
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

        {/* Top Right Minimalist Controls */}
        <div className="pointer-events-auto flex items-center gap-4 sm:gap-5 md:gap-7">
          {/* Extensible Shader Pipeline Selector (1-click arrow cycle + expandable preset list) */}
          <div ref={shaderMenuRef} className="relative flex items-center gap-0.5">
            <button
              onClick={() => onCycleShader(-1)}
              className={`p-1 rounded-full transition-all duration-300 cursor-pointer ${
                isLight
                  ? 'hover:bg-[#161616]/5 text-[#161616]/45 hover:text-[#161616]'
                  : 'hover:bg-[#eae6df]/10 text-[#eae6df]/45 hover:text-[#eae6df]'
              }`}
              aria-label="Previous Shader"
              title="上一个着色器"
            >
              <svg viewBox="0 0 16 16" fill="none" className="w-3 h-3">
                <path
                  d="M10 3.5L5.5 8L10 12.5"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <button
              onClick={() => setIsShaderMenuOpen((prev) => !prev)}
              aria-expanded={isShaderMenuOpen}
              aria-label="Select Shader"
              className="flex items-center gap-1.5 px-1.5 py-1 text-[12px] tracking-[0.04em] opacity-90 hover:opacity-100 transition-opacity cursor-pointer"
            >
              <span className="hidden md:inline opacity-55">Shader ·</span>
              <span className="whitespace-nowrap">{activeShader.shortLabel}</span>
            </button>

            <button
              onClick={() => onCycleShader(1)}
              className={`p-1 rounded-full transition-all duration-300 cursor-pointer ${
                isLight
                  ? 'hover:bg-[#161616]/5 text-[#161616]/45 hover:text-[#161616]'
                  : 'hover:bg-[#eae6df]/10 text-[#eae6df]/45 hover:text-[#eae6df]'
              }`}
              aria-label="Next Shader"
              title="下一个着色器"
            >
              <svg viewBox="0 0 16 16" fill="none" className="w-3 h-3">
                <path
                  d="M6 3.5L10.5 8L6 12.5"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {/* Minimalist Glassmorphic Shader Registry Popover */}
            <div
              className={`absolute right-0 top-full mt-3 w-72 sm:w-80 p-3 rounded-sm border transition-all duration-300 origin-top-right ${
                isShaderMenuOpen
                  ? 'opacity-100 scale-100 pointer-events-auto'
                  : 'opacity-0 scale-95 pointer-events-none'
              } ${
                isLight
                  ? 'bg-[#eae8e3]/95 border-[#161616]/12 text-[#161616] backdrop-blur-md shadow-[0_12px_36px_rgba(0,0,0,0.08)]'
                  : 'bg-[#0b0b0d]/92 border-[#eae6df]/14 text-[#eae6df] backdrop-blur-md shadow-[0_14px_40px_rgba(0,0,0,0.6)]'
              }`}
            >
              <div
                className={`px-2 pb-2 mb-1.5 border-b text-[10px] tracking-[0.22em] uppercase ${
                  isLight ? 'border-[#161616]/10 text-[#161616]/50' : 'border-[#eae6df]/10 text-[#eae6df]/45'
                }`}
              >
                SHADER ENGINE · 着色器选择
              </div>
              <div className="flex flex-col gap-1">
                {shaders.map((shader) => {
                  const isCurrent = shader.id === activeShader.id;
                  return (
                    <button
                      key={shader.id}
                      onClick={() => {
                        onSelectShader(shader.id);
                        setIsShaderMenuOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-sm transition-colors cursor-pointer ${
                        isCurrent
                          ? isLight
                            ? 'bg-[#161616]/[0.06]'
                            : 'bg-[#eae6df]/[0.09]'
                          : isLight
                            ? 'hover:bg-[#161616]/[0.03]'
                            : 'hover:bg-[#eae6df]/[0.05]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif-display text-xs tracking-[0.16em] uppercase whitespace-nowrap">
                          {shader.roman}. {shader.englishName}
                        </span>
                        <span className="flex items-center gap-1.5 text-[11px] shrink-0">
                          <span className={isCurrent ? 'opacity-90' : 'opacity-50'}>{shader.name}</span>
                          <span
                            className={`w-1.5 h-1.5 rounded-full transition-all ${
                              isCurrent
                                ? isLight
                                  ? 'bg-[#161616]'
                                  : 'bg-[#e5d3b3] shadow-[0_0_5px_#e5d3b3]'
                                : 'bg-current opacity-20'
                            }`}
                          />
                        </span>
                      </div>
                      <p
                        className={`mt-1 text-[11px] leading-relaxed ${
                          isLight ? 'text-[#161616]/55' : 'text-[#eae6df]/50'
                        }`}
                      >
                        {shader.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Optional Toggle: Low-frequency autonomous random relief pulse */}
          <button
            onClick={onToggleAmbientPulse}
            className={`flex items-center gap-2 text-[12px] tracking-[0.04em] hover:opacity-100 transition-opacity cursor-pointer ${
              ambientPulseEnabled ? 'opacity-90' : mutedColor
            }`}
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

          {/* Studio Index Trigger */}
          <button
            onClick={onToggleMenu}
            className="flex items-center gap-3 text-[13px] tracking-[0.02em] cursor-pointer group"
          >
            <span className="group-hover:opacity-70 transition-opacity">
              {isMenuOpen ? 'Close' : 'Index'}
            </span>
            <CrestIcon className="h-6 w-auto transition-transform duration-500 group-hover:scale-105" />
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
        {/* Horizontal Artist Sliding Window inside Index Overlay */}
        <div className="flex items-center gap-2 mb-6">
          {/* Left Arrow Button */}
          <button
            onClick={() => onCycleArtist(-1)}
            className={`p-1.5 rounded-full transition-all duration-300 cursor-pointer ${
              isLight
                ? 'hover:bg-[#161616]/5 text-[#161616]/40 hover:text-[#161616]'
                : 'hover:bg-[#eae6df]/10 text-[#eae6df]/40 hover:text-[#eae6df]'
            }`}
            aria-label="Previous Artist in Index"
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

          {/* Fixed-Width Sliding Window Viewport with bilateral soft edge fading */}
          <div
            className="relative overflow-hidden w-56 sm:w-64 md:w-72 h-8 flex items-center select-none"
            style={{
              maskImage: 'linear-gradient(to right, transparent, black 16%, black 84%, transparent)',
              WebkitMaskImage: 'linear-gradient(to right, transparent, black 16%, black 84%, transparent)',
            }}
          >
            {/* GPU-Accelerated Horizontal Track */}
            <div
              className="flex items-center w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
              style={{
                transform: `translate3d(-${activeIdx * 100}%, 0, 0)`,
              }}
            >
              {artists.map((artist) => {
                const isSelected = artist.id === activeArtist.id;
                return (
                  <div
                    key={artist.id}
                    className="w-full shrink-0 flex items-center justify-center text-center cursor-pointer px-2"
                    onClick={() => {
                      if (!isSelected) {
                        onSelectArtist(artist.id);
                      } else {
                        onCycleArtist(1);
                      }
                    }}
                  >
                    <span
                      className={`font-serif-display text-sm sm:text-[15px] md:text-base tracking-[0.24em] uppercase font-light whitespace-nowrap transition-all duration-500 ${
                        isSelected
                          ? isLight
                            ? 'text-[#161616] opacity-100 font-normal scale-100'
                            : 'text-[#f5efe6] opacity-100 font-normal scale-100'
                          : `${mutedColor} scale-90`
                      }`}
                    >
                      {artist.roman}. {artist.englishName}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Arrow Button */}
          <button
            onClick={() => onCycleArtist(1)}
            className={`p-1.5 rounded-full transition-all duration-300 cursor-pointer ${
              isLight
                ? 'hover:bg-[#161616]/5 text-[#161616]/40 hover:text-[#161616]'
                : 'hover:bg-[#eae6df]/10 text-[#eae6df]/40 hover:text-[#eae6df]'
            }`}
            aria-label="Next Artist in Index"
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
