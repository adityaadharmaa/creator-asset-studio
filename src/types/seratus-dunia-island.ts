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
  | 'fish';

export type IslandTopologyId =
  | 'horseshoe_lagoon'
  | 'twin_horseshoe'
  | 'river_split'
  | 'single_island'
  | 'archipelago';

export type MarkerType = 'faction_a' | 'faction_b' | 'bagas_spot';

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
  topology: IslandTopologyId;
  seaLevel: number;
  forestDensity: number;
  showClouds: boolean;
  showMinimap: boolean;
}

export const GRID_COLS = 80; // 80 * 24px = 1920px (Full HD 16:9)
export const GRID_ROWS = 45; // 45 * 24px = 1080px

export const TERRAIN_DEFS: Record<
  TerrainId,
  { id: TerrainId; key: string; label: string; color: string; walkable: boolean }
> = {
  0: { id: 0, key: 'deep_water', label: 'Laut Dalam', color: '#113264', walkable: false },
  1: { id: 1, key: 'shallow_water', label: 'Air Dangkal / Laguna', color: '#2B8CBE', walkable: false },
  2: { id: 2, key: 'sand', label: 'Pantai Pasir', color: '#E8C568', walkable: true },
  3: { id: 3, key: 'grass', label: 'Padang Rumput', color: '#65AD3B', walkable: true },
  4: { id: 4, key: 'cliff', label: 'Dataran Tinggi Batu', color: '#7D828A', walkable: false },
  5: { id: 5, key: 'river', label: 'Aliran Sungai', color: '#38A3E8', walkable: false },
};

export const PROP_DEFS: Record<
  Exclude<PropId, 'none'>,
  { id: Exclude<PropId, 'none'>; label: string; badge: string; walkable: boolean }
> = {
  palm_tree: { id: 'palm_tree', label: 'Pohon Kelapa', badge: '#22C55E', walkable: false },
  oak_tree: { id: 'oak_tree', label: 'Pohon Rimbun', badge: '#15803D', walkable: false },
  pine_tree: { id: 'pine_tree', label: 'Pohon Pinus', badge: '#14532D', walkable: false },
  hut: { id: 'hut', label: 'Pondok / Kemah', badge: '#D97706', walkable: false },
  campfire: { id: 'campfire', label: 'Api Unggun', badge: '#F97316', walkable: false },
  stone_shelter: { id: 'stone_shelter', label: 'Shelter Batu', badge: '#9CA3AF', walkable: false },
  torch: { id: 'torch', label: 'Obor Menyala', badge: '#FACC15', walkable: true },
  well_tower: { id: 'well_tower', label: 'Sumur / Pos', badge: '#92400E', walkable: false },
  bridge: { id: 'bridge', label: 'Jembatan Kayu', badge: '#B45309', walkable: true },
  fish: { id: 'fish', label: 'Ikan Laguna', badge: '#FDE047', walkable: false },
};

export const TOPOLOGY_OPTIONS: {
  id: IslandTopologyId;
  label: string;
  desc: string;
}[] = [
  {
    id: 'horseshoe_lagoon',
    label: 'Teluk Tapal Kuda (Referensi)',
    desc: 'Laguna bundar tengah, tebing sungai & pulau mini',
  },
  {
    id: 'twin_horseshoe',
    label: 'Dua Pulau Kembar',
    desc: 'Dua pulau tapal kuda bersebelahan di samudra',
  },
  {
    id: 'river_split',
    label: 'Terbelah Sungai',
    desc: 'Pulau besar dibelah aliran sungai utama',
  },
  {
    id: 'single_island',
    label: 'Pulau Tunggal',
    desc: 'Satu daratan luas dikelilingi pantai pasir',
  },
  {
    id: 'archipelago',
    label: 'Gugusan Kepulauan',
    desc: 'Beberapa pulau kecil tersebar',
  },
];

export const DEFAULT_ISLAND_CONFIG: IslandGeneratorConfig = {
  mapName: 'pulau_teluk_seratus_dunia',
  seed: 305050,
  topology: 'horseshoe_lagoon',
  seaLevel: 0.42,
  forestDensity: 0.52,
  showClouds: true,
  showMinimap: true,
};

export const DEFAULT_MARKERS: MapMarker[] = [
  { id: 'm_faksi_a', label: 'Faksi A', type: 'faction_a', gx: 22, gy: 24 },
  { id: 'm_faksi_b', label: 'Faksi B', type: 'faction_b', gx: 58, gy: 24 },
  { id: 'm_bagas', label: 'Bagas', type: 'bagas_spot', gx: 36, gy: 13 },
];
