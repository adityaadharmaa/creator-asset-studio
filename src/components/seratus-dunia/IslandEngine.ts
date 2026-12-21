import {
  GRID_COLS,
  GRID_ROWS,
  IslandCount,
  IslandGeneratorConfig,
  MapMarker,
  MapProp,
  NATIVE_PX_PER_TILE,
  TerrainId,
} from '@/types/seratus-dunia-island';

interface IslandSlot {
  index: number;
  cx: number; // normalized 0..1
  cy: number; // normalized 0..1
  rx: number;
  ry: number;
}

function hash2D(ix: number, iy: number, seed: number): number {
  let n =
    Math.imul(ix, 374761393) +
    Math.imul(iy, 668265263) +
    Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function valueNoise2D(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smoothstep(x - x0);
  const fy = smoothstep(y - y0);

  const v00 = hash2D(x0, y0, seed);
  const v10 = hash2D(x0 + 1, y0, seed);
  const v01 = hash2D(x0, y0 + 1, seed);
  const v11 = hash2D(x0 + 1, y0 + 1, seed);

  const nx0 = v00 + (v10 - v00) * fx;
  const nx1 = v01 + (v11 - v01) * fx;
  return nx0 + (nx1 - nx0) * fy;
}

function fbm2D(x: number, y: number, seed: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;

  for (let i = 0; i < octaves; i++) {
    value += amp * valueNoise2D(x * freq, y * freq, seed + i * 97);
    norm += amp;
    amp *= 0.5;
    freq *= 2.04;
  }
  return value / norm;
}

function getIslandSlots(count: IslandCount, seed: number): IslandSlot[] {
  if (count === 1) {
    const jx = (hash2D(1, 1, seed) - 0.5) * 0.04;
    const jy = (hash2D(2, 1, seed) - 0.5) * 0.04;
    return [{ index: 0, cx: 0.5 + jx, cy: 0.5 + jy, rx: 0.36, ry: 0.42 }];
  }

  if (count === 2) {
    const jy1 = (hash2D(1, 2, seed) - 0.5) * 0.06;
    const jy2 = (hash2D(2, 2, seed) - 0.5) * 0.06;
    return [
      { index: 0, cx: 0.27, cy: 0.5 + jy1, rx: 0.205, ry: 0.39 },
      { index: 1, cx: 0.73, cy: 0.5 + jy2, rx: 0.205, ry: 0.39 },
    ];
  }

  // 3 Pulau: tata letak triptych 16:9 dengan variasi vertikal organik
  const jy1 = (hash2D(1, 3, seed) - 0.5) * 0.08;
  const jy2 = (hash2D(2, 3, seed) - 0.5) * 0.08;
  const jy3 = (hash2D(3, 3, seed) - 0.5) * 0.08;
  return [
    { index: 0, cx: 0.19, cy: 0.49 + jy1, rx: 0.148, ry: 0.35 },
    { index: 1, cx: 0.5, cy: 0.51 + jy2, rx: 0.148, ry: 0.35 },
    { index: 2, cx: 0.81, cy: 0.49 + jy3, rx: 0.148, ry: 0.35 },
  ];
}

function evalSlotElevation(
  nx: number,
  ny: number,
  slot: IslandSlot,
  config: IslandGeneratorConfig
): number {
  const slotSeed = config.seed + slot.index * 7919;

  if (config.mode === 'procedural_seed') {
    // Domain warping + modulasi sudut pantai agar tiap seed menghasilkan siluet pulau baru
    const warpX =
      (fbm2D(nx * 3.4, ny * 3.4, slotSeed + 17, 3) - 0.5) * (slot.rx * 0.55);
    const warpY =
      (fbm2D(nx * 3.4 + 8.3, ny * 3.4 + 4.1, slotSeed + 31, 3) - 0.5) *
      (slot.ry * 0.55);

    const wx = nx + warpX;
    const wy = ny + warpY;
    const dx = (wx - slot.cx) / slot.rx;
    const dy = (wy - slot.cy) / slot.ry;
    const dist = Math.sqrt(dx * dx + dy * dy);

    const angle = Math.atan2(dy, dx);
    const coastLobe =
      (fbm2D(
        Math.cos(angle) * 1.7 + slot.index * 3.1,
        Math.sin(angle) * 1.7,
        slotSeed + 61,
        3
      ) -
        0.5) *
      0.34;

    const detail = (fbm2D(nx * 7.5, ny * 5.0, slotSeed + 103, 4) - 0.5) * 0.24;
    let elev = 1.04 - dist * 0.92 + coastLobe + detail;

    // Tambah 1-2 pulau satelit kecil secara acak sesuai seed
    for (let s = 0; s < 2; s++) {
      const ang = hash2D(s, 7, slotSeed) * Math.PI * 2;
      const distFactor = 1.08 + hash2D(s, 9, slotSeed) * 0.16;
      const ix = slot.cx + Math.cos(ang) * slot.rx * distFactor;
      const iy = slot.cy + Math.sin(ang) * slot.ry * distFactor;
      if (ix > 0.06 && ix < 0.94 && iy > 0.08 && iy < 0.92) {
        const iDist = Math.hypot((nx - ix) / 0.036, (ny - iy) / 0.044);
        elev = Math.max(elev, 0.98 - iDist * 0.9 + detail * 0.4);
      }
    }

    return elev;
  }

  if (config.mode === 'template_lagoon') {
    const n = fbm2D(nx * 6.5, ny * 4.2, slotSeed, 4);
    const dx = (nx - slot.cx) / slot.rx;
    const dy = (ny - slot.cy) / slot.ry;
    const dist = Math.sqrt(dx * dx + dy * dy);
    let elev = 1.08 - dist * 0.9 + (n - 0.5) * 0.22;

    // Teluk bundar di tengah-bawah
    const lagDx = (nx - slot.cx) / (slot.rx * 0.45);
    const lagDy = (ny - (slot.cy + slot.ry * 0.25)) / (slot.ry * 0.44);
    const lagDist = Math.sqrt(lagDx * lagDx + lagDy * lagDy);
    if (lagDist < 1.0) {
      elev -= (1.0 - lagDist) * 1.18;
    }

    // Saluran pintu teluk di bawah
    if (ny > slot.cy + slot.ry * 0.4 && ny < slot.cy + slot.ry * 1.1) {
      const channelDist = Math.abs(nx - slot.cx) / (slot.rx * 0.14);
      if (channelDist < 1.0) {
        elev -= (1.0 - channelDist) * 0.88;
      }
    }

    // Pulau satelit di depan mulut teluk
    const botIslet = Math.hypot(
      (nx - slot.cx) / (slot.rx * 0.16),
      (ny - (slot.cy + slot.ry * 0.96)) / (slot.ry * 0.14)
    );
    elev = Math.max(elev, 1.02 - botIslet * 0.85);
    return elev;
  }

  if (config.mode === 'template_river_split') {
    const n = fbm2D(nx * 6.0, ny * 4.0, slotSeed, 4);
    const dist = Math.hypot((nx - slot.cx) / slot.rx, (ny - slot.cy) / slot.ry);
    let elev = 1.07 - dist * 0.92 + (n - 0.5) * 0.24;
    const riverX =
      slot.cx + Math.sin((ny - slot.cy) * Math.PI * 5) * (slot.rx * 0.16);
    const rCut = Math.exp(-Math.pow((nx - riverX) / (slot.rx * 0.085), 2)) * 0.78;
    elev -= rCut;
    return elev;
  }

  // template_archipelago
  const n = fbm2D(nx * 6.5, ny * 4.5, slotSeed, 4);
  const mainDist = Math.hypot(
    (nx - slot.cx) / (slot.rx * 0.62),
    (ny - slot.cy) / (slot.ry * 0.62)
  );
  let elev = 1.05 - mainDist * 0.92 + (n - 0.5) * 0.22;

  const offsets = [
    [-0.58, -0.48],
    [0.58, -0.44],
    [-0.54, 0.52],
    [0.56, 0.5],
  ];
  for (const [ox, oy] of offsets) {
    const subDist = Math.hypot(
      (nx - (slot.cx + ox * slot.rx)) / (slot.rx * 0.34),
      (ny - (slot.cy + oy * slot.ry)) / (slot.ry * 0.34)
    );
    elev = Math.max(elev, 1.02 - subDist * 0.9 + (n - 0.5) * 0.2);
  }
  return elev;
}

export function generateIslandTerrain(config: IslandGeneratorConfig): TerrainId[][] {
  const slots = getIslandSlots(config.islandCount, config.seed);
  const grid: TerrainId[][] = [];

  for (let y = 0; y < GRID_ROWS; y++) {
    const row: TerrainId[] = [];
    for (let x = 0; x < GRID_COLS; x++) {
      const nx = x / (GRID_COLS - 1);
      const ny = y / (GRID_ROWS - 1);

      let maxElev = -1;
      for (const slot of slots) {
        const e = evalSlotElevation(nx, ny, slot, config);
        if (e > maxElev) maxElev = e;
      }

      if (maxElev < config.seaLevel - 0.12) {
        row.push(0); // Laut Dalam
      } else if (maxElev < config.seaLevel + 0.03) {
        row.push(1); // Air Dangkal / Laguna
      } else if (maxElev < config.seaLevel + 0.11) {
        row.push(2); // Pantai Pasir
      } else {
        row.push(3); // Padang Rumput
      }
    }
    grid.push(row);
  }

  // Tambahkan Tebing Batu & Aliran Sungai Dinamis di setiap pulau
  for (const slot of slots) {
    const slotSeed = config.seed + slot.index * 7919;
    const minGx = Math.max(2, Math.floor((slot.cx - slot.rx) * GRID_COLS));
    const maxGx = Math.min(GRID_COLS - 3, Math.ceil((slot.cx + slot.rx) * GRID_COLS));
    const minGy = Math.max(2, Math.floor((slot.cy - slot.ry) * GRID_ROWS));
    const maxGy = Math.min(GRID_ROWS - 3, Math.ceil((slot.cy + slot.ry) * GRID_ROWS));

    // Pilih titik bukit batu secara dinamis dari seed di dalam daratan pulau
    const grassTiles: { x: number; y: number }[] = [];
    for (let y = minGy; y <= maxGy; y++) {
      for (let x = minGx; x <= maxGx; x++) {
        if (grid[y][x] === 3) grassTiles.push({ x, y });
      }
    }

    if (grassTiles.length > 12) {
      const pickIdx = Math.floor(hash2D(slot.index, 41, slotSeed) * grassTiles.length);
      const peak = grassTiles[pickIdx];
      const cliffRx = config.islandCount === 1 ? 4.2 : config.islandCount === 2 ? 3.0 : 2.3;
      const cliffRy = config.islandCount === 1 ? 2.8 : 2.1;

      for (let y = minGy; y <= maxGy; y++) {
        for (let x = minGx; x <= maxGx; x++) {
          const d = Math.hypot((x - peak.x) / cliffRx, (y - peak.y) / cliffRy);
          const n = hash2D(x, y, slotSeed + 88) * 0.28;
          if (d + n < 0.98 && grid[y][x] === 3) {
            grid[y][x] = 4; // Tebing Batu
          }
        }
      }

      // Pahat aliran sungai dari kaki tebing menuju arah laut/pantai
      if (config.mode !== 'template_river_split') {
        let rx = peak.x;
        let ry = Math.min(maxGy, peak.y + Math.round(cliffRy));
        const dirX = rx < slot.cx * GRID_COLS ? 1 : -1;
        const dirY = ry < slot.cy * GRID_ROWS ? 1 : -1;

        for (let step = 0; step < 18; step++) {
          if (rx < 2 || rx >= GRID_COLS - 2 || ry < 2 || ry >= GRID_ROWS - 2) break;
          if (grid[ry][rx] === 0 || grid[ry][rx] === 1) break;
          if (grid[ry][rx] === 3 || grid[ry][rx] === 2) {
            grid[ry][rx] = 5;
          }
          const wobble = hash2D(rx, ry, slotSeed + step);
          if (wobble > 0.45) rx += dirX;
          else ry += dirY;
        }
      }
    }
  }

  return grid;
}

export function populateIslandProps(
  terrain: TerrainId[][],
  config: IslandGeneratorConfig
): MapProp[] {
  const props: MapProp[] = [];
  const occupied = new Set<string>();
  const slots = getIslandSlots(config.islandCount, config.seed);

  const addProp = (
    type: MapProp['type'],
    gx: number,
    gy: number,
    minSpacing = 1
  ) => {
    if (gx < 2 || gy < 2 || gx >= GRID_COLS - 2 || gy >= GRID_ROWS - 2) return false;
    for (let dy = -minSpacing; dy <= minSpacing; dy++) {
      for (let dx = -minSpacing; dx <= minSpacing; dx++) {
        if (occupied.has(`${gx + dx},${gy + dy}`)) return false;
      }
    }
    occupied.add(`${gx},${gy}`);
    props.push({ id: `p_${type}_${gx}_${gy}`, type, gx, gy });
    return true;
  };

  // 1. Bangun Desa/Kamp (Api Unggun, Pondok, Shelter Batu, Obor) di setiap pulau
  for (const slot of slots) {
    const slotSeed = config.seed + slot.index * 7919;
    const minGx = Math.max(3, Math.floor((slot.cx - slot.rx * 0.7) * GRID_COLS));
    const maxGx = Math.min(GRID_COLS - 4, Math.ceil((slot.cx + slot.rx * 0.7) * GRID_COLS));
    const minGy = Math.max(3, Math.floor((slot.cy - slot.ry * 0.7) * GRID_ROWS));
    const maxGy = Math.min(GRID_ROWS - 4, Math.ceil((slot.cy + slot.ry * 0.7) * GRID_ROWS));

    const candidates: { x: number; y: number }[] = [];
    for (let y = minGy; y <= maxGy; y++) {
      for (let x = minGx; x <= maxGx; x++) {
        if (terrain[y][x] === 3 || terrain[y][x] === 2) {
          candidates.push({ x, y });
        }
      }
    }

    if (candidates.length > 0) {
      const centerPick =
        candidates[Math.floor(hash2D(slot.index, 99, slotSeed) * candidates.length)];

      // Bersihkan rumput jadi area kemah berpasir kecil di sekitar api unggun
      addProp('campfire', centerPick.x, centerPick.y, 0);

      const hutOffsets = [
        [-2, -1],
        [2, -1],
        [-2, 2],
        [2, 2],
      ];
      let hutsBuilt = 0;
      for (const [ox, oy] of hutOffsets) {
        const hx = centerPick.x + ox;
        const hy = centerPick.y + oy;
        const t = terrain[hy]?.[hx];
        if ((t === 3 || t === 2) && hutsBuilt < 3) {
          const propType = hutsBuilt === 2 ? 'stone_shelter' : 'hut';
          if (addProp(propType, hx, hy, 1)) hutsBuilt++;
        }
      }

      addProp('torch', centerPick.x - 1, centerPick.y + 1, 0);
      addProp('torch', centerPick.x + 1, centerPick.y + 1, 0);

      // Tambah 1 Sumur/Pos di tepi padang rumput pulau tersebut
      const wellPick =
        candidates[Math.floor(hash2D(slot.index, 123, slotSeed) * candidates.length)];
      if (terrain[wellPick.y]?.[wellPick.x] === 3) {
        addProp('well_tower', wellPick.x, wellPick.y, 2);
      }
    }
  }

  // 2. Pasang Jembatan Kayu otomatis di titik sungai yang diapit daratan kiri-kanan
  for (let y = 3; y < GRID_ROWS - 3; y++) {
    for (let x = 3; x < GRID_COLS - 3; x++) {
      if (terrain[y][x] === 5) {
        const leftWalkable = terrain[y][x - 1] === 2 || terrain[y][x - 1] === 3;
        const rightWalkable = terrain[y][x + 1] === 2 || terrain[y][x + 1] === 3;
        if (leftWalkable && rightWalkable && hash2D(x, y, config.seed + 51) > 0.65) {
          addProp('bridge', x, y, 2);
        }
      }
    }
  }

  // 3. Pohon Kelapa & Batu Karang di Pantai Pasir
  for (let y = 2; y < GRID_ROWS - 2; y++) {
    for (let x = 2; x < GRID_COLS - 2; x++) {
      if (terrain[y][x] === 2) {
        const r = hash2D(x, y, config.seed + 31);
        if (r > 0.86) {
          addProp('palm_tree', x, y, 2);
        } else if (r < 0.024) {
          addProp('boulder', x, y, 2);
        }
      }
    }
  }

  // 4. Hutan Rimbun & Pinus di Padang Rumput
  for (let y = 2; y < GRID_ROWS - 2; y++) {
    for (let x = 2; x < GRID_COLS - 2; x++) {
      if (terrain[y][x] === 3) {
        const cluster = fbm2D(x * 0.22, y * 0.22, config.seed + 77, 2);
        const r = hash2D(x, y, config.seed + 109);

        if (cluster > 1 - config.forestDensity * 0.88 && r > 0.54) {
          const treeType = r > 0.83 ? 'pine_tree' : 'oak_tree';
          addProp(treeType, x, y, 1);
        } else if (r > 0.992) {
          addProp('torch', x, y, 2);
        } else if (r < 0.014) {
          addProp('boulder', x, y, 2);
        }
      }
    }
  }

  // 5. Ikan di Perairan Dangkal / Laguna
  for (let y = 4; y < GRID_ROWS - 4; y++) {
    for (let x = 4; x < GRID_COLS - 4; x++) {
      if (terrain[y][x] === 1 && hash2D(x, y, config.seed + 404) > 0.987) {
        addProp('fish', x, y, 2);
      }
    }
  }

  return props;
}

export function generateDefaultMarkers(
  terrain: TerrainId[][],
  props: MapProp[],
  config: IslandGeneratorConfig
): MapMarker[] {
  const slots = getIslandSlots(config.islandCount, config.seed);
  const markers: MapMarker[] = [];
  const factionMeta: { type: MapMarker['type']; label: string }[] = [
    { type: 'faction_a', label: 'Faksi A' },
    { type: 'faction_b', label: 'Faksi B' },
    { type: 'faction_c', label: 'Faksi C' },
  ];

  slots.forEach((slot, idx) => {
    const meta = factionMeta[idx];
    if (!meta) return;

    const targetX = Math.round(slot.cx * GRID_COLS);
    const targetY = Math.round(slot.cy * GRID_ROWS);
    let bestX = targetX;
    let bestY = targetY;
    let bestDist = 9999;

    for (let y = 2; y < GRID_ROWS - 2; y++) {
      for (let x = 2; x < GRID_COLS - 2; x++) {
        if (terrain[y][x] === 3 || terrain[y][x] === 2) {
          const d = Math.hypot(x - targetX, y - targetY);
          if (d < bestDist) {
            bestDist = d;
            bestX = x;
            bestY = y;
          }
        }
      }
    }

    markers.push({
      id: `m_${meta.type}`,
      label: meta.label,
      type: meta.type,
      gx: bestX,
      gy: bestY,
    });
  });

  // Tempatkan Pin Bagas di dekat api unggun/kamp pertama
  const firstCamp = props.find((p) => p.type === 'campfire');
  if (firstCamp) {
    markers.push({
      id: 'm_bagas_spot',
      label: 'Bagas',
      type: 'bagas_spot',
      gx: firstCamp.gx,
      gy: Math.max(2, firstCamp.gy - 1),
    });
  }

  return markers;
}

// ============================================================================
// HIGH-CRAFT 16-BIT PACKED PIXEL BUFFER & SPRITE MATRICES
// ============================================================================
function packRGBA(r: number, g: number, b: number, a = 255): number {
  return ((a & 0xff) << 24) | ((b & 0xff) << 16) | ((g & 0xff) << 8) | (r & 0xff);
}

const C_DEEP_1 = packRGBA(14, 42, 88);
const C_DEEP_2 = packRGBA(19, 55, 110);
const C_DEEP_GLINT = packRGBA(72, 138, 214);
const C_DEEP_SPARK = packRGBA(165, 215, 255);

const C_MID_WATER = packRGBA(28, 98, 174);
const C_SHALLOW_1 = packRGBA(52, 172, 232);
const C_SHALLOW_2 = packRGBA(78, 196, 246);
const C_SURF_FOAM = packRGBA(224, 246, 255);
const C_SURF_BRIGHT = packRGBA(255, 255, 255);

const C_SAND_WET = packRGBA(206, 168, 76);
const C_SAND_1 = packRGBA(235, 200, 108);
const C_SAND_2 = packRGBA(243, 214, 130);
const C_SAND_GRAIN = packRGBA(186, 146, 62);

const C_GRASS_EDGE = packRGBA(70, 134, 42);
const C_GRASS_1 = packRGBA(102, 176, 60);
const C_GRASS_2 = packRGBA(90, 162, 52);
const C_GRASS_LIGHT = packRGBA(124, 196, 74);
const C_GRASS_TUFT = packRGBA(58, 116, 34);
const C_FLOWER_RED = packRGBA(244, 92, 92);
const C_FLOWER_BLUE = packRGBA(96, 178, 255);
const C_FLOWER_YEL = packRGBA(252, 232, 112);

const C_CLIFF_OUTLINE = packRGBA(36, 40, 48);
const C_CLIFF_DARK = packRGBA(78, 84, 94);
const C_CLIFF_MID = packRGBA(126, 133, 144);
const C_CLIFF_TOP = packRGBA(154, 161, 172);
const C_CLIFF_CRACK = packRGBA(56, 62, 72);

const C_RIVER_1 = packRGBA(48, 166, 236);
const C_RIVER_2 = packRGBA(118, 206, 252);
const C_RIVER_FOAM = packRGBA(218, 244, 255);

interface SpriteTemplate {
  rows: string[];
  palette: Record<string, string>;
}

const SPRITE_TEMPLATES: Record<MapProp['type'], SpriteTemplate> = {
  oak_tree: {
    rows: [
      '.....OOOOOO.....',
      '...OOHHHHHHOO...',
      '..OHHHLLLLHHHO..',
      '.OHHLLLLLLLLHHO.',
      '.OHLLLLMMMMLLHO.',
      'OHLLLMMMMMMMMMHO',
      'OHLLMMMMMMMMMMDO',
      'OHLMMMMMMMMMMDDO',
      '.OHMMMMMMMMDDDO.',
      '.OOMMMMMMDDDDOO.',
      '..OODDDDDDDDOO..',
      '...OOOOOOOOOO...',
      '......OTTO......',
      '......OTTO......',
      '.....OOTTTO.....',
    ],
    palette: {
      O: '#132412',
      H: '#86EFAC',
      L: '#4ADE80',
      M: '#16A34A',
      D: '#166534',
      T: '#78350F',
    },
  },
  pine_tree: {
    rows: [
      '.......OO.......',
      '......OHHO......',
      '.....OHMMHO.....',
      '....OHMMMMDO....',
      '.....OODDDO.....',
      '....OHMMMMDO....',
      '...OHMMMMMMDO...',
      '..OHMMMMMMMMDO..',
      '....OODDDDOO....',
      '...OHMMMMMMDO...',
      '..OHMMMMMMMMDO..',
      '.OHMMMMMMMMMMDO.',
      '.OODDDDDDDDDDOO.',
      '......OTTO......',
      '.....OOTTTO.....',
    ],
    palette: {
      O: '#0F2214',
      H: '#4ADE80',
      M: '#15803D',
      D: '#14532D',
      T: '#5C2D0C',
    },
  },
  palm_tree: {
    rows: [
      '..OOOO....OOOO..',
      '.OLLLLOOOOLLLL..',
      'OLLMLLOOOOLLMLLO',
      'OLM..OOHHOO..MLO',
      '.O..OHLLLLHO..O.',
      '...OLMDOODMLO...',
      '..OLMO.OT..OLO..',
      '..OO..OTTO..OO..',
      '......OTTO......',
      '.....OTTO.......',
      '.....OTTO.......',
      '....OTTO........',
      '....OTTO........',
      '...OOTTOO.......',
    ],
    palette: {
      O: '#182414',
      H: '#86EFAC',
      L: '#4ADE80',
      M: '#16A34A',
      D: '#15803D',
      T: '#92400E',
    },
  },
  hut: {
    rows: [
      '.....OOOOOO.....',
      '...OOHHHHHHOO...',
      '..OHHLLLLLLHHO..',
      '.OHLLMMMMMMLLHO.',
      'OHLMMMMMMMMMMLHO',
      'OOMMMMMMMMMMMMOO',
      'OWWMMMMMMMMMMWWO',
      'OWWMMOOOOOOMMWWO',
      'OWWMMOSSSSOMMWWO',
      'OWWMMOSSSSOMMWWO',
      'OWWMMOSSSSOMMWWO',
      'OOOOOOOOOOOOOOOO',
    ],
    palette: {
      O: '#1C1917',
      H: '#FDE68A',
      L: '#F59E0B',
      M: '#D97706',
      W: '#92400E',
      S: '#292524',
    },
  },
  campfire: {
    rows: [
      '......OO........',
      '.....OYYO.......',
      '....OYYYYO......',
      '....OYFFYO......',
      '...OYFFFFYO.....',
      '...OFFFFFFO.....',
      '..OOOWWWWO0O....',
      '.OSSOWWWWOOSSO..',
      '.OSSSSSSSSSSSO..',
      '..OOOOOOOOOOO...',
    ],
    palette: {
      O: '#1C1917',
      Y: '#FEF08A',
      F: '#F97316',
      W: '#78350F',
      S: '#78716C',
      '0': '#44403C',
    },
  },
  stone_shelter: {
    rows: [
      '....OOOOOOOO....',
      '..OOHHHHHHHHOO..',
      '.OHHMMMMMMMMHHO.',
      'OHMMMMMMMMMMMMHO',
      'OMMMMOOOOOOMMMMO',
      'OMMMOSSSSSSOMMMO',
      'OMMMOSSSSSSOMMMO',
      'OMMMOSSSSSSOMMMO',
      'OMMMOSSSSSSOMMMO',
      'OOOOOOOOOOOOOOOO',
    ],
    palette: {
      O: '#18181B',
      H: '#D1D5DB',
      M: '#9CA3AF',
      S: '#111827',
    },
  },
  well_tower: {
    rows: [
      '....OOOOOOOO....',
      '..OOHHHHHHHHOO..',
      '.OHHMMMMMMMMHHO.',
      'OOOOOOOOOOOOOOOO',
      '..OW........WO..',
      '..OW........WO..',
      '..OW.OOOOOO.WO..',
      '.OSSOCCCCCCCSSO.',
      '.OSSSSSSSSSSSSO.',
      '.OSSSSSSSSSSSSO.',
      '..OOOOOOOOOOOO..',
    ],
    palette: {
      O: '#1C1917',
      H: '#F59E0B',
      M: '#B45309',
      W: '#78350F',
      S: '#78716C',
      C: '#38BDF8',
    },
  },
  torch: {
    rows: [
      '..OO..',
      '.OYYO.',
      '.OFFO.',
      '..OO..',
      '.OWWO.',
      '.OWWO.',
      '.OWWO.',
      '.OWWO.',
      '..OO..',
    ],
    palette: {
      O: '#1C1917',
      Y: '#FEF08A',
      F: '#F97316',
      W: '#78350F',
    },
  },
  bridge: {
    rows: [
      'OOOOOOOOOOOOOOOO',
      'OWWWWWWWWWWWWWWO',
      'OLLLLLLLLLLLLLLO',
      'OWW.OWW.OWW.OWWO',
      'OLL.OLL.OLL.OLLO',
      'OWW.OWW.OWW.OWWO',
      'OLL.OLL.OLL.OLLO',
      'OWWWWWWWWWWWWWWO',
      'OOOOOOOOOOOOOOOO',
    ],
    palette: {
      O: '#291509',
      W: '#92400E',
      L: '#D97706',
    },
  },
  boulder: {
    rows: [
      '...OOOOOO...',
      '.OOHHHHHHOO.',
      'OHHMMMMMMHHO',
      'OMMMMMMMMDDO',
      'OOMMMMMDDDDO',
      '.OOOOOOOOOO.',
    ],
    palette: {
      O: '#1E293B',
      H: '#CBD5E1',
      M: '#94A3B8',
      D: '#64748B',
    },
  },
  fish: {
    rows: [
      '..OOOO....O.',
      '.OYYYYOO.OYO',
      'OEYYYYYYOYYO',
      '.OYYYYOO.OYO',
      '..OOOO....O.',
    ],
    palette: {
      O: '#1E293B',
      Y: '#FACC15',
      E: '#0F172A',
    },
  },
};

function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  prop: MapProp,
  pxCenter: number,
  pyBottom: number
) {
  const tmpl = SPRITE_TEMPLATES[prop.type];
  if (!tmpl) return;

  const h = tmpl.rows.length;
  const w = tmpl.rows[0].length;
  const startX = Math.round(pxCenter - w / 2);
  const startY = Math.round(pyBottom - h);

  if (prop.type !== 'fish' && prop.type !== 'bridge') {
    ctx.fillStyle = 'rgba(12, 20, 14, 0.28)';
    ctx.fillRect(startX + 2, pyBottom - 2, Math.max(4, w - 4), 2);
  }

  if (prop.type === 'campfire' || prop.type === 'torch') {
    ctx.fillStyle = 'rgba(251, 146, 60, 0.24)';
    ctx.fillRect(startX - 4, startY - 3, w + 8, h + 6);
  }

  for (let r = 0; r < h; r++) {
    const line = tmpl.rows[r];
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === '.') continue;
      const color = tmpl.palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(startX + c, startY + r, 1, 1);
    }
  }
}

export function renderIslandFullCanvas(
  canvas: HTMLCanvasElement,
  terrain: TerrainId[][],
  props: MapProp[],
  markers: MapMarker[] = [],
  options: {
    showGrid?: boolean;
    showClouds?: boolean;
    minimapPosition?: IslandGeneratorConfig['minimapPosition'];
    outputScale?: number;
  } = {}
) {
  const scale = options.outputScale ?? 1;
  const minimapPos = options.minimapPosition ?? 'bottom-right';
  const nativeW = GRID_COLS * NATIVE_PX_PER_TILE; // 640
  const nativeH = GRID_ROWS * NATIVE_PX_PER_TILE; // 360

  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = nativeW;
  baseCanvas.height = nativeH;
  const bCtx = baseCanvas.getContext('2d')!;
  bCtx.imageSmoothingEnabled = false;

  const imgData = bCtx.createImageData(nativeW, nativeH);
  const buf = new Uint32Array(imgData.data.buffer);

  const elevMap: Record<TerrainId, number> = {
    0: 0.12,
    1: 0.36,
    2: 0.52,
    3: 0.72,
    4: 0.94,
    5: 0.34,
  };

  for (let py = 0; py < nativeH; py++) {
    const gyFloat = py / NATIVE_PX_PER_TILE - 0.5;
    const y0 = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(gyFloat)));
    const y1 = Math.max(0, Math.min(GRID_ROWS - 1, y0 + 1));
    const fy = smoothstep(Math.max(0, Math.min(1, gyFloat - y0)));

    for (let px = 0; px < nativeW; px++) {
      const gxFloat = px / NATIVE_PX_PER_TILE - 0.5;
      const x0 = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(gxFloat)));
      const x1 = Math.max(0, Math.min(GRID_COLS - 1, x0 + 1));
      const fx = smoothstep(Math.max(0, Math.min(1, gxFloat - x0)));

      const t00 = terrain[y0][x0];
      const t10 = terrain[y0][x1];
      const t01 = terrain[y1][x0];
      const t11 = terrain[y1][x1];

      const interpElev =
        (elevMap[t00] * (1 - fx) + elevMap[t10] * fx) * (1 - fy) +
        (elevMap[t01] * (1 - fx) + elevMap[t11] * fx) * fy;

      const microNoise = (fbm2D(px * 0.085, py * 0.085, 733, 3) - 0.5) * 0.075;
      const hVal = interpElev + microNoise;

      const centerGx = Math.min(GRID_COLS - 1, Math.floor(px / NATIVE_PX_PER_TILE));
      const centerGy = Math.min(GRID_ROWS - 1, Math.floor(py / NATIVE_PX_PER_TILE));
      const centerTile = terrain[centerGy][centerGx];
      const grain = hash2D(px, py, 911);

      let color = C_DEEP_1;

      if (centerTile === 5) {
        if (hVal > 0.43) {
          color = C_SAND_WET;
        } else {
          color = grain > 0.84 ? C_RIVER_2 : C_RIVER_1;
          if ((px + py) % 7 === 0 && grain > 0.65) color = C_RIVER_FOAM;
        }
      } else if (centerTile === 4 || hVal > 0.83) {
        if (hVal < 0.855) {
          color = C_CLIFF_OUTLINE;
        } else if (
          terrain[Math.min(GRID_ROWS - 1, centerGy + 1)][centerGx] !== 4 &&
          py % NATIVE_PX_PER_TILE >= 5
        ) {
          color = C_CLIFF_DARK;
        } else {
          const crack = fbm2D(px * 0.18, py * 0.18, 419, 2);
          if (crack > 0.72) color = C_CLIFF_CRACK;
          else if (grain > 0.62) color = C_CLIFF_TOP;
          else color = C_CLIFF_MID;
        }
      } else if (hVal < 0.23) {
        color = grain > 0.55 ? C_DEEP_2 : C_DEEP_1;
        if (py % 5 === 0 && hash2D(Math.floor(px / 4), py, 211) > 0.82) {
          color = C_DEEP_GLINT;
        } else if (grain > 0.993) {
          color = C_DEEP_SPARK;
        }
      } else if (hVal < 0.31) {
        color = C_MID_WATER;
        if (py % 6 === 0 && hash2D(Math.floor(px / 3), py, 313) > 0.84) {
          color = C_SHALLOW_1;
        }
      } else if (hVal < 0.425) {
        if (hVal >= 0.413) {
          color = grain > 0.35 ? C_SURF_BRIGHT : C_SURF_FOAM;
        } else if (hVal >= 0.402 && grain > 0.55) {
          color = C_SURF_FOAM;
        } else {
          color = grain > 0.68 ? C_SHALLOW_2 : C_SHALLOW_1;
        }
      } else if (hVal < 0.575) {
        if (hVal < 0.445) {
          color = C_SAND_WET;
        } else if (grain > 0.88) {
          color = C_SAND_GRAIN;
        } else if (grain > 0.48) {
          color = C_SAND_2;
        } else {
          color = C_SAND_1;
        }
      } else {
        if (hVal < 0.595) {
          color = grain > 0.3 ? C_GRASS_EDGE : C_SAND_1;
        } else {
          const meadow = fbm2D(px * 0.04, py * 0.04, 881, 2);
          if (meadow > 0.62) color = C_GRASS_LIGHT;
          else if (meadow < 0.38) color = C_GRASS_2;
          else color = C_GRASS_1;

          if (grain > 0.965) color = C_GRASS_TUFT;
          else if (grain < 0.004) color = C_FLOWER_RED;
          else if (grain < 0.008) color = C_FLOWER_BLUE;
          else if (grain < 0.011) color = C_FLOWER_YEL;
        }
      }

      buf[py * nativeW + px] = color;
    }
  }

  bCtx.putImageData(imgData, 0, 0);

  if (options.showGrid) {
    bCtx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    bCtx.lineWidth = 1;
    for (let x = 0; x <= nativeW; x += NATIVE_PX_PER_TILE) {
      bCtx.beginPath();
      bCtx.moveTo(x + 0.5, 0);
      bCtx.lineTo(x + 0.5, nativeH);
      bCtx.stroke();
    }
    for (let y = 0; y <= nativeH; y += NATIVE_PX_PER_TILE) {
      bCtx.beginPath();
      bCtx.moveTo(0, y + 0.5);
      bCtx.lineTo(nativeW, y + 0.5);
      bCtx.stroke();
    }
  }

  const sortedProps = [...props].sort((a, b) => a.gy - b.gy);
  for (const prop of sortedProps) {
    const cx = (prop.gx + 0.5) * NATIVE_PX_PER_TILE;
    const by = (prop.gy + 1) * NATIVE_PX_PER_TILE;
    drawPixelSprite(bCtx, prop, cx, by);
  }

  if (options.showClouds) {
    bCtx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    bCtx.fillRect(42, 208, 72, 14);
    bCtx.fillRect(54, 200, 46, 26);
    bCtx.fillRect(510, 178, 84, 16);
    bCtx.fillRect(526, 170, 52, 28);
  }

  // Pin Lokasi Faksi & Sorotan
  for (const m of markers) {
    const cx = Math.round((m.gx + 0.5) * NATIVE_PX_PER_TILE);
    const cy = Math.round((m.gy + 0.5) * NATIVE_PX_PER_TILE);
    const pinColor =
      m.type === 'faction_a'
        ? '#3B82F6'
        : m.type === 'faction_b'
          ? '#EF4444'
          : m.type === 'faction_c'
            ? '#A855F7'
            : '#F59E0B';

    bCtx.fillStyle = '#09090B';
    bCtx.fillRect(cx - 4, cy - 4, 8, 8);
    bCtx.fillStyle = pinColor;
    bCtx.fillRect(cx - 3, cy - 3, 6, 6);

    bCtx.font = 'bold 9px monospace';
    bCtx.textAlign = 'center';
    bCtx.fillStyle = '#09090B';
    bCtx.fillText(m.label, cx + 1, cy - 6);
    bCtx.fillStyle = '#FFFFFF';
    bCtx.fillText(m.label, cx, cy - 7);
  }

  // Minimap RPG dengan Posisi Fleksibel (Kanan/Kiri, Atas/Bawah)
  if (minimapPos !== 'hidden') {
    const mmW = GRID_COLS; // 80px
    const mmH = GRID_ROWS; // 45px
    const margin = 10;

    const ox =
      minimapPos === 'bottom-right' || minimapPos === 'top-right'
        ? nativeW - mmW - margin
        : margin;
    const oy =
      minimapPos === 'bottom-right' || minimapPos === 'bottom-left'
        ? nativeH - mmH - margin
        : margin;

    bCtx.fillStyle = '#451A03';
    bCtx.fillRect(ox - 3, oy - 3, mmW + 6, mmH + 6);
    bCtx.strokeStyle = '#D97706';
    bCtx.lineWidth = 1;
    bCtx.strokeRect(ox - 2.5, oy - 2.5, mmW + 5, mmH + 5);

    const miniColors: Record<TerrainId, string> = {
      0: '#103163',
      1: '#33A6E2',
      2: '#E8C568',
      3: '#64AE3B',
      4: '#838992',
      5: '#38A8EB',
    };

    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        bCtx.fillStyle = miniColors[terrain[y][x]];
        bCtx.fillRect(ox + x, oy + y, 1, 1);
      }
    }

    // Titik indikator faksi pada minimap
    for (const m of markers) {
      bCtx.fillStyle =
        m.type === 'faction_a'
          ? '#60A5FA'
          : m.type === 'faction_b'
            ? '#F87171'
            : m.type === 'faction_c'
              ? '#C084FC'
              : '#FBBF24';
      bCtx.fillRect(ox + m.gx - 1, oy + m.gy - 1, 2, 2);
    }

    bCtx.strokeStyle = '#FACC15';
    bCtx.strokeRect(ox + 1.5, oy + 1.5, mmW - 3, mmH - 3);
  }

  canvas.width = nativeW * scale;
  canvas.height = nativeH * scale;
  const outCtx = canvas.getContext('2d')!;
  outCtx.imageSmoothingEnabled = false;
  outCtx.clearRect(0, 0, canvas.width, canvas.height);
  outCtx.drawImage(baseCanvas, 0, 0, canvas.width, canvas.height);
}
