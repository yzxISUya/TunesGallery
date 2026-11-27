import { ThemeMode } from '../components/BasReliefCanvas';

export interface MaterialPreset {
  id: string;
  roman: string;
  name: string;
  englishName: string;
  textureUrl: string;
  themeMode: ThemeMode;
  baseColor: [number, number, number];
  scale: number;
  normalStrength: number;
  albedoStrength: number;
  specularPower: number;
  mineralGlint: number;
  contrastRange: [number, number];
  torchStrength?: number;
  description: string;
}

export const materials: MaterialPreset[] = [
  {
    id: 'alabaster-plaster',
    roman: 'I',
    name: '卢浮宫白石膏',
    englishName: 'ALABASTER PLASTER',
    textureUrl: '/textures/plaster-grain.jpg',
    themeMode: 'alabaster',
    baseColor: [0.91, 0.90, 0.88],
    scale: 1.5,
    normalStrength: 0.05,
    albedoStrength: 0.00,
    specularPower: 18.0,
    mineralGlint: 0.05,
    contrastRange: [0.50, 0.98],
    torchStrength: 0.8,
    description: '卢浮宫馆藏雕塑级哑光白石膏，颗粒极细，粉质微孔在侧光下呈现透亮散射。',
  },
  {
    id: 'carrara-marble',
    roman: 'II',
    name: '卡拉拉白大理石',
    englishName: 'CARRARA MARBLE',
    textureUrl: '/textures/White_Marble.png',
    themeMode: 'alabaster',
    baseColor: [0.86, 0.85, 0.83],
    scale: 1.6,
    normalStrength: 0.00,
    albedoStrength: 0.28,
    specularPower: 32.0,
    mineralGlint: 0.05,
    contrastRange: [0.00, 2.00],
    torchStrength: 0.8,
    description: '源自意大利托斯卡纳的古典大理石，温润纯白石质中交织着青灰丝絮矿脉。',
  },
  {
    id: 'volcanic-basalt',
    roman: 'III',
    name: '冰岛玄武岩',
    englishName: 'VOLCANIC BASALT',
    textureUrl: '/textures/marble-texture.webp',
    themeMode: 'obsidian',
    baseColor: [0.032, 0.034, 0.038],
    scale: 2.8,
    normalStrength: 0.18,
    albedoStrength: 0.38,
    specularPower: 18.0,
    mineralGlint: 0.38,
    contrastRange: [0.41, 0.55],
    torchStrength: 0.90,
    description: '冷峻哑光的北欧火山玄武岩，深炭灰石基中隐现冷银云母微粒，与白石膏形成黑白哑光对偶。',
  },
  {
    id: 'gilded-obsidian',
    roman: 'IV',
    name: '鎏金金曜石',
    englishName: 'GILDED OBSIDIAN',
    textureUrl: '/textures/Black_Marble.png',
    themeMode: 'obsidian',
    baseColor: [0.018, 0.018, 0.020],
    scale: 2.4,
    normalStrength: 0.13,
    albedoStrength: 0.45,
    specularPower: 48.0,
    mineralGlint: 0.92,
    contrastRange: [0.02, 0.14],
    torchStrength: 1.00,
    description: '深邃镜面玄黑曜石，斜向暗脉在手电筒掠过时泛出温润金沙星点与金缮辉光。',
  },
];

export const defaultMaterial = materials[0]; // 默认卡拉拉白大理石 (Carrara White Marble)
