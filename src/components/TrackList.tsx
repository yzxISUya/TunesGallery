import React from 'react';
import { ArtistProfile, Track } from '../data/tracks';
import { ThemeMode } from './BasReliefCanvas';

interface TrackListProps {
  artist: ArtistProfile;
  tracks: Track[];
  currentTrack: Track;
  isPlaying: boolean;
  themeMode: ThemeMode;
  onSelectTrack: (track: Track) => void;
}

export const TrackList: React.FC<TrackListProps> = ({
  artist,
  tracks,
  currentTrack,
  isPlaying,
  themeMode,
  onSelectTrack,
}) => {
  const isLight = themeMode === 'alabaster';
  const primaryText = isLight ? 'text-[#141414]' : 'text-[#f2efe9]';
  const secondaryText = isLight ? 'text-[#141414]/68' : 'text-[#eae6df]/68';
  const mutedText = isLight ? 'text-[#141414]/45' : 'text-[#eae6df]/42';

  const interludeIndex = Math.max(1, Math.floor(tracks.length / 2) - 1);

  return (
    <section id="collection-section" className="relative z-10 w-full px-6 md:px-16 lg:px-24 pb-48">
      {/* Editorial Intro Statement (mirrors Immersive Garden's "Our approach" centered serif block) */}
      <div className="max-w-4xl mx-auto text-center py-36 md:py-48">
        <p className={`font-serif-display text-lg md:text-xl mb-6 ${secondaryText}`}>
          {artist.roman}. {artist.name} · {artist.englishName} Anthology
        </p>
        <h2
          className={`font-serif-display text-3xl sm:text-5xl md:text-[3.35rem] font-normal leading-[1.16] tracking-[-0.01em] ${primaryText}`}
        >
          {artist.anthologyHeadline}
        </h2>
      </div>

      {/* Asymmetric Gallery Stream (Mirrors Immersive Garden's 12-column staggered project blocks) */}
      <div className="max-w-[1380px] mx-auto space-y-40 md:space-y-56">
        {tracks.map((track, idx) => {
          const isCurrent = currentTrack.id === track.id;
          const isActivePlaying = isCurrent && isPlaying;
          const layoutMode = track.layout;

          return (
            <article
              key={track.id}
              id={track.id}
              className="group relative grid grid-cols-1 md:grid-cols-12 gap-y-10 md:gap-x-10 items-center"
            >
              {/* 1. CENTER-WIDE SHOWCASE (Like IG Showreel & Featured Works) */}
              {layoutMode === 'center-wide' && (
                <>
                  <div className="md:col-start-3 md:col-span-8">
                    <ArtworkFrame
                      track={track}
                      isCurrent={isCurrent}
                      isActivePlaying={isActivePlaying}
                      onSelect={() => onSelectTrack(track)}
                      aspectClass="aspect-[16/10]"
                      isLight={isLight}
                    />
                    <div className="mt-8 flex flex-col md:flex-row md:items-start justify-between gap-6">
                      <div>
                        <div className={`font-serif-display text-3xl md:text-5xl font-normal tracking-tight ${primaryText}`}>
                          <span className="italic mr-3 opacity-60">{track.index}.</span>
                          {track.title}
                          <span className={`block sm:inline sm:ml-4 text-lg md:text-2xl italic ${mutedText}`}>
                            {track.englishTitle}
                          </span>
                        </div>
                        <p className={`mt-2 text-xs tracking-[0.14em] uppercase ${mutedText}`}>
                          {track.year} · {track.artist} · 《{track.album}》 · 词 {track.lyricist} / 曲 {track.composer}
                        </p>
                      </div>
                      <p className={`text-sm leading-relaxed max-w-md ${secondaryText}`}>
                        {track.commentary}
                      </p>
                    </div>
                  </div>
                </>
              )}

              {/* 2. RIGHT-LARGE ASYMMETRIC (Text on Left / Relief breathing room, Artwork on Right) */}
              {(layoutMode === 'right-large' || layoutMode === 'right-portrait') && (
                <>
                  <div className="md:col-start-2 md:col-span-4 order-2 md:order-1 flex flex-col justify-center">
                    <span className={`font-serif-display italic text-2xl md:text-3xl mb-3 ${mutedText}`}>
                      {track.index} — {track.year}
                    </span>
                    <h3
                      onClick={() => onSelectTrack(track)}
                      className={`font-serif-display text-4xl md:text-5xl font-normal tracking-tight cursor-pointer transition-opacity hover:opacity-75 ${primaryText}`}
                    >
                      {track.title}
                    </h3>
                    <p className={`font-serif-display italic text-lg mt-1 ${mutedText}`}>
                      {track.englishTitle}
                    </p>

                    <blockquote
                      className={`mt-6 pl-4 border-l ${
                        isLight ? 'border-[#141414]/25' : 'border-[#eae6df]/25'
                      } font-serif-display text-base md:text-lg leading-relaxed ${primaryText} opacity-90`}
                    >
                      “{track.lyricExcerpt}”
                    </blockquote>

                    <p className={`mt-5 text-[13.5px] leading-relaxed ${secondaryText}`}>
                      {track.commentary}
                    </p>

                    <div className={`mt-6 text-[11px] tracking-[0.16em] uppercase ${mutedText}`}>
                      {track.artist} · 《{track.album}》 · 词：{track.lyricist} · 曲：{track.composer} · {track.duration}
                    </div>
                  </div>

                  <div
                    className={`${
                      layoutMode === 'right-portrait'
                        ? 'md:col-start-7 md:col-span-5'
                        : 'md:col-start-6 md:col-span-7'
                    } order-1 md:order-2`}
                  >
                    <ArtworkFrame
                      track={track}
                      isCurrent={isCurrent}
                      isActivePlaying={isActivePlaying}
                      onSelect={() => onSelectTrack(track)}
                      aspectClass={layoutMode === 'right-portrait' ? 'aspect-[5/4]' : 'aspect-[16/10]'}
                      isLight={isLight}
                    />
                  </div>
                </>
              )}

              {/* 3. LEFT-LARGE / LEFT-OFFSET ASYMMETRIC (Artwork on Left, Editorial Caption on Right) */}
              {(layoutMode === 'left-large' || layoutMode === 'left-offset') && (
                <>
                  <div
                    className={
                      layoutMode === 'left-offset'
                        ? 'md:col-start-2 md:col-span-6'
                        : 'md:col-start-1 md:col-span-7'
                    }
                  >
                    <ArtworkFrame
                      track={track}
                      isCurrent={isCurrent}
                      isActivePlaying={isActivePlaying}
                      onSelect={() => onSelectTrack(track)}
                      aspectClass="aspect-[16/10]"
                      isLight={isLight}
                    />
                    <div className="mt-5">
                      <h3
                        onClick={() => onSelectTrack(track)}
                        className={`font-serif-display text-3xl md:text-5xl font-normal tracking-tight cursor-pointer ${primaryText}`}
                      >
                        <span className="italic mr-3 opacity-60">{track.index}.</span>
                        {track.title}{' '}
                        <span className={`text-xl md:text-2xl italic ml-2 ${mutedText}`}>
                          — {track.englishTitle}
                        </span>
                      </h3>
                    </div>
                  </div>

                  <div className="md:col-start-9 md:col-span-4 flex flex-col justify-center">
                    <blockquote
                      className={`font-serif-display text-lg md:text-xl leading-relaxed mb-5 ${primaryText}`}
                    >
                      “{track.lyricExcerpt}”
                    </blockquote>
                    <p className={`text-[13.5px] leading-relaxed ${secondaryText}`}>
                      {track.commentary}
                    </p>
                    <div className={`mt-6 text-[11px] tracking-[0.16em] uppercase ${mutedText}`}>
                      {track.year} · {track.artist} · 《{track.album}》 · 词 {track.lyricist} / 曲 {track.composer}
                    </div>
                  </div>
                </>
              )}

              {/* Interlude Poetic Quote midway through the artist's anthology */}
              {idx === interludeIndex && (
                <div className="md:col-span-12 pt-28 pb-12 text-center max-w-3xl mx-auto">
                  <p className={`text-xs tracking-[0.28em] uppercase mb-4 ${mutedText}`}>
                    INTERLUDE · 岁月回响
                  </p>
                  <p className={`font-serif-display text-2xl md:text-4xl italic leading-relaxed ${primaryText}`}>
                    {artist.interludeQuote}
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};

interface ArtworkFrameProps {
  track: Track;
  isCurrent: boolean;
  isActivePlaying: boolean;
  onSelect: () => void;
  aspectClass: string;
  isLight: boolean;
}

const ArtworkFrame: React.FC<ArtworkFrameProps> = ({
  track,
  isCurrent,
  isActivePlaying,
  onSelect,
  aspectClass,
  isLight,
}) => {
  return (
    <div
      onClick={onSelect}
      className={`group/art relative w-full ${aspectClass} overflow-hidden cursor-pointer transition-transform duration-1000 ease-out hover:scale-[1.012] ${
        isLight ? 'bg-[#d8d5ce]' : 'bg-[#141416]'
      } ${
        isCurrent
          ? isLight
            ? 'ring-1 ring-[#141414]/35 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.22)]'
            : 'ring-1 ring-[#e2cfb0]/50 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.65)]'
          : isLight
            ? 'shadow-[0_20px_50px_-20px_rgba(0,0,0,0.14)]'
            : 'shadow-[0_20px_50px_-20px_rgba(0,0,0,0.45)]'
      }`}
    >
      <img
        src={track.coverUrl}
        alt={track.title}
        loading="lazy"
        decoding="async"
        className={`w-full h-full object-cover transition-transform duration-[1400ms] ease-out ${
          isActivePlaying ? 'scale-105' : 'group-hover/art:scale-105'
        }`}
      />

      {/* Minimalist Immersive Garden style "Play" / "Discover" text trigger inside canvas */}
      <div className="absolute inset-0 bg-black/15 group-hover/art:bg-black/30 transition-colors duration-500 flex items-center justify-center">
        <div className="flex items-center gap-3 px-5 py-2.5">
          {isActivePlaying ? (
            <div className="flex items-center gap-3">
              <div className="flex items-end gap-[3px] h-3.5">
                <span className="w-[1.5px] h-full bg-[#f5efe6] eq-bar-1" />
                <span className="w-[1.5px] h-full bg-[#f5efe6] eq-bar-2" />
                <span className="w-[1.5px] h-full bg-[#f5efe6] eq-bar-3" />
                <span className="w-[1.5px] h-full bg-[#f5efe6] eq-bar-4" />
              </div>
              <span className="text-[12px] tracking-[0.12em] text-white font-normal">
                Playing — Pause
              </span>
            </div>
          ) : (
            <span className="text-[12.5px] tracking-[0.08em] text-white/90 group-hover/art:text-white transition-all duration-300 group-hover/art:tracking-[0.16em]">
              {isCurrent ? 'Resume' : 'Play'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
