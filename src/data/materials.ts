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
    id: 'raw-sandstone',
    roman: 'III',
    name: '粗琢凿刻砂岩',
    englishName: 'RAW SANDSTONE',
    textureUrl: '/textures/roughness.jpg',
    themeMode: 'obsidian',
    baseColor: [0.042, 0.040, 0.038],
    scale: 5.0,
    normalStrength: 0.48,
    albedoStrength: 0.34,
    specularPower: 16.0,
    mineralGlint: 0.60,
    contrastRange: [0.10, 0.90],
    torchStrength: 0.55,
    description: '未经抛光的粗砺凿刻石壁，暗灰中富含石英砂砾，手电筒掠过时凹凸阴影极强。',
  },
  {
    id: 'obsidian',
    roman: 'IV',
    name: '黑曜石',
    englishName: 'GRANITE PORPHYRY',
    textureUrl: '',
    themeMode: 'obsidian',
    baseColor: [0.08, 0.08, 0.08],
    scale: 4.0,
    normalStrength: 0.36,
    albedoStrength: 0.30,
    specularPower: 30.0,
    mineralGlint: 0.70,
    contrastRange: [0.20, 0.80],
    torchStrength: 0.4,
    description: '西班牙灰黑深邃大理石',
  },
  {
    id: 'Golden Sheen Obsidian',
    roman: 'V',
    name: '金曜石',
    englishName: 'NERO MARQUINA',
    textureUrl: '/textures/Black_Marble.png',
    themeMode: 'obsidian',
    baseColor: [0.024, 0.024, 0.026],
    scale: 3.0,
    normalStrength: 0.42,
    albedoStrength: 0.35,
    specularPower: 45.0,
    mineralGlint: 0.85,
    contrastRange: [0.05, 0.90],
    torchStrength: 1.35,
    description: '温润玄黑曜石，在光线下有金沙反光',
  },
];

export const defaultMaterial = materials[0]; // 默认卡拉拉白大理石 (Carrara White Marble)
