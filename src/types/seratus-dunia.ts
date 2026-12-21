export type HeadgearStyle =
  | 'pendek_rapi'
  | 'gondrong_bagas'
  | 'ikat_kepala'
  | 'topi_jerami'
  | 'helm_proyek'
  | 'botak';

export type AccessoryTool =
  | 'none'
  | 'kapak'
  | 'cangkul'
  | 'obor'
  | 'tombak'
  | 'blueprint';

export type BiomePreviewId = 'rumput' | 'pasir' | 'hutan_malam' | 'transparan';

export interface PixelAgentConfig {
  agentName: string;
  factionTag: string;
  skinColor: string;
  hairColor: string;
  headgear: HeadgearStyle;
  shirtColor: string;
  pantsColor: string;
  accessory: AccessoryTool;
  outline: boolean;
}

export const FRAME_W = 16;
export const FRAME_H = 20;
export const TOTAL_FRAMES = 8;

export const ANIMATION_CLIPS = [
  { name: 'idle', startFrame: 0, frameCount: 2, fps: 3 },
  { name: 'walk', startFrame: 2, frameCount: 2, fps: 6 },
  { name: 'work', startFrame: 4, frameCount: 2, fps: 5 },
  { name: 'panic', startFrame: 6, frameCount: 2, fps: 8 },
] as const;

export const BIOME_PREVIEWS: Record<
  BiomePreviewId,
  { label: string; bg: string; grid: string }
> = {
  rumput: { label: 'Padang Rumput Pulau', bg: '#4D7C3F', grid: '#3F6933' },
  pasir: { label: 'Pasir Pantai', bg: '#D6B87A', grid: '#C4A566' },
  hutan_malam: { label: 'Hutan Malam', bg: '#1E293B', grid: '#0F172A' },
  transparan: { label: 'Grid Transparan', bg: '#18181B', grid: '#27272A' },
};

export const SKIN_SWATCHES = [
  '#F2C6A0',
  '#E0A97B',
  '#C68652',
  '#9E6236',
  '#6E4123',
];

export const OUTFIT_SWATCHES = [
  '#2563EB', // Biru Faksi A
  '#DC2626', // Merah Faksi B
  '#16A34A', // Hijau Hutan
  '#D97706', // Kuning/Oranye Pekerja
  '#7C3AED', // Ungu Eksentrik
  '#E5E7EB', // Putih Medis/Ilmuwan
  '#374151', // Abu-abu Gelap
];

export const DEFAULT_AGENT: PixelAgentConfig = {
  agentName: 'bagas_ikonik',
  factionTag: 'ikonik_eksentrik',
  skinColor: '#E0A97B',
  hairColor: '#1F1B18',
  headgear: 'gondrong_bagas',
  shirtColor: '#D97706',
  pantsColor: '#1E293B',
  accessory: 'blueprint',
  outline: true,
};

export const AGENT_PRESETS: Record<string, PixelAgentConfig> = {
  'Bagas (Ikonik Eksentrik)': {
    agentName: 'bagas_ikonik',
    factionTag: 'ikonik_eksentrik',
    skinColor: '#E0A97B',
    hairColor: '#1F1B18',
    headgear: 'gondrong_bagas',
    shirtColor: '#D97706',
    pantsColor: '#1E293B',
    accessory: 'blueprint',
    outline: true,
  },
  'Faksi Biru (Insinyur)': {
    agentName: 'warga_biru_01',
    factionTag: 'faksi_biru',
    skinColor: '#C68652',
    hairColor: '#27201C',
    headgear: 'helm_proyek',
    shirtColor: '#2563EB',
    pantsColor: '#1E293B',
    accessory: 'kapak',
    outline: true,
  },
  'Faksi Merah (Penjelajah)': {
    agentName: 'warga_merah_01',
    factionTag: 'faksi_merah',
    skinColor: '#E0A97B',
    hairColor: '#3B2314',
    headgear: 'ikat_kepala',
    shirtColor: '#DC2626',
    pantsColor: '#292524',
    accessory: 'obor',
    outline: true,
  },
  'Warga Netral (Petani)': {
    agentName: 'budi_petani',
    factionTag: 'warga_netral',
    skinColor: '#9E6236',
    hairColor: '#18181B',
    headgear: 'topi_jerami',
    shirtColor: '#16A34A',
    pantsColor: '#451A03',
    accessory: 'cangkul',
    outline: true,
  },
};
