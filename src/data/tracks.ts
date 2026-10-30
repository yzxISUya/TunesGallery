export interface Track {
  id: string;
  artistId: 'eason' | 'kay';
  index: string;
  number: string;
  title: string;
  englishTitle: string;
  artist: string;
  lyricist: string;
  composer: string;
  album: string;
  duration: string;
  year: string;
  coverUrl: string;
  audioSrc: string;
  commentary: string;
  lyricExcerpt: string;
  reliefMotif: 'fuji' | 'clockwork' | 'silk' | 'eclipse' | 'echo';
  layout: 'center-wide' | 'right-large' | 'left-large' | 'right-portrait' | 'left-offset';
}

export interface ArtistProfile {
  id: 'eason' | 'kay';
  roman: string;
  name: string;
  englishName: string;
  shortBrand: string;
  portraitUrl: string;
  eraSpan: string;
  baselineSubtitle: string;
  heroStatement: string;
  anthologyHeadline: string;
  interludeQuote: string;
  hotspots: Array<[number, number]>;
  tracks: Track[];
}

/**
 * Generates atmospheric, gallery-grade editorial artwork (inspired by Immersive Garden's LV / Cartier / David Whyte stills)
 */
function createEditorialArtwork(
  variant: number,
  roman: string,
  title: string,
  english: string,
  year: string
): string {
  const artworks: Record<number, string> = {
    // 1. 富士山下 - Misty cold mountain horizon & pale moon over volcanic ash
    1: `
      <defs>
        <linearGradient id="g1" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#2c353d" />
          <stop offset="48%" stop-color="#58646d" />
          <stop offset="78%" stop-color="#1b2024" />
          <stop offset="100%" stop-color="#0d0f11" />
        </linearGradient>
        <radialGradient id="sun1" cx="50%" cy="32%" r="38%">
          <stop offset="0%" stop-color="#f2ece1" stop-opacity="0.75" />
          <stop offset="40%" stop-color="#d5cbb8" stop-opacity="0.25" />
          <stop offset="100%" stop-color="#58646d" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g1)" />
      <rect width="900" height="580" fill="url(#sun1)" />
      <circle cx="450" cy="185" r="46" fill="#efe9de" opacity="0.82" />
      <path d="M 60 470 Q 310 380 412 238 L 488 238 Q 590 380 840 470 Z" fill="#181d21" />
      <path d="M 412 238 L 488 238 L 522 292 L 495 280 L 472 308 L 450 278 L 426 305 L 398 278 L 378 292 Z" fill="#dcd8cf" opacity="0.78" />
      <rect y="395" width="900" height="85" fill="#c7c4bc" opacity="0.12" />
      <rect y="435" width="900" height="145" fill="#0d0f11" opacity="0.85" />
    `,
    // 2. 陀飞轮 - Golden tourbillon escapement & celestial astrolabe in warm chiaroscuro
    2: `
      <defs>
        <radialGradient id="g2" cx="52%" cy="48%" r="65%">
          <stop offset="0%" stop-color="#473828" />
          <stop offset="55%" stop-color="#1e1812" />
          <stop offset="100%" stop-color="#0b0908" />
        </radialGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g2)" />
      <g transform="translate(450, 290)" stroke="#d9be94" fill="none">
        <circle r="195" stroke-width="0.8" opacity="0.35" />
        <circle r="165" stroke-width="1.5" stroke-dasharray="2 8" opacity="0.55" />
        <circle r="128" stroke-width="1.2" opacity="0.65" />
        <circle r="82" stroke-width="2.2" opacity="0.8" />
        <circle r="28" stroke-width="1.5" fill="#d9be94" fill-opacity="0.15" />
        <line x1="-220" y1="0" x2="220" y2="0" stroke-width="0.6" opacity="0.4" />
        <line x1="0" y1="-220" x2="0" y2="220" stroke-width="0.6" opacity="0.4" />
        <path d="M -95 -55 L 95 55 M -95 55 L 95 -55" stroke-width="0.7" opacity="0.35" />
      </g>
    `,
    // 3. 浮夸 - Dramatic stage spotlight piercing dark crimson/obsidian velvet curtain
    3: `
      <defs>
        <linearGradient id="g3" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#1a1215" />
          <stop offset="50%" stop-color="#382328" />
          <stop offset="100%" stop-color="#0c090a" />
        </linearGradient>
        <linearGradient id="beam3" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stop-color="#f5ead8" stop-opacity="0.75" />
          <stop offset="65%" stop-color="#c9a882" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#0c090a" stop-opacity="0" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g3)" />
      <polygon points="450,0 240,580 660,580" fill="url(#beam3)" />
      <ellipse cx="450" cy="495" rx="165" ry="26" fill="#e8dac5" opacity="0.25" />
      <circle cx="450" cy="310" r="56" fill="none" stroke="#f0e6d8" stroke-width="1.2" opacity="0.6" />
    `,
    // 4. 一丝不挂 - Sculpted Carrara marble drapery & silver silk threads
    4: `
      <defs>
        <linearGradient id="g4" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#dcd9d2" />
          <stop offset="52%" stop-color="#8c8881" />
          <stop offset="100%" stop-color="#262523" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g4)" />
      <g fill="none" stroke="#f7f5f0" opacity="0.65">
        <path d="M -50 180 C 220 340, 520 60, 950 260" stroke-width="2.2" />
        <path d="M -50 230 C 240 380, 540 110, 950 310" stroke-width="1.4" />
        <path d="M -50 280 C 260 420, 560 160, 950 360" stroke-width="0.9" />
        <path d="M -50 340 C 280 460, 580 220, 950 410" stroke-width="1.6" />
        <path d="M 180 -20 C 340 220, 260 420, 490 600" stroke-width="0.8" opacity="0.45" />
      </g>
    `,
    // 5. 最佳损友 - Architectural brutalist colonnade & two diverging light paths
    5: `
      <defs>
        <linearGradient id="g5" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#18191b" />
          <stop offset="48%" stop-color="#3b3e42" />
          <stop offset="52%" stop-color="#141517" />
          <stop offset="100%" stop-color="#282a2e" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g5)" />
      <rect x="210" y="70" width="160" height="440" fill="#dcd8d0" opacity="0.16" />
      <rect x="530" y="70" width="160" height="440" fill="#dcd8d0" opacity="0.08" />
      <line x1="450" y1="40" x2="450" y2="540" stroke="#e6dfd3" stroke-width="1" opacity="0.4" />
    `,
    // 6. K歌之王 - Warm vintage concert hall & golden acoustic waves
    6: `
      <defs>
        <radialGradient id="g6" cx="50%" cy="60%" r="65%">
          <stop offset="0%" stop-color="#5e4632" />
          <stop offset="55%" stop-color="#241b15" />
          <stop offset="100%" stop-color="#0d0a08" />
        </radialGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g6)" />
      <g transform="translate(450, 320)" fill="none" stroke="#e6cca3">
        <path d="M -260 0 A 260 260 0 0 1 260 0" stroke-width="1.2" opacity="0.35" />
        <path d="M -190 0 A 190 190 0 0 1 190 0" stroke-width="1.5" opacity="0.5" />
        <path d="M -120 0 A 120 120 0 0 1 120 0" stroke-width="2" opacity="0.7" />
        <circle cx="0" cy="-15" r="24" fill="#f2e2c4" opacity="0.85" />
      </g>
    `,
    // 7. Shall We Talk - Morning light through Venetian blinds onto a quiet table
    7: `
      <defs>
        <linearGradient id="g7" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#4f5652" />
          <stop offset="60%" stop-color="#282c2a" />
          <stop offset="100%" stop-color="#121413" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g7)" />
      <g fill="#eae6dc" opacity="0.22" transform="skewX(-22)">
        <rect x="280" y="90" width="460" height="24" />
        <rect x="280" y="142" width="460" height="24" />
        <rect x="280" y="194" width="460" height="24" />
        <rect x="280" y="246" width="460" height="24" />
        <rect x="280" y="298" width="460" height="24" />
        <rect x="280" y="350" width="460" height="24" />
        <rect x="280" y="402" width="460" height="24" />
      </g>
    `,
    // 8. 十年 - Monochrome chiaroscuro study in Black, White & Ash Grey
    8: `
      <defs>
        <linearGradient id="g8" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#121212" />
          <stop offset="50%" stop-color="#787878" />
          <stop offset="100%" stop-color="#dad8d4" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g8)" />
      <circle cx="450" cy="290" r="135" fill="#171717" opacity="0.88" />
      <circle cx="485" cy="290" r="115" fill="#e6e4e0" opacity="0.82" />
    `,
    // 9. 无条件 - Ethereal golden cloudscape above a tranquil sea
    9: `
      <defs>
        <linearGradient id="g9" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#7b8fa6" />
          <stop offset="45%" stop-color="#dfcbb5" />
          <stop offset="80%" stop-color="#9e8779" />
          <stop offset="100%" stop-color="#3d3531" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g9)" />
      <circle cx="450" cy="265" r="88" fill="none" stroke="#4a3928" stroke-width="4.5" opacity="0.65" />
      <circle cx="450" cy="265" r="85" fill="none" stroke="#f7ebd9" stroke-width="1.5" opacity="0.85" />
      <ellipse cx="280" cy="430" rx="340" ry="95" fill="#cbb7a8" opacity="0.45" />
      <ellipse cx="640" cy="450" rx="360" ry="110" fill="#8f796d" opacity="0.5" />
    `,
    // 10. 零下几分钟 - Frosted Nordic glass & sub-zero silver crystal geometry
    10: `
      <defs>
        <linearGradient id="g10" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#3a4652" />
          <stop offset="50%" stop-color="#1e262e" />
          <stop offset="100%" stop-color="#0d1115" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g10)" />
      <g transform="translate(450,290)" stroke="#d0dde8" fill="none" opacity="0.6">
        <polygon points="0,-165 143,-82 143,82 0,165 -143,82 -143,-82" stroke-width="1.2" />
        <polygon points="0,-110 95,-55 95,55 0,110 -95,55 -95,-55" stroke-width="0.8" />
        <line x1="0" y1="-165" x2="0" y2="165" stroke-width="0.6" />
        <line x1="-143" y1="-82" x2="143" y2="82" stroke-width="0.6" />
        <line x1="-143" y1="82" x2="143" y2="-82" stroke-width="0.6" />
      </g>
    `,
    // 11. 喜帖街 (Kay Tse) - Fading crimson & gold-leaf wedding invitations drifting over demolished stone arches
    11: `
      <defs>
        <linearGradient id="g11" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#2e1816" />
          <stop offset="48%" stop-color="#4d2922" />
          <stop offset="100%" stop-color="#140c0b" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g11)" />
      <g transform="translate(450, 285)" stroke="#e6c387" fill="none">
        <rect x="-110" y="-150" width="220" height="300" stroke-width="1.2" opacity="0.55" />
        <rect x="-92" y="-132" width="184" height="264" stroke-width="0.6" opacity="0.35" />
        <circle cx="0" cy="0" r="56" stroke-width="1.5" opacity="0.75" />
        <path d="M -40 0 L 40 0 M 0 -40 L 0 40" stroke-width="1" opacity="0.5" />
        <path d="M -180 110 Q -40 30 190 -90" stroke="#f5e3c4" stroke-width="0.9" opacity="0.4" />
      </g>
    `,
    // 12. 钟无艳 (Kay Tse) - Half-illuminated porcelain mask & asymmetrical crimson shadow
    12: `
      <defs>
        <linearGradient id="g12" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#cfc9be" />
          <stop offset="49.5%" stop-color="#a8a093" />
          <stop offset="50.5%" stop-color="#241517" />
          <stop offset="100%" stop-color="#120b0c" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g12)" />
      <circle cx="450" cy="285" r="142" fill="none" stroke="#e8dfd1" stroke-width="1.4" opacity="0.65" />
      <path d="M 450 143 A 142 142 0 0 1 592 285 L 450 285 Z" fill="#6b282c" opacity="0.55" />
      <circle cx="450" cy="285" r="48" fill="none" stroke="#d4b88c" stroke-width="1" opacity="0.8" />
    `,
    // 13. 罗生门 (Kay Tse & Juno Mak) - Ten-year mist, frosted glass & a phantom rose in Reykjavik twilight
    13: `
      <defs>
        <radialGradient id="g13" cx="50%" cy="45%" r="70%">
          <stop offset="0%" stop-color="#404c59" />
          <stop offset="52%" stop-color="#1e252d" />
          <stop offset="100%" stop-color="#0c0f13" />
        </radialGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g13)" />
      <g transform="translate(450, 280)" fill="none" stroke="#dce4ec">
        <circle cx="-48" cy="0" r="115" stroke-width="1.1" opacity="0.45" />
        <circle cx="48" cy="0" r="115" stroke-width="1.1" opacity="0.45" />
        <circle cx="0" cy="0" r="42" stroke="#e6b8c0" stroke-width="1.6" opacity="0.75" />
        <line x1="-260" y1="0" x2="260" y2="0" stroke-width="0.6" opacity="0.25" />
      </g>
    `,
    // 14. 祝英台 (Kay Tse) - Classical folding fan & twin symmetrical butterfly wings in jade and gold
    14: `
      <defs>
        <linearGradient id="g14" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#1d2b28" />
          <stop offset="55%" stop-color="#2c3e3a" />
          <stop offset="100%" stop-color="#0e1614" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g14)" />
      <g transform="translate(450, 350)" stroke="#dfcca8" fill="none">
        <path d="M -210 -60 A 220 220 0 0 1 210 -60 L 0 0 Z" stroke-width="1.3" opacity="0.65" />
        <path d="M -160 -45 A 168 168 0 0 1 160 -45" stroke-width="0.8" opacity="0.4" />
        <line x1="0" y1="0" x2="-140" y2="-165" stroke-width="0.7" opacity="0.4" />
        <line x1="0" y1="0" x2="-70" y2="-205" stroke-width="0.7" opacity="0.4" />
        <line x1="0" y1="0" x2="0" y2="-220" stroke-width="0.9" opacity="0.55" />
        <line x1="0" y1="0" x2="70" y2="-205" stroke-width="0.7" opacity="0.4" />
        <line x1="0" y1="0" x2="140" y2="-165" stroke-width="0.7" opacity="0.4" />
      </g>
    `,
    // 15. 3/8 (Kay Tse) - Warm amber apartment window light & architectural proportion lines (3:8)
    15: `
      <defs>
        <linearGradient id="g15" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#362e27" />
          <stop offset="58%" stop-color="#695747" />
          <stop offset="100%" stop-color="#191512" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g15)" />
      <g stroke="#f0dfc5" fill="none">
        <rect x="260" y="95" width="380" height="360" stroke-width="1.2" opacity="0.55" />
        <line x1="402" y1="95" x2="402" y2="455" stroke-width="1.2" opacity="0.55" />
        <line x1="260" y1="230" x2="640" y2="230" stroke-width="1.2" opacity="0.55" />
        <rect x="260" y="95" width="142" height="135" fill="#f0dfc5" fill-opacity="0.18" stroke="none" />
      </g>
    `,
  };

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 580" width="900" height="580">
    ${artworks[variant] || artworks[1]}
    <text x="42" y="528" fill="#ffffff" font-family="sans-serif" font-size="13" letter-spacing="1.5" opacity="0.88">${title}  <tspan opacity="0.5">${english}</tspan></text>
    <text x="858" y="528" text-anchor="end" fill="#ffffff" font-family="Georgia, serif" font-size="14" letter-spacing="3" opacity="0.7">${roman} · ${year}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const easonTracks: Track[] = [
  {
    id: 'eason-01',
    artistId: 'eason',
    index: 'I',
    number: '01',
    title: '富士山下',
    englishTitle: 'Sightseeing at Mt. Fuji',
    artist: '陈奕迅 Eason Chan',
    lyricist: '林夕',
    composer: '泽日生',
    album: "What's Going On...?",
    duration: '04:19',
    year: '2006',
    coverUrl: createEditorialArtwork(1, 'I', '富士山下', 'Sightseeing at Mt. Fuji', '2006'),
    audioSrc: '/audio/无损音乐合集 - 002. 陈奕迅-富士山下.mp3',
    lyricExcerpt: '谁都只得那双手，靠拥抱亦难任你拥有；要拥有必先懂失去怎接受。',
    commentary: '林夕以冷冽的雪山意象写尽放手的哲学——喜爱一座富士山，不必将它搬回私室。有些执念唯有在微光掠过石刻之后，才懂得远观的慈悲。',
    reliefMotif: 'fuji',
    layout: 'center-wide',
  },
  {
    id: 'eason-02',
    artistId: 'eason',
    index: 'II',
    number: '02',
    title: '陀飞轮',
    englishTitle: 'Tourbillon',
    artist: '陈奕迅 Eason Chan',
    lyricist: '黄伟文',
    composer: 'Vincent Chow',
    album: 'Time Flies',
    duration: '04:38',
    year: '2010',
    coverUrl: createEditorialArtwork(2, 'II', '陀飞轮', 'Tourbillon', '2010'),
    audioSrc: '/audio/无损音乐合集 - 100. 陈奕迅-陀飞轮.mp3',
    lyricExcerpt: '过去十八岁没戴表，不过有时间；够我没有后顾野性贪玩。',
    commentary: '精密咬合的金属齿轮在暗室里滴答作响。当人类用黄金与蓝宝石去丈量时间，最终却发现灵魂被困在秒针的刻度里。每一次重听，都像拿手电筒照向时间斑驳的浮雕。',
    reliefMotif: 'clockwork',
    layout: 'right-large',
  },
  {
    id: 'eason-03',
    artistId: 'eason',
    index: 'III',
    number: '03',
    title: '浮夸',
    englishTitle: 'Exaggerated',
    artist: '陈奕迅 Eason Chan',
    lyricist: '黄伟文',
    composer: 'C. Y. Kong',
    album: 'U87',
    duration: '04:43',
    year: '2005',
    coverUrl: createEditorialArtwork(3, 'III', '浮夸', 'Exaggerated', '2005'),
    audioSrc: '/audio/无损音乐合集 - 011. 陈奕迅-浮夸.mp3',
    lyricExcerpt: '那年十八，母校舞会，站着如喽啰；那时候我含泪发誓各位必须看到我。',
    commentary: '巴洛克式戏剧张力的巅峰。从最初压抑在阴影里的低语，到尾段划破夜空的嘶喊，如同一尊在极暗剧场中被强光瞬间击穿的石膏像，每一道裂痕都在呐喊存在感。',
    reliefMotif: 'eclipse',
    layout: 'left-large',
  },
  {
    id: 'eason-04',
    artistId: 'eason',
    index: 'IV',
    number: '04',
    title: '一丝不挂',
    englishTitle: 'Unattached',
    artist: '陈奕迅 Eason Chan',
    lyricist: '林夕',
    composer: '泽日生',
    album: 'Time Flies',
    duration: '04:02',
    year: '2010',
    coverUrl: createEditorialArtwork(4, 'IV', '一丝不挂', 'Unattached', '2010'),
    audioSrc: '/audio/无损音乐合集 - 017. 陈奕迅-一丝不挂.mp3',
    lyricExcerpt: '那时青丝，不会用上余生来量度；但我拖着躯壳，发现沿途寻找的快乐，仍系于你肩膊。',
    commentary: '名为“一丝不挂”，实则千丝万缕。泽日生绵长迂回的旋律线，宛如大理石衣褶上最难雕琢的柔滑阴影——以为早已斩断的丝线，原来只要微风一吹，依然牵动整座雕塑。',
    reliefMotif: 'silk',
    layout: 'right-portrait',
  },
  {
    id: 'eason-05',
    artistId: 'eason',
    index: 'V',
    number: '05',
    title: '最佳损友',
    englishTitle: 'Best Frenemy',
    artist: '陈奕迅 Eason Chan',
    lyricist: '黄伟文',
    composer: 'Eric Kwok',
    album: 'Life Continues...',
    duration: '03:54',
    year: '2006',
    coverUrl: createEditorialArtwork(5, 'V', '最佳损友', 'Best Frenemy', '2006'),
    audioSrc: '/audio/无损音乐合集 - 003. 陈奕迅-最佳损友.mp3',
    lyricExcerpt: '明年今日，未见你一年，谁舍得改变，离开你六十年；但愿能认得出你的子女，临别亦听得到你讲再见。',
    commentary: '人生旅途里悄然退场的旧友，像卢浮宫长廊里擦肩而过的雕像——虽不再同行，却永远留在记忆的编年史里。',
    reliefMotif: 'echo',
    layout: 'left-offset',
  },
  {
    id: 'eason-06',
    artistId: 'eason',
    index: 'VI',
    number: '06',
    title: 'K歌之王',
    englishTitle: 'King of Karaoke',
    artist: '陈奕迅 Eason Chan',
    lyricist: '林夕',
    composer: '陈辉阳',
    album: '打得火热',
    duration: '03:42',
    year: '2000',
    coverUrl: createEditorialArtwork(6, 'VI', 'K歌之王', 'King of Karaoke', '2000'),
    audioSrc: '/audio/无损音乐合集 - 013. 陈奕迅-K歌之王.mp3',
    lyricExcerpt: '我唱得不够动人你别皱眉，我愿意和你约定至死；我只想嬉戏唱游到下世纪。',
    commentary: '陈辉阳将古典弦乐的庄重与流行芭乐的苦情熔于一炉。在千禧年的霓虹与喧嚣落幕之后，只剩歌者独自站在空旷舞台中央，把俗世的深情唱成一座孤傲的纪念碑。',
    reliefMotif: 'echo',
    layout: 'right-large',
  },
  {
    id: 'eason-07',
    artistId: 'eason',
    index: 'VII',
    number: '07',
    title: 'Shall We Talk',
    englishTitle: 'Shall We Talk',
    artist: '陈奕迅 Eason Chan',
    lyricist: '林夕',
    composer: '陈辉阳',
    album: 'Shall We Dance? Shall We Talk!',
    duration: '03:47',
    year: '2001',
    coverUrl: createEditorialArtwork(7, 'VII', 'Shall We Talk', 'Shall We Talk', '2001'),
    audioSrc: '/audio/无损音乐合集 - 056. 陈奕迅-Shall We Talk.mp3',
    lyricExcerpt: '陪我讲，陪我讲出我们最后何以生疏；谁怕讲，谁会可悲得过孤独探戈。',
    commentary: '成年人世界里最沉默的隔阂，往往包裹在礼貌的寒暄之中。清澈的吉他分解和弦如同穿过百叶窗的微光，温柔地照亮那些未曾说出口的童年与牵挂。',
    reliefMotif: 'silk',
    layout: 'left-large',
  },
  {
    id: 'eason-08',
    artistId: 'eason',
    index: 'VIII',
    number: '08',
    title: '十年',
    englishTitle: 'Ten Years',
    artist: '陈奕迅 Eason Chan',
    lyricist: '林夕',
    composer: '陈小霞',
    album: '黑白灰',
    duration: '03:25',
    year: '2003',
    coverUrl: createEditorialArtwork(8, 'VIII', '十年', 'Ten Years', '2003'),
    audioSrc: '/audio/无损音乐合集 - 008. 陈奕迅-十年.mp3',
    lyricExcerpt: '十年之后，我们是朋友，还可以问候；只是那种温柔，再也找不到拥抱的理由。',
    commentary: '极简的大提琴铺陈出黑白灰的宿命感。十年是一个刚好能将炙热风化为大理石的跨度——当重逢不再掀起波澜，所有的眼泪都已结晶成温润的石质纹理。',
    reliefMotif: 'clockwork',
    layout: 'right-portrait',
  },
  {
    id: 'eason-09',
    artistId: 'eason',
    index: 'IX',
    number: '09',
    title: '无条件',
    englishTitle: 'Unconditional',
    artist: '陈奕迅 Eason Chan',
    lyricist: '袁两半',
    composer: 'Eric Kwok',
    album: '准备中',
    duration: '03:49',
    year: '2015',
    coverUrl: createEditorialArtwork(9, 'IX', '无条件', 'Unconditional', '2015'),
    audioSrc: '/audio/无损音乐合集 - 094. 陈奕迅-无条件.mp3',
    lyricExcerpt: '当潮流爱新鲜，当旁人爱标签；幸得伴着你我，是窝心的自然。',
    commentary: '褪去了早年间的歇斯底里，多了一份阅尽千帆后的温厚与澄明。哪怕世界不断崩塌与重建，总有一束恒定的微光，在暗夜里无条件地为你勾勒轮廓。',
    reliefMotif: 'fuji',
    layout: 'center-wide',
  },
  {
    id: 'eason-10',
    artistId: 'eason',
    index: 'X',
    number: '10',
    title: '零下几分钟',
    englishTitle: 'Sub-Zero Minutes',
    artist: '陈奕迅 Eason Chan',
    lyricist: '林若宁',
    composer: '蓝奕邦',
    album: '认了吧',
    duration: '04:06',
    year: '2007',
    coverUrl: createEditorialArtwork(10, 'X', '零下几分钟', 'Sub-Zero Minutes', '2007'),
    audioSrc: '/audio/无损音乐合集 - 024. 陈奕迅-零下几分钟.mp3',
    lyricExcerpt: '寒流停在零下几分钟，停在古董表中；凝住你那半秒悸动。',
    commentary: '私人私藏里的冷门遗珠。蓝奕邦微凉而带有爵士迷雾感的曲调，仿佛深夜独自漫步于结霜的古典庭院，呼吸间皆是清冷克制的诗意。',
    reliefMotif: 'eclipse',
    layout: 'left-offset',
  },
];

export const kayTracks: Track[] = [
  {
    id: 'kay-01',
    artistId: 'kay',
    index: 'I',
    number: '01',
    title: '喜帖街',
    englishTitle: 'Wedding Card Street',
    artist: '谢安琪 Kay Tse',
    lyricist: '黄伟文',
    composer: 'Eric Kwok',
    album: 'Binary',
    duration: '03:28',
    year: '2008',
    coverUrl: createEditorialArtwork(11, 'I', '喜帖街', 'Wedding Card Street', '2008'),
    audioSrc: '/audio/涛神气十足 - 谢安琪 - 喜帖街.mp3',
    lyricExcerpt: '忘掉种过的花，重新的出发，放弃理想吧；别再看，尘封的喜帖，你正在要搬家。',
    commentary: '黄伟文借湾仔利东街的清拆，写尽一整个时代的聚散与无常。谢安琪温婉而坚韧的声线，在推土机与旧日金箔喜帖的废墟之上，筑起一座关于释怀与告别的浮雕。',
    reliefMotif: 'silk',
    layout: 'center-wide',
  },
  {
    id: 'kay-02',
    artistId: 'kay',
    index: 'II',
    number: '02',
    title: '钟无艳',
    englishTitle: 'Wu Yen',
    artist: '谢安琪 Kay Tse',
    lyricist: '林夕',
    composer: 'Christopher Chak',
    album: '3/8',
    duration: '04:36',
    year: '2007',
    coverUrl: createEditorialArtwork(12, 'II', '钟无艳', 'Wu Yen', '2007'),
    audioSrc: '/audio/涛神气十足 - 谢安琪 - 钟无艳.mp3',
    lyricExcerpt: '没有得你的允许，我都会爱下去；互相祝福心软之际或者准我吻下去。',
    commentary: '泽日生（Christopher Chak）标志性的连绵长句与林夕极尽卑微却又倔强的词作交织。半边脸在微光下含笑，半边脸隐入冷冽的石刻阴影。',
    reliefMotif: 'eclipse',
    layout: 'right-large',
  },
  {
    id: 'kay-03',
    artistId: 'kay',
    index: 'III',
    number: '03',
    title: '罗生门',
    englishTitle: 'Rashomon',
    artist: '麦浚龙 / 谢安琪',
    lyricist: '黄伟文',
    composer: '伍乐城',
    album: 'Addendum',
    duration: '04:35',
    year: '2015',
    coverUrl: createEditorialArtwork(13, 'III', '罗生门', 'Rashomon', '2015'),
    audioSrc: '/audio/涛神气十足 - 麦浚龙、谢安琪 - 罗生门.mp3',
    lyricExcerpt: '那动人时光，不用常回看；能提取温暖，以后渡严寒，就关起那间房。',
    commentary: '《耿耿于怀》十年后的冰岛终章。男声困在十年前的旧滤镜里独自感动，而谢安琪一开口便如清晨破雾的冷光——原来最深沉的慈悲，是劝执迷者放下那朵从未盛开的玫瑰。',
    reliefMotif: 'fuji',
    layout: 'left-large',
  },
  {
    id: 'kay-04',
    artistId: 'kay',
    index: 'IV',
    number: '04',
    title: '祝英台',
    englishTitle: 'Butterfly Lovers',
    artist: '谢安琪 Kay Tse',
    lyricist: '周博贤',
    composer: 'Cousin Fung',
    album: 'Yelling',
    duration: '04:08',
    year: '2009',
    coverUrl: createEditorialArtwork(14, 'IV', '祝英台', 'Butterfly Lovers', '2009'),
    audioSrc: '/audio/涛神气十足 - 谢安琪 - 祝英台.mp3',
    lyricExcerpt: '倘梁山伯知道真相，定会惊叹英台刚强；不再单向待嫁的痴想，能独当一面振翅高翔。',
    commentary: '周博贤将古典戏曲意象重塑为现代女性的独立宣言。折扇轻合之间，祝英台不再是依附于化蝶悲剧的符号，而是破壁而出的当代雕塑。',
    reliefMotif: 'echo',
    layout: 'right-portrait',
  },
  {
    id: 'kay-05',
    artistId: 'kay',
    index: 'V',
    number: '05',
    title: '3/8',
    englishTitle: 'Three Eighths',
    artist: '谢安琪 Kay Tse',
    lyricist: '周博贤',
    composer: '周博贤',
    album: '3/8',
    duration: '03:52',
    year: '2007',
    coverUrl: createEditorialArtwork(15, 'V', '3/8', 'Three Eighths', '2007'),
    audioSrc: '/audio/涛神气十足 - 谢安琪 - 3_8.mp3',
    lyricExcerpt: '望向街中，千百扇窗；各自有光，映照着日与夜的跌宕。',
    commentary: '人生行至八分之三的刻度，回望青涩、直面当下。极具人文温度的港乐叙事，像一束掠过城市石墙的暖光，轻轻照亮每个普通人的喜怒哀乐。',
    reliefMotif: 'clockwork',
    layout: 'left-offset',
  },
];

export const artists: ArtistProfile[] = [
  {
    id: 'eason',
    roman: 'I',
    name: '陈奕迅',
    englishName: 'EASON CHAN',
    shortBrand: 'IMMERSIVE GARDEN · EASON',
    portraitUrl: '/images/eason-portrait.jpg',
    eraSpan: '2000 — 2015',
    baselineSubtitle: 'Innovative sonic experiences archive',
    heroStatement:
      'Transcend anything heard or felt before by carving ten timeless melodies of Eason Chan into light and stone.',
    anthologyHeadline:
      'Ten timeless recordings by Eason Chan, preserved in light and carved relief — where every lyric lingers like chisel marks in stone.',
    interludeQuote:
      '“明年今日，未见你一年，谁舍得改变——那些被刻进浮雕的旋律，在每次微光亮起时重新呼吸。”',
    hotspots: [
      [0.51, 0.62], // Eyes & brow bridge
      [0.48, 0.22], // Wristwatch & crossed hands
      [0.46, 0.76], // Left curly hair locks
      [0.57, 0.74], // Right curly hair locks
      [0.51, 0.49], // Smile & cheekbones
      [0.37, 0.36], // Left denim shoulder
      [0.64, 0.36], // Right denim shoulder
      [0.50, 0.35], // Knitted tie & collar
    ],
    tracks: easonTracks,
  },
  {
    id: 'kay',
    roman: 'II',
    name: '谢安琪',
    englishName: 'KAY TSE',
    shortBrand: 'IMMERSIVE GARDEN · KAY TSE',
    portraitUrl: '/images/kaytse-portrait.jpg',
    eraSpan: '2007 — 2015',
    baselineSubtitle: 'Poetic urban fables carved in relief',
    heroStatement:
      'Where city fables and unspoken tenderness are sculpted into eternal relief — five iconic chapters of Kay Tse.',
    anthologyHeadline:
      'Five essential recordings by Kay Tse, capturing the grace of farewells and urban poetry in luminous bas-relief.',
    interludeQuote:
      '“忘掉种过的花，重新的出发——当旧街化作浮雕的纹理，唯有歌声在微光中永不拆迁。”',
    hotspots: [
      [0.53, 0.70], // Kay's eyes & brow
      [0.53, 0.58], // Lips & cheekbones
      [0.55, 0.41], // Jeweled necklace
      [0.41, 0.62], // Flowing left hair waves
      [0.65, 0.56], // Flowing right hair waves
      [0.46, 0.24], // Draped white gown folds
    ],
    tracks: kayTracks,
  },
];

export const tracks: Track[] = easonTracks;
