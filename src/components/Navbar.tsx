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

export const CrestIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-auto' }) => (
  <svg
    viewBox="0 0 790 376"
    fill="currentColor"
    fillRule="evenodd"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Personal Signature Monogram"
  >
    <path d="M742.4 6.4C745.0 6.2 748.7 5.7 751.9 6.1C755.1 6.4 754.5 7.4 755.2 7.8C755.6 9.2 757.0 10.7 756.9 13.9C756.8 17.2 757.5 16.6 754.9 20.9C752.2 25.2 753.2 25.4 746.2 31.2C739.2 37.0 731.2 41.2 727.0 44.0C732.2 44.5 739.9 44.3 750.8 46.2C761.7 48.0 763.8 49.0 770.6 51.4C777.5 53.8 775.4 53.6 778.2 55.8C781.1 57.9 780.8 57.7 782.2 59.8C783.6 61.9 783.5 61.7 783.8 64.2C784.2 66.6 784.6 66.2 783.6 69.6C782.6 73.0 786.4 72.1 779.7 77.7C773.1 83.3 764.2 87.7 757.0 92.0C749.8 96.3 752.3 94.3 751.0 95.0C750.8 94.8 750.2 94.2 750.0 94.0C753.8 91.2 760.9 86.4 767.2 81.2C773.5 76.0 772.8 76.5 775.2 73.2C777.6 69.9 777.0 70.7 776.9 68.0C776.7 65.3 777.8 64.9 774.7 62.3C771.7 59.6 772.1 59.7 764.6 57.4C757.1 55.1 757.7 54.5 744.8 53.2C731.9 51.9 726.9 49.7 713.1 52.1C699.3 54.4 701.2 58.2 689.6 62.6C678.0 67.0 689.7 64.2 666.6 69.6C643.5 75.0 627.5 72.8 597.1 84.1C566.7 95.5 575.3 98.6 545.0 115.0C514.7 131.4 493.6 141.0 475.8 149.8C458.1 158.5 474.4 150.0 474.0 150.0C474.0 149.8 474.0 149.2 474.0 149.0C484.3 143.0 495.4 137.1 520.6 121.6C545.9 106.1 563.0 94.6 575.0 87.0C546.4 90.1 488.6 95.6 445.2 101.2C401.7 106.7 421.9 104.9 401.2 109.2C380.4 113.4 381.9 103.6 362.1 118.1C342.4 132.6 341.3 144.8 322.2 167.2C303.1 189.6 305.0 187.2 285.7 207.7C266.5 228.2 262.6 232.4 245.2 249.2C227.9 266.1 233.0 261.0 216.2 275.2C199.4 289.4 196.1 292.8 178.2 306.2C160.3 319.6 162.9 317.4 144.6 328.6C126.3 339.8 122.2 342.7 105.0 351.0C87.7 359.2 88.7 357.7 75.6 361.6C62.6 365.6 64.0 364.7 52.8 366.8C41.6 368.9 39.1 369.4 30.9 369.9C22.8 370.4 24.8 369.9 20.2 368.8C15.5 367.7 15.5 367.7 12.4 365.6C9.3 363.5 9.3 364.2 7.7 360.3C6.1 356.4 5.5 356.9 6.1 350.1C6.7 343.3 7.8 339.8 10.1 333.1C12.5 326.5 9.5 332.2 15.4 323.4C21.3 314.6 25.3 308.8 33.8 297.8C42.3 286.8 41.1 288.1 49.3 279.3C57.4 270.4 52.9 274.4 66.3 262.3C79.6 250.1 81.8 247.3 102.8 230.8C123.8 214.3 123.6 213.6 150.4 196.4C177.2 179.2 193.5 176.7 210.1 162.1C226.8 147.5 215.5 143.3 217.0 138.0C205.0 141.2 189.0 144.7 162.4 152.4C135.8 160.0 144.5 159.3 110.6 168.6C76.7 178.0 51.6 184.1 26.8 189.8C2.0 195.6 16.2 191.7 11.4 191.6C6.6 191.5 8.3 190.0 7.5 189.5C7.5 188.4 7.5 185.6 7.5 184.5C8.6 183.6 7.5 182.7 12.4 180.4C17.4 178.2 0.8 182.0 27.4 175.4C54.0 168.7 70.4 166.4 118.8 153.8C167.2 141.2 194.6 133.4 221.0 125.0C247.4 116.6 219.6 131.1 224.3 120.3C229.0 109.5 230.8 102.3 239.7 81.7C248.5 61.0 253.6 49.9 259.7 37.7C265.8 25.5 262.2 34.4 264.0 33.0C265.8 31.6 265.4 32.0 267.0 32.1C268.6 32.2 269.8 33.1 270.6 33.4C270.8 34.5 275.3 28.5 271.6 38.6C267.9 48.7 263.7 54.7 255.7 73.7C247.6 92.6 243.8 102.8 239.4 114.4C235.0 126.0 238.3 118.8 238.0 120.0C238.4 120.0 218.4 126.6 240.0 119.9C261.5 113.2 290.5 112.2 324.2 93.2C357.9 74.2 361.5 57.0 374.7 43.7C388.0 30.5 368.5 47.5 377.0 40.0C385.5 32.5 399.3 21.3 408.8 13.8C418.4 6.4 412.2 11.0 415.2 10.2C418.1 9.3 418.5 9.8 420.6 10.4C422.7 11.0 422.9 12.0 423.5 12.5C423.6 13.9 424.2 16.1 423.9 18.9C423.7 21.7 424.4 19.2 422.6 23.6C420.8 28.0 424.3 23.8 416.6 36.6C409.0 49.5 397.4 66.6 392.0 75.0C402.8 71.7 415.2 67.2 441.2 60.2C467.2 53.2 483.9 49.9 496.0 47.0C495.0 45.2 492.6 43.1 491.4 38.6C490.2 34.1 490.3 34.4 491.1 29.1C491.8 23.8 492.7 22.2 494.4 17.4C496.1 12.6 497.2 11.6 498.0 10.0C498.9 10.0 501.1 10.0 502.0 10.0C501.4 14.2 499.5 22.3 499.1 28.9C498.7 35.6 499.1 33.6 500.5 36.5C501.8 39.4 500.8 39.2 504.5 40.5C508.1 41.9 505.5 42.8 514.9 41.9C524.3 41.1 530.3 38.5 542.1 37.1C553.8 35.6 555.7 35.8 562.0 36.0C568.2 36.2 566.0 37.5 567.1 37.9C567.2 38.9 567.4 41.5 567.5 42.5C566.9 43.0 566.8 43.8 564.6 44.6C562.4 45.4 564.9 45.2 558.8 45.8C552.7 46.4 551.5 45.7 540.1 47.1C528.7 48.4 535.2 46.4 513.2 51.2C491.2 56.0 484.2 57.4 452.2 66.2C420.2 74.9 402.9 79.9 385.1 86.1C367.3 92.3 381.9 89.9 381.0 91.0C395.8 88.2 401.4 86.4 448.2 78.2C495.0 70.0 520.3 65.5 568.2 58.2C616.1 50.8 605.5 59.0 639.8 48.8C674.1 38.6 679.9 27.9 705.4 17.4C730.8 6.8 732.4 9.4 741.6 6.6C750.9 3.9 739.8 6.5 742.4 6.4ZM742.1 14.3C733.8 16.9 727.6 17.4 709.7 24.7C691.7 32.0 681.5 37.8 670.3 43.3C659.2 48.9 666.2 46.2 665.0 47.0C674.7 46.2 693.2 47.2 709.3 43.3C725.5 39.5 721.2 36.9 729.6 31.6C738.1 26.3 739.3 25.8 743.1 22.1C747.0 18.5 744.5 18.2 744.9 17.1C744.5 16.4 743.3 14.9 742.9 14.3C742.7 14.3 750.4 11.7 742.1 14.3ZM409.0 27.0C405.3 29.9 407.8 25.5 392.3 40.3C376.8 55.0 358.3 74.3 347.0 86.0C335.7 97.7 347.0 86.8 347.0 87.0C347.6 87.0 346.1 87.6 349.8 86.8C353.5 86.0 355.4 85.9 361.8 83.8C368.3 81.8 366.5 88.3 375.7 78.7C384.9 69.2 390.3 58.3 398.6 45.6C406.9 32.9 406.4 32.7 409.0 28.0C411.6 23.3 409.0 27.2 409.0 27.0ZM684.2 53.2C674.0 54.2 660.2 53.0 644.2 57.2C628.1 61.4 625.3 67.2 620.0 70.0C620.2 70.2 620.8 70.8 621.0 71.0C631.9 68.5 653.9 63.9 670.6 59.6C687.4 55.4 684.2 55.2 688.0 54.0C688.0 53.8 688.0 53.2 688.0 53.0C687.4 53.0 686.0 53.0 685.1 53.1C684.1 53.1 694.4 52.2 684.2 53.2ZM612.2 60.2C564.0 68.2 479.1 81.9 420.2 92.2C361.2 102.5 388.7 98.2 376.4 101.4C364.1 104.6 372.2 104.2 371.0 105.0C371.0 105.2 371.0 105.8 371.0 106.0C371.6 106.0 362.8 108.0 373.8 105.8C384.9 103.6 395.6 100.8 415.2 97.2C434.8 93.5 426.8 94.3 452.2 91.2C477.6 88.1 482.3 88.8 516.9 84.9C551.6 81.1 565.3 81.8 590.8 75.8C616.3 69.8 612.8 64.3 619.0 61.0C619.0 60.8 619.0 60.2 619.0 60.0C617.7 60.0 614.8 60.0 613.1 60.1C611.4 60.1 660.4 52.2 612.2 60.2ZM364.2 92.2C356.3 94.3 341.9 98.0 333.4 100.4C324.9 102.8 330.7 101.6 330.0 102.0C330.2 102.2 330.8 102.8 331.0 103.0C337.7 101.4 353.1 97.8 361.6 95.6C370.1 93.4 364.0 95.0 365.1 94.1C366.2 93.2 365.8 92.5 366.0 92.0C365.8 92.0 365.4 92.1 365.0 92.2C364.5 92.2 372.1 90.2 364.2 92.2ZM356.0 106.0C347.5 108.1 329.4 111.4 317.4 115.4C305.4 119.4 310.1 120.5 308.0 122.0C308.2 122.2 308.8 122.8 309.0 123.0C317.9 120.5 338.6 114.8 349.6 111.6C360.7 108.4 351.6 111.3 353.2 110.2C354.8 109.0 355.3 108.0 356.0 107.0C356.7 106.0 356.0 106.2 356.0 106.0ZM287.2 122.2C273.5 125.3 247.6 130.6 233.4 134.4C219.3 138.3 232.4 133.7 230.7 137.7C228.9 141.7 227.6 146.1 226.4 150.4C225.2 154.7 226.1 154.0 226.0 155.0C226.2 155.0 215.3 159.8 227.0 155.0C238.7 150.2 257.2 144.0 273.0 136.0C288.7 128.0 286.3 125.9 290.0 123.0C290.0 122.8 290.0 122.2 290.0 122.0C289.6 122.0 288.7 122.0 288.0 122.1C287.3 122.1 300.8 119.1 287.2 122.2ZM341.2 123.2C333.9 125.2 327.2 126.5 313.1 131.1C299.0 135.7 304.6 131.1 284.7 141.7C264.8 152.3 249.3 165.1 233.6 173.6C218.0 182.2 227.2 176.3 222.1 175.9C216.9 175.5 215.0 172.9 213.0 172.0C202.1 178.2 187.2 185.2 163.4 200.4C139.6 215.6 137.6 217.6 117.8 232.8C98.0 248.0 97.8 249.3 84.3 261.3C70.8 273.3 73.1 270.9 63.8 280.8C54.4 290.6 55.6 289.4 46.8 300.8C38.0 312.2 34.5 316.7 28.4 326.4C22.3 336.0 24.1 332.8 22.4 339.4C20.6 345.9 21.2 348.5 21.4 352.6C21.6 356.7 22.0 354.5 23.3 355.7C24.5 357.0 22.7 357.0 26.4 357.6C30.1 358.2 26.9 359.4 37.9 357.9C49.0 356.4 54.5 356.0 70.6 351.6C86.7 347.2 83.3 349.6 102.3 340.3C121.3 331.1 128.9 325.6 146.6 314.6C164.3 303.6 152.7 312.4 173.2 296.2C193.7 280.0 204.0 272.2 228.7 249.7C253.5 227.2 247.1 233.1 272.2 206.2C297.4 179.4 311.3 162.8 329.2 142.2C347.1 121.6 340.3 128.8 344.0 124.0C347.7 119.2 344.0 123.2 344.0 123.0C343.6 123.0 342.7 123.0 342.0 123.1C341.3 123.1 348.4 121.2 341.2 123.2Z" />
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
