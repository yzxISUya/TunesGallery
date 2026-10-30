export interface Track {
  id: string;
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
      <!-- Mt Fuji silhouette & snow ridges -->
      <path d="M 60 470 Q 310 380 412 238 L 488 238 Q 590 380 840 470 Z" fill="#181d21" />
      <path d="M 412 238 L 488 238 L 522 292 L 495 280 L 472 308 L 450 278 L 426 305 L 398 278 L 378 292 Z" fill="#dcd8cf" opacity="0.78" />
      <!-- Mist layers -->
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
    // 9. 无条件 - Ethereal golden cloudscape above a tranquil sea (Cartier Above the Clouds vibe)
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
  };

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 580" width="900" height="580">
    ${artworks[variant] || artworks[1]}
    <!-- Subtle editorial frame & typography overlay inside the canvas -->
    <text x="42" y="528" fill="#ffffff" font-family="sans-serif" font-size="13" letter-spacing="1.5" opacity="0.88">${title}  <tspan opacity="0.5">${english}</tspan></text>
    <text x="858" y="528" text-anchor="end" fill="#ffffff" font-family="Georgia, serif" font-size="14" letter-spacing="3" opacity="0.7">${roman} · ${year}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const tracks: Track[] = [
  {
    id: 'track-01',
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
    id: 'track-02',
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
    id: 'track-03',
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
    id: 'track-04',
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
    id: 'track-05',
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
    id: 'track-06',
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
    id: 'track-07',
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
    id: 'track-08',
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
    id: 'track-09',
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
    id: 'track-10',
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
