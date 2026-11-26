export interface Track {
  id: string;
  artistId: 'eason' | 'kay' | 'aga' | 'kojima';
  index: string;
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
  layout: 'center-wide' | 'right-large' | 'left-large' | 'right-portrait' | 'left-offset';
}

export interface ArtistProfile {
  id: 'eason' | 'kay' | 'aga' | 'kojima';
  roman: string;
  name: string;
  englishName: string;
  shortBrand: string;
  portraitUrl: string;
  reliefDir: string;
  eraSpan: string;
  baselineSubtitle: string;
  heroStatement: string;
  anthologyHeadline: string;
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
    // 16. 一 (AGA) - Singular luminous golden meridian piercing a deep cosmic night sky
    16: `
      <defs>
        <radialGradient id="g16" cx="50%" cy="42%" r="68%">
          <stop offset="0%" stop-color="#283040" />
          <stop offset="55%" stop-color="#12161f" />
          <stop offset="100%" stop-color="#080a0e" />
        </radialGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g16)" />
      <g transform="translate(450, 285)" stroke="#ebd5b3" fill="none">
        <circle r="150" stroke-width="0.7" opacity="0.25" />
        <line x1="0" y1="-195" x2="0" y2="195" stroke-width="2.2" opacity="0.88" />
        <circle cx="0" cy="-95" r="5" fill="#f7ebd9" stroke="none" opacity="0.95" />
        <path d="M -180 95 Q 0 65 180 95" stroke-width="0.9" opacity="0.4" />
      </g>
    `,
    // 17. 圆 (AGA) - Concentric golden & champagne orbital rings with a bittersweet crescent gap
    17: `
      <defs>
        <radialGradient id="g17" cx="50%" cy="50%" r="65%">
          <stop offset="0%" stop-color="#42322b" />
          <stop offset="56%" stop-color="#1c1512" />
          <stop offset="100%" stop-color="#0b0807" />
        </radialGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g17)" />
      <g transform="translate(450, 285)" fill="none" stroke="#e8c89e">
        <circle r="158" stroke-width="1.6" stroke-dasharray="860 140" transform="rotate(-35)" opacity="0.82" />
        <circle r="116" stroke-width="1.1" stroke-dasharray="620 110" transform="rotate(145)" opacity="0.58" />
        <circle r="72" stroke-width="1.8" opacity="0.9" />
        <circle r="18" fill="#e8c89e" fill-opacity="0.22" stroke-width="1" opacity="0.75" />
      </g>
    `,
    // 18. 孤雏 (AGA) - Twin warm starlight embers sheltering each other in midnight mist
    18: `
      <defs>
        <linearGradient id="g18" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#16202a" />
          <stop offset="52%" stop-color="#263542" />
          <stop offset="100%" stop-color="#0b1015" />
        </linearGradient>
        <radialGradient id="ember18" cx="50%" cy="48%" r="32%">
          <stop offset="0%" stop-color="#f5d7a8" stop-opacity="0.45" />
          <stop offset="100%" stop-color="#263542" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g18)" />
      <rect width="900" height="580" fill="url(#ember18)" />
      <g transform="translate(450, 280)" stroke="#f2dec0" fill="none">
        <circle cx="-26" cy="8" r="14" fill="#f5e1c3" fill-opacity="0.85" stroke="none" />
        <circle cx="28" cy="-8" r="10" fill="#e8c79b" fill-opacity="0.75" stroke="none" />
        <ellipse cx="0" cy="0" rx="135" ry="68" transform="rotate(-16)" stroke-width="1" opacity="0.45" />
        <ellipse cx="0" cy="0" rx="195" ry="96" transform="rotate(-16)" stroke-width="0.6" opacity="0.25" />
      </g>
    `,
    // 19. 小问题 (AGA) - Velvet R&B burgundy prism & golden vanity mirror geometry
    19: `
      <defs>
        <linearGradient id="g19" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#3b1d26" />
          <stop offset="50%" stop-color="#592c39" />
          <stop offset="100%" stop-color="#170b0f" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g19)" />
      <g transform="translate(450, 285)" stroke="#f0d4b4" fill="none">
        <rect x="-125" y="-155" width="250" height="310" rx="125" stroke-width="1.5" opacity="0.72" />
        <rect x="-105" y="-135" width="210" height="270" rx="105" stroke-width="0.7" opacity="0.38" />
        <line x1="-85" y1="85" x2="95" y2="-95" stroke-width="1.1" opacity="0.55" />
        <circle cx="38" cy="-42" r="22" fill="#f0d4b4" fill-opacity="0.2" stroke-width="1.1" opacity="0.75" />
      </g>
    `,
    // 20. Special One (AGA feat. Eason Chan) - Twin eccentric eclipses & off-grid constellation
    20: `
      <defs>
        <radialGradient id="g20" cx="50%" cy="48%" r="70%">
          <stop offset="0%" stop-color="#332b3d" />
          <stop offset="55%" stop-color="#18141e" />
          <stop offset="100%" stop-color="#09070c" />
        </radialGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g20)" />
      <g transform="translate(450, 285)" fill="none" stroke="#e6cfb2">
        <circle cx="-52" cy="0" r="118" stroke-width="1.3" opacity="0.65" />
        <circle cx="56" cy="-12" r="96" stroke-width="1.3" stroke="#d4a88c" opacity="0.75" />
        <path d="M -210 55 C -90 -95, 90 105, 210 -55" stroke-width="1.1" opacity="0.5" />
        <circle cx="4" cy="-6" r="6" fill="#f7e8d4" stroke="none" opacity="0.9" />
      </g>
    `,
    // 21. Don't Be So Serious (Death Stranding) - Icelandic basalt highland, mossy mist & five floating silhouettes
    21: `
      <defs>
        <linearGradient id="g21" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#4e5859" />
          <stop offset="46%" stop-color="#76817e" />
          <stop offset="76%" stop-color="#1f2523" />
          <stop offset="100%" stop-color="#0d100f" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g21)" />
      <g fill="#161b1b" opacity="0.75">
        <ellipse cx="330" cy="148" rx="2.2" ry="7.5" />
        <ellipse cx="390" cy="134" rx="2.4" ry="8.5" />
        <ellipse cx="450" cy="122" rx="2.8" ry="10" />
        <ellipse cx="510" cy="134" rx="2.4" ry="8.5" />
        <ellipse cx="570" cy="148" rx="2.2" ry="7.5" />
      </g>
      <g stroke="#161b1b" stroke-width="0.6" opacity="0.32">
        <line x1="330" y1="156" x2="330" y2="275" />
        <line x1="390" y1="143" x2="390" y2="268" />
        <line x1="450" y1="132" x2="450" y2="262" />
        <line x1="510" y1="143" x2="510" y2="268" />
        <line x1="570" y1="156" x2="570" y2="275" />
      </g>
      <path d="M 0 430 Q 220 330 430 365 T 900 320 L 900 580 L 0 580 Z" fill="#252e29" />
      <path d="M 0 470 Q 320 395 620 435 T 900 410 L 900 580 L 0 580 Z" fill="#101413" />
      <rect y="355" width="900" height="70" fill="#dce3e0" opacity="0.12" />
    `,
    // 22. I'll Keep Coming (Death Stranding) - Inverted chiral rainbow & ascending black strands above the Seam
    22: `
      <defs>
        <linearGradient id="g22" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#141b24" />
          <stop offset="55%" stop-color="#273442" />
          <stop offset="82%" stop-color="#10151c" />
          <stop offset="100%" stop-color="#07090c" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g22)" />
      <g fill="none" transform="translate(450, 95)">
        <path d="M -310 0 A 340 240 0 0 0 310 0" stroke="#9eb8cc" stroke-width="1.6" opacity="0.55" />
        <path d="M -296 0 A 326 228 0 0 0 296 0" stroke="#dfcba6" stroke-width="1.1" opacity="0.42" />
      </g>
      <g stroke="#d8e2eb" opacity="0.38">
        <line x1="255" y1="60" x2="255" y2="415" stroke-width="0.7" />
        <line x1="365" y1="35" x2="365" y2="415" stroke-width="0.9" />
        <line x1="450" y1="20" x2="450" y2="415" stroke-width="1.3" stroke="#edd8b4" opacity="0.78" />
        <line x1="545" y1="45" x2="545" y2="415" stroke-width="0.8" />
        <line x1="655" y1="70" x2="655" y2="415" stroke-width="0.6" />
      </g>
      <rect y="415" width="900" height="165" fill="#090c10" opacity="0.9" />
      <line x1="120" y1="415" x2="780" y2="415" stroke="#c8d6e3" stroke-width="0.8" opacity="0.45" />
    `,
    // 23. Bones (Death Stranding) - Winding mountain ridge & golden chiralium embers drifting into ash sky
    23: `
      <defs>
        <radialGradient id="g23" cx="50%" cy="44%" r="68%">
          <stop offset="0%" stop-color="#36322d" />
          <stop offset="56%" stop-color="#1b1917" />
          <stop offset="100%" stop-color="#0b0a09" />
        </radialGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g23)" />
      <g transform="translate(450, 275)" fill="none" stroke="#e6c896">
        <ellipse cx="-24" cy="0" rx="112" ry="152" transform="rotate(-18)" stroke-width="1.1" opacity="0.48" />
        <ellipse cx="24" cy="0" rx="112" ry="152" transform="rotate(18)" stroke-width="1.1" opacity="0.48" />
        <path d="M -160 165 Q -30 65 0 -15 T 95 -145" stroke="#f5e4c6" stroke-width="1.5" opacity="0.78" />
        <circle cx="95" cy="-145" r="4.5" fill="#f7e7c8" stroke="none" opacity="0.92" />
        <circle cx="52" cy="-98" r="2.8" fill="#e6c896" stroke="none" opacity="0.72" />
        <circle cx="-12" cy="-36" r="3.2" fill="#e6c896" stroke="none" opacity="0.65" />
        <circle cx="28" cy="-58" r="2.0" fill="#f7e7c8" stroke="none" opacity="0.55" />
      </g>
    `,
    // 24. Patience (Death Stranding) - Silver Timefall rain threads & luminous Chiral Network knot ring
    24: `
      <defs>
        <linearGradient id="g24" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#19232c" />
          <stop offset="52%" stop-color="#263642" />
          <stop offset="100%" stop-color="#0b1014" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g24)" />
      <g stroke="#b8cde0" stroke-width="0.7" opacity="0.24">
        <line x1="190" y1="40" x2="190" y2="510" />
        <line x1="275" y1="20" x2="275" y2="520" />
        <line x1="360" y1="55" x2="360" y2="495" />
        <line x1="540" y1="50" x2="540" y2="495" />
        <line x1="625" y1="25" x2="625" y2="520" />
        <line x1="710" y1="45" x2="710" y2="510" />
      </g>
      <g transform="translate(450, 285)" fill="none">
        <circle r="138" stroke="#9ec4db" stroke-width="1.3" opacity="0.65" />
        <circle r="106" stroke="#9ec4db" stroke-width="0.8" stroke-dasharray="4 8" opacity="0.48" />
        <polygon points="0,-76 66,38 -66,38" stroke="#e8d2ae" stroke-width="1.1" opacity="0.62" />
        <circle r="8" fill="#e8f3fa" opacity="0.88" />
      </g>
    `,
    // 25. Almost Nothing (Death Stranding) - Clearing dawn after the Timefall & upright rainbow of renewal
    25: `
      <defs>
        <linearGradient id="g25" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#2c3844" />
          <stop offset="48%" stop-color="#6e685f" />
          <stop offset="76%" stop-color="#c9b193" />
          <stop offset="100%" stop-color="#1c1917" />
        </linearGradient>
      </defs>
      <rect width="900" height="580" fill="url(#g25)" />
      <g transform="translate(450, 425)" fill="none">
        <path d="M -275 0 A 275 255 0 0 1 275 0" stroke="#f7ebd9" stroke-width="1.8" opacity="0.72" />
        <path d="M -258 0 A 258 238 0 0 1 258 0" stroke="#b5cadb" stroke-width="1.1" opacity="0.48" />
      </g>
      <circle cx="436" cy="392" r="10" fill="#1b1816" opacity="0.9" />
      <circle cx="462" cy="398" r="5.5" fill="#f7e7ce" opacity="0.92" />
      <rect y="425" width="900" height="155" fill="#171514" opacity="0.92" />
      <line x1="140" y1="425" x2="760" y2="425" stroke="#f2dfc4" stroke-width="0.9" opacity="0.55" />
    `,
  };

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 580" width="900" height="580">
    ${artworks[variant] || artworks[1]}
    <text x="42" y="528" fill="#ffffff" font-family="sans-serif" font-size="13" letter-spacing="1.5" opacity="0.88">${title}  <tspan opacity="0.5">${english}</tspan></text>
    <text x="858" y="528" text-anchor="end" fill="#ffffff" font-family="Georgia, serif" font-size="14" letter-spacing="3" opacity="0.7">${roman} · ${year}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg).replace(/'/g, '%27')}`;
}

export const easonTracks: Track[] = [
  {
    id: 'eason-01',
    artistId: 'eason',
    index: 'I',
    title: '富士山下',
    englishTitle: 'Sorrow Is Meaningless',
    artist: '陈奕迅 Eason Chan',
    lyricist: '林夕',
    composer: '泽日生',
    album: "What's Going On...?",
    duration: '04:19',
    year: '2006',
    coverUrl: createEditorialArtwork(1, 'I', '富士山下', 'Sorrow Is Meaningless', '2006'),
    audioSrc: '/audio/无损音乐合集 - 002. 陈奕迅-富士山下.mp3',
    lyricExcerpt: '谁都只得那双手，靠拥抱亦难任你拥有；要拥有必先懂失去怎接受',
    commentary: '真神！第一次爱上还是因为言情小说里提到了这歌',
    layout: 'center-wide',
  },
  {
    id: 'eason-02',
    artistId: 'eason',
    index: 'II',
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
    lyricExcerpt: '秒速 捉得紧了 而皮肤竟偷偷松了',
    commentary: '我现在听都有点心酸，等老了再听我都不敢想',
    layout: 'right-large',
  },
  {
    id: 'eason-03',
    artistId: 'eason',
    index: 'III',
    title: '浮夸',
    englishTitle: 'Exaggerated',
    artist: '陈奕迅 Eason Chan',
    lyricist: '黄伟文',
    composer: 'C. Y. Kong',
    album: 'U87',
    duration: '04:46',
    year: '2005',
    coverUrl: createEditorialArtwork(3, 'III', '浮夸', 'Exaggerated', '2005'),
    audioSrc: '/audio/无损音乐合集 - 011. 陈奕迅-浮夸.mp3',
    lyricExcerpt: '那年十八，母校舞会，站着如喽啰；那时候我含泪发誓各位必须看到我',
    commentary: '还得是陈奕迅来唱',
    layout: 'left-large',
  },
  {
    id: 'eason-04',
    artistId: 'eason',
    index: 'IV',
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
    lyricExcerpt: '那时青丝，不会用上余生来量度；但我拖着躯壳，发现沿途寻找的快乐，仍系于你肩膊',
    commentary: '名为“一丝不挂”，实则千丝万缕，好听，震撼！',
    layout: 'right-portrait',
  },
  {
    id: 'eason-05',
    artistId: 'eason',
    index: 'V',
    title: '最佳损友',
    englishTitle: 'Best Frenemy',
    artist: '陈奕迅 Eason Chan',
    lyricist: '黄伟文',
    composer: 'Eric Kwok',
    album: 'Life Continues...',
    duration: '03:56',
    year: '2006',
    coverUrl: createEditorialArtwork(5, 'V', '最佳损友', 'Best Frenemy', '2006'),
    audioSrc: '/audio/无损音乐合集 - 003. 陈奕迅-最佳损友.mp3',
    lyricExcerpt: '来年陌生的 是昨日 最亲的某某',
    commentary: '神！我非常庆幸自己从小到大各个时期身边都有好朋友，虽然小学的朋友不再联系，但我们终将见面',
    layout: 'left-offset',
  },
  {
    id: 'eason-06',
    artistId: 'eason',
    index: 'VI',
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
    lyricExcerpt: '我唱得不够动人你别皱眉，我愿意和你约定至死；我只想嬉戏唱游到下世纪',
    commentary: '好闷骚的歌，我喜欢',
    layout: 'right-large',
  },
  {
    id: 'eason-07',
    artistId: 'eason',
    index: 'VII',
    title: 'Shall We Talk',
    englishTitle: 'Shall We Talk',
    artist: '陈奕迅 Eason Chan',
    lyricist: '林夕',
    composer: '陈辉阳',
    album: 'Shall We Dance? Shall We Talk!',
    duration: '03:48',
    year: '2001',
    coverUrl: createEditorialArtwork(7, 'VII', 'Shall We Talk', 'Shall We Talk', '2001'),
    audioSrc: '/audio/无损音乐合集 - 056. 陈奕迅-Shall We Talk.mp3',
    lyricExcerpt: '陪我讲，陪我讲出我们最后何以生疏；谁怕讲，谁会可悲得过孤独探戈',
    commentary: '难免有孤独，以后也难免越来越孤独，不过我居然越来越享受孤独',
    layout: 'left-large',
  },
  {
    id: 'eason-08',
    artistId: 'eason',
    index: 'VIII',
    title: '十年',
    englishTitle: 'Ten Years',
    artist: '陈奕迅 Eason Chan',
    lyricist: '林夕',
    composer: '陈小霞',
    album: '黑·白·灰',
    duration: '03:25',
    year: '2003',
    coverUrl: createEditorialArtwork(8, 'VIII', '十年', 'Ten Years', '2003'),
    audioSrc: '/audio/无损音乐合集 - 008. 陈奕迅-十年.mp3',
    lyricExcerpt: '十年之后，我们是朋友，还可以问候；只是那种温柔，再也找不到拥抱的理由。',
    commentary: '小小的老子高中还上台唱过《明年今日》，十年的粤语版',
    layout: 'right-portrait',
  },
  {
    id: 'eason-09',
    artistId: 'eason',
    index: 'IX',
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
    lyricExcerpt: '当潮流爱新鲜，当旁人爱标签；幸得伴着你，我是窝心的自然',
    commentary: '以前每次想哭的时候就会听这首',
    layout: 'center-wide',
  },
  {
    id: 'eason-10',
    artistId: 'eason',
    index: 'X',
    title: '零下几分钟',
    englishTitle: 'Freeze',
    artist: '陈奕迅 Eason Chan',
    lyricist: '易家扬',
    composer: '蓝奕邦',
    album: "C'mon in~",
    duration: '04:17',
    year: '2017',
    coverUrl: createEditorialArtwork(10, 'X', '零下几分钟', 'Freeze', '2017'),
    audioSrc: '/audio/无损音乐合集 - 024. 陈奕迅-零下几分钟.mp3',
    lyricExcerpt: '零下几分钟，把时光暂停了，把找不到路的我给冰冻；这时间地点对于我这游客，只等于寂寞。',
    commentary: '有种克制的好听感',
    layout: 'left-offset',
  },
];

export const kayTracks: Track[] = [
  {
    id: 'kay-01',
    artistId: 'kay',
    index: 'I',
    title: '喜帖街',
    englishTitle: 'Wedding Card Street',
    artist: '谢安琪 Kay Tse',
    lyricist: '黄伟文',
    composer: 'Eric Kwok',
    album: 'Binary',
    duration: '03:43',
    year: '2008',
    coverUrl: createEditorialArtwork(11, 'I', '喜帖街', 'Wedding Card Street', '2008'),
    audioSrc: '/audio/涛神气十足 - 谢安琪 - 喜帖街.mp3',
    lyricExcerpt: '忘掉爱过的他 当初的喜帖金箔 印着那位他',
    commentary: '真神！没有之一！',
    layout: 'center-wide',
  },
  {
    id: 'kay-02',
    artistId: 'kay',
    index: 'II',
    title: '钟无艳',
    englishTitle: 'Wu Yen',
    artist: '谢安琪 Kay Tse',
    lyricist: '林夕',
    composer: 'Christopher Chak',
    album: '3/8',
    duration: '04:42',
    year: '2007',
    coverUrl: createEditorialArtwork(12, 'II', '钟无艳', 'Wu Yen', '2007'),
    audioSrc: '/audio/涛神气十足 - 谢安琪 - 钟无艳.mp3',
    lyricExcerpt: '没有得你的允许，我都会爱下去；互相祝福心软之际或者准我吻下去',
    commentary: '富士山下钟无艳',
    layout: 'right-large',
  },
  {
    id: 'kay-03',
    artistId: 'kay',
    index: 'III',
    title: '罗生门',
    englishTitle: 'Rashomon',
    artist: '麦浚龙 / 谢安琪',
    lyricist: '黄伟文',
    composer: '伍乐城',
    album: 'Addendum',
    duration: '04:41',
    year: '2015',
    coverUrl: createEditorialArtwork(13, 'III', '罗生门', 'Rashomon', '2015'),
    audioSrc: '/audio/涛神气十足 - 麦浚龙、谢安琪 - 罗生门.mp3',
    lyricExcerpt: '那动人时光，不用常回看；能提取温暖，以后渡严寒，就关起那间房',
    commentary: '耿耿于怀罗生门',
    layout: 'left-large',
  },
  {
    id: 'kay-04',
    artistId: 'kay',
    index: 'IV',
    title: '祝英台',
    englishTitle: 'Butterfly Lovers',
    artist: '谢安琪 Kay Tse',
    lyricist: '周博贤',
    composer: 'Cousin Fung',
    album: 'Yelling',
    duration: '04:19',
    year: '2009',
    coverUrl: createEditorialArtwork(14, 'IV', '祝英台', 'Butterfly Lovers', '2009'),
    audioSrc: '/audio/涛神气十足 - 谢安琪 - 祝英台.mp3',
    lyricExcerpt: '为什求觅到所爱，必先要死去活来，乞讨无障碍对待；为什求活到精彩，须将女身卸下来',
    commentary: '越听越好听',
    layout: 'right-portrait',
  },
  {
    id: 'kay-05',
    artistId: 'kay',
    index: 'V',
    title: '3/8',
    englishTitle: 'Three Eighths',
    artist: '谢安琪 Kay Tse',
    lyricist: '黄伟文',
    composer: '周博贤',
    album: '3/8',
    duration: '03:53',
    year: '2007',
    coverUrl: createEditorialArtwork(15, 'V', '3/8', 'Three Eighths', '2007'),
    audioSrc: '/audio/涛神气十足 - 谢安琪 - 3_8.mp3',
    lyricExcerpt: '由这里行过去，行过去，下一区；诚实地，无惧地，随遇地，行过去',
    commentary: '很喜欢这个歌名，因为那年谢安琪 30 岁，而剩下 50 年则写入了这首歌：从容自处、随遇而安',
    layout: 'left-offset',
  },
];

export const agaTracks: Track[] = [
  {
    id: 'aga-01',
    artistId: 'aga',
    index: 'I',
    title: '一',
    englishTitle: 'One',
    artist: 'AGA 江海迦',
    lyricist: '林若宁',
    composer: 'AGA 江海迦',
    album: 'One',
    duration: '04:37',
    year: '2014',
    coverUrl: createEditorialArtwork(16, 'I', '一', 'One', '2014'),
    audioSrc: '/audio/涛神气十足 - AGA 江海迦 - 一.mp3',
    lyricExcerpt: '一粒沙渗进浪漫恒河，一支花很希望结果；寻寻找找为何都找不到，为何有无尽孤苦的单数。',
    commentary: '因为它叫 “一”，所以放第一首',
    layout: 'center-wide',
  },
  {
    id: 'aga-02',
    artistId: 'aga',
    index: 'II',
    title: '圆',
    englishTitle: 'Round',
    artist: 'AGA 江海迦',
    lyricist: '林若宁',
    composer: 'AGA 江海迦',
    album: 'Ginadoll',
    duration: '04:09',
    year: '2016',
    coverUrl: createEditorialArtwork(17, 'II', '圆', 'Round', '2016'),
    audioSrc: '/audio/涛神气十足 - AGA 江海迦 - 圆.mp3',
    lyricExcerpt: '圆是美满，圆是那个令人甜蜜笑脸；完是欠缺，完是那句令人难受再见。',
    commentary: '粤语里“圆”与“完”同音，既可以是团圆的句点，也可以是终结的遗憾，超级喜欢这首（很多人应该只听过英语版，也是 AGA 唱的，但是我更喜欢这首粤语版）',
    layout: 'right-large',
  },
  {
    id: 'aga-03',
    artistId: 'aga',
    index: 'III',
    title: '孤雏',
    englishTitle: 'Alone Together',
    artist: 'AGA 江海迦',
    lyricist: '林若宁',
    composer: 'AGA 江海迦',
    album: 'Ginadoll',
    duration: '05:29',
    year: '2016',
    coverUrl: createEditorialArtwork(18, 'III', '孤雏', 'Alone Together', '2016'),
    audioSrc: '/audio/涛神气十足 - AGA 江海迦 - 孤雏.mp3',
    lyricExcerpt: '无情人做对孤雏，暂时度过坎坷；苦海中不至独处，至少互相依赖过',
    commentary: '神！听 AGA 的第一首！虽然我是个母胎单身的傻逼，但这歌让我觉得自己有幸失恋了',
    layout: 'left-large',
  },
  {
    id: 'aga-04',
    artistId: 'aga',
    index: 'IV',
    title: '小问题',
    englishTitle: 'Little Problem',
    artist: 'AGA 江海迦',
    lyricist: '陈咏谦',
    composer: 'AGA 江海迦',
    album: 'Luna',
    duration: '03:32',
    year: '2018',
    coverUrl: createEditorialArtwork(19, 'IV', '小问题', 'Little Problem', '2018'),
    audioSrc: '/audio/涛神气十足 - AGA 江海迦 - 小问题.mp3',
    lyricExcerpt: '关于失恋的问题请不用提，只须很悉心的设计装饰我这身体；失恋这小问题，我不要双眼承受雨季',
    commentary: '有点上头，我其实不喜欢古风旋律，这个是例外',
    layout: 'right-portrait',
  },
  {
    id: 'aga-05',
    artistId: 'aga',
    index: 'V',
    title: 'Special One',
    englishTitle: 'Special One (feat. Eason Chan)',
    artist: 'AGA 江海迦 / 陈奕迅',
    lyricist: '林若宁',
    composer: 'AGA 江海迦',
    album: 'Agatha',
    duration: '04:43',
    year: '2023',
    coverUrl: createEditorialArtwork(20, 'V', 'Special One', 'Special One', '2023'),
    audioSrc: '/audio/涛神气十足 - AGA 江海迦 《Special One》录音室完整版.mp3',
    lyricExcerpt: '旁人冷语为何一起，旁人劝我心死；你更失控我更喜爱怪人像你，遗忘世界遗忘标准，离群更有惊喜',
    commentary: 'AGA 与陈奕迅吗，有点意思，双厨狂喜',
    layout: 'left-offset',
  },
];

export const kojimaTracks: Track[] = [
  {
    id: 'kojima-01',
    artistId: 'kojima',
    index: 'I',
    title: "Don't Be So Serious",
    englishTitle: '不必如此凝重',
    artist: 'Low Roar',
    lyricist: 'Ryan Karazija',
    composer: 'Ryan Karazija',
    album: 'Once in a Long, Long While...',
    duration: '06:13',
    year: '2017',
    coverUrl: createEditorialArtwork(21, 'I', "Don't Be So Serious", '不必如此凝重', '2017'),
    audioSrc: "/audio/Elobrate - Don't Be So Serious.mp3",
    lyricExcerpt: 'Watch your words turn to dust, as we forget, as we move on; still I refuse to let you slip away.',
    commentary: '序章镜头拉远、歌名在苔原与黑岩间浮现的那一刻直接起鸡皮疙瘩，小岛秀夫的选曲品味真神了',
    layout: 'center-wide',
  },
  {
    id: 'kojima-02',
    artistId: 'kojima',
    index: 'II',
    title: "I'll Keep Coming",
    englishTitle: '我终将归来',
    artist: 'Low Roar',
    lyricist: 'Ryan Karazija',
    composer: 'Ryan Karazija',
    album: '0',
    duration: '05:54',
    year: '2014',
    coverUrl: createEditorialArtwork(22, 'II', "I'll Keep Coming", '我终将归来', '2014'),
    audioSrc: "/audio/Elobrate - I'll Keep Coming.mp3",
    lyricExcerpt: "Soon I'll come around, lost and never found; waiting for my words, seen but never heard; buried underground, but I'll keep coming.",
    commentary: '小岛在冰岛唱片店偶遇这首歌才有了《死亡搁浅》的灵魂，每次前奏响起都会想起冥滩上孤身走来的身影',
    layout: 'right-large',
  },
  {
    id: 'kojima-03',
    artistId: 'kojima',
    index: 'III',
    title: 'Bones',
    englishTitle: '骸骨',
    artist: 'Low Roar feat. Jófríður Ákadóttir',
    lyricist: 'Ryan Karazija',
    composer: 'Ryan Karazija',
    album: 'Once in a Long, Long While...',
    duration: '02:50',
    year: '2017',
    coverUrl: createEditorialArtwork(23, 'III', 'Bones', '骸骨', '2017'),
    audioSrc: '/audio/Elobrate - Bones.mp3',
    lyricExcerpt: "Now, is there anything that I can do? If there was, would we be singing? 'Cause you're a part of me and I'm a part of you.",
    commentary: '背着遗体独自走向焚化炉那段山路响起这首歌，荒凉又克制的温柔，一下子就懂了这个游戏的孤独与羁绊',
    layout: 'left-large',
  },
  {
    id: 'kojima-04',
    artistId: 'kojima',
    index: 'IV',
    title: 'Patience',
    englishTitle: '守候',
    artist: 'Low Roar',
    lyricist: 'Ryan Karazija',
    composer: 'Ryan Karazija',
    album: 'Low Roar',
    duration: '05:45',
    year: '2011',
    coverUrl: createEditorialArtwork(24, 'IV', 'Patience', '守候', '2011'),
    audioSrc: '/audio/Elobrate - Patience.mp3',
    lyricExcerpt: 'Sick of losing my patience, out of time, lacking rhythm; barely conscious, oversensitized, feeling weaker as I stumble around.',
    commentary: '离开沿湖结点城踏上中部荒原时静静响起的钢琴与假声吟唱，漫长孤寂的送货路上瞬间多了一份温柔的陪伴',
    layout: 'right-portrait',
  },
  {
    id: 'kojima-05',
    artistId: 'kojima',
    index: 'V',
    title: 'Almost Nothing',
    englishTitle: '几近虚无',
    artist: 'Silent Poets feat. Okay Kaya',
    lyricist: 'Okay Kaya',
    composer: 'Michiharu Shimoda',
    album: 'Death Stranding: Songs from the Video Game',
    duration: '04:58',
    year: '2019',
    coverUrl: createEditorialArtwork(25, 'V', 'Almost Nothing', '几近虚无', '2019'),
    audioSrc: '/audio/Elobrate - Almost Nothing.mp3',
    lyricExcerpt: 'And life is such a wonderful waste of time, I wanna spend it with you on my mind.',
    commentary: '风雪跋涉与片尾字幕缓缓升起时的终章神曲，“Life is such a wonderful waste of time”，通关后只剩满满的感动与不舍',
    layout: 'left-offset',
  },
];

export const artists: ArtistProfile[] = [
  {
    id: 'eason',
    roman: 'I',
    name: '陈奕迅',
    englishName: 'EASON CHAN',
    shortBrand: 'THE VOICE OF TIME · EASON',
    portraitUrl: '/images/eason-portrait.jpg',
    reliefDir: '/relief/eason',
    eraSpan: '2000 — 2017',
    baselineSubtitle: 'Innovative sonic experiences archive',
    heroStatement:
      'Transcend anything heard or felt before by carving ten timeless melodies of Eason Chan into light and stone.',
    anthologyHeadline:
      'Ten timeless recordings by Eason Chan, preserved in light and carved relief — where every lyric lingers like chisel marks in stone.',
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
    shortBrand: 'THE VOICE OF THE CITY · KAY TSE',
    portraitUrl: '/images/kaytse-portrait2.jpg',
    reliefDir: '/relief/kaytse',
    eraSpan: '2007 — 2015',
    baselineSubtitle: 'Poetic urban fables carved in relief',
    heroStatement:
      'Where city fables and unspoken tenderness are sculpted into eternal relief — five iconic chapters of Kay Tse.',
    anthologyHeadline:
      'Five essential recordings by Kay Tse, capturing the grace of farewells and urban poetry in luminous bas-relief.',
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
  {
    id: 'aga',
    roman: 'III',
    name: 'AGA',
    englishName: 'AGA KONG',
    shortBrand: 'THE VOICE OF DREAMS · AGA',
    portraitUrl: '/images/aga-portrait.png',
    reliefDir: '/relief/aga',
    eraSpan: '2014 — 2023',
    baselineSubtitle: 'Soulful urban R&B & nocturnal melodies',
    heroStatement:
      'Sculpting midnight soul and modern romance into luminous relief — five signature compositions by AGA.',
    anthologyHeadline:
      'Five soulful singer-songwriter chapters by AGA Kong, where nocturnal R&B grooves meet timeless stone relief.',
    hotspots: [
      [0.51, 0.69], // AGA's eyes & brow bridge
      [0.52, 0.56], // Lips & cheekbones
      [0.44, 0.34], // Bare shoulder & hair lock
      [0.35, 0.56], // Left wind-swept hair waves
      [0.58, 0.38], // Right flowing hair waves
      [0.43, 0.14], // White jacket folds
    ],
    tracks: agaTracks,
  },
  {
    id: 'kojima',
    roman: 'IV',
    name: '死亡搁浅',
    englishName: 'DEATH STRANDING',
    shortBrand: 'SONIC STRANDS · KOJIMA',
    portraitUrl: '/images/kojima-portrait.png',
    reliefDir: '/relief/kojima',
    eraSpan: '2011 — 2019',
    baselineSubtitle: 'Ambient hymns of solitude & connection',
    heroStatement:
      'Across fractured horizons and silent chiral rain — five haunting sonic strands curated by Hideo Kojima, carved into stone.',
    anthologyHeadline:
      'Five unforgettable compositions from Death Stranding — where Low Roar and Silent Poets turn solitary footsteps into eternal connection.',
    hotspots: [
      [0.45, 0.60], // Iconic round sunglasses & brow bridge
      [0.47, 0.50], // Nose bridge, moustache & subtle smile
      [0.41, 0.76], // Top-left layered hair locks
      [0.55, 0.65], // Right hair waves & temple frame
      [0.42, 0.20], // Left tailored jacket lapel
      [0.62, 0.20], // Right tailored jacket lapel
      [0.74, 0.14], // Right sculpted shoulder
    ],
    tracks: kojimaTracks,
  },
];
