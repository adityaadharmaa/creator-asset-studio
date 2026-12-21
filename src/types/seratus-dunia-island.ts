export type TerrainId = 0 | 1 | 2 | 3 | 4 | 5;

export type PropId =
  | 'none'
  | 'palm_tree'
  | 'oak_tree'
  | 'pine_tree'
  | 'hut'
  | 'campfire'
  | 'stone_shelter'
  | 'torch'
  | 'well_tower'
  | 'bridge'
  | 'boulder'
  | 'fish';

export type IslandCount = 1 | 2 | 3;

export type IslandModeId =
  | 'procedural_seed'
  | 'template_lagoon'
  | 'template_river_split'
  | 'template_archipelago';

export type MinimapPosition =
  | 'bottom-right'
  | 'bottom-left'
  | 'top-right'
  | 'top-left'
  | 'hidden';

export type MarkerType = 'faction_a' | 'faction_b' | 'faction_c' | 'bagas_spot';

export interface MapProp {
  id: string;
  type: Exclude<PropId, 'none'>;
  gx: number;
  gy: number;
}

export interface MapMarker {
  id: string;
  label: string;
  type: MarkerType;
  gx: number;
  gy: number;
}

export interface IslandGeneratorConfig {
  mapName: string;
  seed: number;
  islandCount: IslandCount;
  mode: IslandModeId;
  seaLevel: number;
  forestDensity: number;
  showClouds: boolean;
  minimapPosition: MinimapPosition;
}

export const GRID_COLS = 80;
export const GRID_ROWS = 45;
export const NATIVE_PX_PER_TILE = 8; // 640x360 native 16-bit -> 3x = 1920x1080 Full HD

export const TERRAIN_DEFS: Record<
  TerrainId,
  { id: TerrainId; key: string; label: string; color: string; walkable: boolean }
> = {
  0: { id: 0, key: 'deep_water', label: 'Laut Dalam', color: '#103163', walkable: false },
  1: { id: 1, key: 'shallow_water', label: 'Air Dangkal / Laguna', color: '#33A6E2', walkable: false },
  2: { id: 2, key: 'sand', label: 'Pantai Pasir', color: '#E8C568', walkable: true },
  3: { id: 3, key: 'grass', label: 'Padang Rumput', color: '#64AE3B', walkable: true },
  4: { id: 4, key: 'cliff', label: 'Tebing Batu', color: '#838992', walkable: false },
  5: { id: 5, key: 'river', label: 'Aliran Sungai', color: '#38A8EB', walkable: false },
};

export const PROP_DEFS: Record<
  Exclude<PropId, 'none'>,
  { id: Exclude<PropId, 'none'>; label: string; badge: string; walkable: boolean }
> = {
  oak_tree: { id: 'oak_tree', label: 'Pohon Rimbun', badge: '#16A34A', walkable: false },
  pine_tree: { id: 'pine_tree', label: 'Pohon Pinus', badge: '#15803D', walkable: false },
  palm_tree: { id: 'palm_tree', label: 'Pohon Kelapa', badge: '#4ADE80', walkable: false },
  hut: { id: 'hut', label: 'Pondok Kemah', badge: '#D97706', walkable: false },
  campfire: { id: 'campfire', label: 'Api Unggun', badge: '#F97316', walkable: false },
  stone_shelter: { id: 'stone_shelter', label: 'Shelter Batu', badge: '#9CA3AF', walkable: false },
  well_tower: { id: 'well_tower', label: 'Sumur / Pos', badge: '#B45309', walkable: false },
  torch: { id: 'torch', label: 'Obor Menyala', badge: '#FACC15', walkable: true },
  bridge: { id: 'bridge', label: 'Jembatan Kayu', badge: '#92400E', walkable: true },
  boulder: { id: 'boulder', label: 'Batu Karang', badge: '#6B7280', walkable: false },
  fish: { id: 'fish', label: 'Ikan Laguna', badge: '#FDE047', walkable: false },
};

export const MODE_OPTIONS: {
  id: IslandModeId;
  label: string;
  desc: string;
}[] = [
  {
    id: 'procedural_seed',
    label: 'Alami Sesuai Seed (Default)',
    desc: 'Bentuk pantai, tebing & sungai unik mengikuti angka seed',
  },
  {
    id: 'template_lagoon',
    label: 'Template: Teluk Laguna',
    desc: 'Teluk tapal kuda dengan tebing sungai & pulau satelit',
  },
  {
    id: 'template_river_split',
    label: 'Template: Terbelah Sungai',
    desc: 'Daratan terbelah aliran sungai berliku & jembatan',
  },
  {
    id: 'template_archipelago',
    label: 'Template: Gugusan Kepulauan',
    desc: 'Pulau utama dikelilingi gugusan pulau kecil',
  },
];

export const MINIMAP_POS_OPTIONS: { id: MinimapPosition; label: string }[] = [
  { id: 'bottom-right', label: 'Kanan Bawah' },
  { id: 'bottom-left', label: 'Kiri Bawah' },
  { id: 'top-right', label: 'Kanan Atas' },
  { id: 'top-left', label: 'Kiri Atas' },
  { id: 'hidden', label: 'Sembunyi' },
];

export const DEFAULT_ISLAND_CONFIG: IslandGeneratorConfig = {
  mapName: 'pulau_seratus_dunia_ep01',
  seed: 482910,
  islandCount: 2,
  mode: 'procedural_seed',
  seaLevel: 0.42,
  forestDensity: 0.55,
  showClouds: true,
  minimapPosition: 'bottom-right',
};
