export type TileId = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type IslandTopologyId =
  | 'twin_factions'
  | 'single_island'
  | 'river_split'
  | 'atoll_ring'
  | 'archipelago';

export type MarkerType = 'faction_a' | 'faction_b' | 'bagas_spot';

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
  mountainLevel: number;
}

export const GRID_COLS = 64; // Rasio 16:9 presisi
export const GRID_ROWS = 36;

export const TILE_DEFS: Record<
  TileId,
  { id: TileId; key: string; label: string; color: string; walkable: boolean }
> = {
  0: { id: 0, key: 'deep_water', label: 'Laut Dalam', color: '#1E3A8A', walkable: false },
  1: { id: 1, key: 'shallow_water', label: 'Air Dangkal', color: '#2563EB', walkable: false },
  2: { id: 2, key: 'sand', label: 'Pantai Pasir', color: '#EAB308', walkable: true },
  3: { id: 3, key: 'grass', label: 'Padang Rumput', color: '#4D7C3F', walkable: true },
  4: { id: 4, key: 'forest', label: 'Hutan Lebat', color: '#166534', walkable: true },
  5: { id: 5, key: 'mountain', label: 'Batu / Gunung', color: '#57534E', walkable: false },
  6: { id: 6, key: 'bridge', label: 'Jembatan Kayu', color: '#92400E', walkable: true },
};

export const TOPOLOGY_OPTIONS: {
  id: IslandTopologyId;
  label: string;
  desc: string;
}[] = [
  {
    id: 'twin_factions',
    label: 'Dua Pulau Faksi',
    desc: 'Pulau kiri & kanan dipisah selat',
  },
  {
    id: 'river_split',
    label: 'Terbelah Sungai',
    desc: 'Satu pulau besar dengan sungai tengah',
  },
  {
    id: 'single_island',
    label: 'Pulau Tunggal',
    desc: 'Daratan utama di tengah samudra',
  },
  {
    id: 'atoll_ring',
    label: 'Cincin Atol',
    desc: 'Pulau melingkar dengan laguna tengah',
  },
  {
    id: 'archipelago',
    label: 'Kepulauan',
    desc: 'Gugusan 5 pulau kecil tersebar',
  },
];

export const DEFAULT_ISLAND_CONFIG: IslandGeneratorConfig = {
  mapName: 'pulau_seratus_dunia_01',
  seed: 1002026,
  topology: 'twin_factions',
  seaLevel: 0.42,
  forestDensity: 0.45,
  mountainLevel: 0.78,
};

export const DEFAULT_MARKERS: MapMarker[] = [
  { id: 'm_faksi_a', label: 'Faksi A', type: 'faction_a', gx: 17, gy: 18 },
  { id: 'm_faksi_b', label: 'Faksi B', type: 'faction_b', gx: 46, gy: 18 },
  { id: 'm_bagas', label: 'Bagas', type: 'bagas_spot', gx: 31, gy: 18 },
];
