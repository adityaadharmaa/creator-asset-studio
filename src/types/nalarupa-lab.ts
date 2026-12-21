export type StandardPartId =
  | 'hex_bolt'
  | 'coil_spring'
  | 'pcb_module'
  | 'spur_gear'
  | 'flow_conduit';

export type PhysicsTokenId =
  | 'copper_metal'
  | 'energy_water'
  | 'motion_pressure'
  | 'heat_overload';

export interface NalarupaPresetConfig {
  presetName: string;
  partType: StandardPartId;
  physicsToken: PhysicsTokenId;
  primaryHex: string;
  housingHex: string;
  rimHex: string;
  bgHex: string;
  metalness: number;
  roughness: number;
  keyIntensity: number;
  rimIntensity: number;
  teardownProgress: number;
  autoMotion: boolean;
}

export const PHYSICS_TOKENS: Record<
  PhysicsTokenId,
  { label: string; desc: string; hex: string; rimHex: string }
> = {
  copper_metal: {
    label: 'Copper / Metal',
    desc: 'Konduktor, bodi logam, grafit',
    hex: '#C87533',
    rimHex: '#FDE68A',
  },
  energy_water: {
    label: 'Energy / Water',
    desc: 'Arus listrik, sinyal, aliran air',
    hex: '#38BDF8',
    rimHex: '#7DD3FC',
  },
  motion_pressure: {
    label: 'Motion / Gas',
    desc: 'Gerak mekanis, tekanan gas/katup',
    hex: '#F59E0B',
    rimHex: '#FCD34D',
  },
  heat_overload: {
    label: 'Heat / Overload',
    desc: 'Panas tinggi, beban berlebih',
    hex: '#FF6B5B',
    rimHex: '#FCA5A5',
  },
};

export const PART_OPTIONS: { id: StandardPartId; label: string }[] = [
  { id: 'hex_bolt', label: 'Hex Bolt & Washer' },
  { id: 'coil_spring', label: 'Helical Spring' },
  { id: 'pcb_module', label: 'PCB & IC Chip' },
  { id: 'spur_gear', label: 'Spur Gear & Axle' },
  { id: 'flow_conduit', label: 'Conduit & Particles' },
];

export const STUDIO_BACKGROUNDS = [
  { label: 'Deep Lab', hex: '#0B0F19' },
  { label: 'Blueprint Slate', hex: '#0F172A' },
  { label: 'Graphite Dark', hex: '#18181B' },
];

export const DEFAULT_NALARUPA: NalarupaPresetConfig = {
  presetName: 'nalarupa_copper_rig_01',
  partType: 'hex_bolt',
  physicsToken: 'copper_metal',
  primaryHex: '#C87533',
  housingHex: '#334155',
  rimHex: '#FDE68A',
  bgHex: '#0B0F19',
  metalness: 0.78,
  roughness: 0.28,
  keyIntensity: 2.2,
  rimIntensity: 3.4,
  teardownProgress: 35,
  autoMotion: true,
};
