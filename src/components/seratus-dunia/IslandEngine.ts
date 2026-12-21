import {
  GRID_COLS,
  GRID_ROWS,
  IslandGeneratorConfig,
  MapMarker,
  MapProp,
  NATIVE_PX_PER_TILE,
  TerrainId,
} from '@/types/seratus-dunia-island';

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

function packRGBA(r: number, g: number, b: number, a = 255): number {
  return ((a & 0xff) << 24) | ((b & 0xff) << 16) | ((g & 0xff) << 8) | (r & 0xff);
}

// Palet Warna 16-Bit RPG Terkurasi (Packed ABGR Little-Endian untuk Uint32Array)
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

function computeHorseshoeHeight(
  nx: number,
  ny: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  noise: number
): number {
  const dx = (nx - cx) / rx;
  const dy = (ny - cy) / ry;
  const dist = Math.sqrt(dx * dx + dy * dy);
  let elev = 1.08 - dist * 0.9 + (noise - 0.5) * 0.22;

  const lagDx = (nx - cx) / (rx * 0.45);
  const lagDy = (ny - (cy + ry * 0.25)) / (ry * 0.44);
  const lagDist = Math.sqrt(lagDx * lagDx + lagDy * lagDy);
  if (lagDist < 1.0) {
    elev -= (1.0 - lagDist) * 1.18;
  }

  if (ny > cy + ry * 0.4 && ny < cy + ry * 1.1) {
    const channelDist = Math.abs(nx - cx) / (rx * 0.13);
    if (channelDist < 1.0) {
      elev -= (1.0 - channelDist) * 0.88;
    }
  }

  return elev;
}

export function generateIslandTerrain(config: IslandGeneratorConfig): TerrainId[][] {
  const grid: TerrainId[][] = [];

  for (let y = 0; y < GRID_ROWS; y++) {
    const row: TerrainId[] = [];
    for (let x = 0; x < GRID_COLS; x++) {
      const nx = x / (GRID_COLS - 1);
      const ny = y / (GRID_ROWS - 1);
      const n = fbm2D(nx * 6.2, ny * 4.0, config.seed, 4);

      let elev = 0;

      if (config.topology === 'horseshoe_lagoon') {
        elev = computeHorseshoeHeight(nx, ny, 0.49, 0.49, 0.34, 0.44, n);
        const isletTL = Math.hypot((nx - 0.17) / 0.045, (ny - 0.16) / 0.055);
        const isletTR = Math.hypot((nx - 0.81) / 0.042, (ny - 0.22) / 0.052);
        const isletBot = Math.hypot((nx - 0.49) / 0.044, (ny - 0.91) / 0.052);
        elev = Math.max(
          elev,
          1.03 - isletTL * 0.85,
          1.03 - isletTR * 0.85,
          1.05 - isletBot * 0.85
        );
      } else if (config.topology === 'twin_horseshoe') {
        const leftIsland = computeHorseshoeHeight(nx, ny, 0.26, 0.5, 0.21, 0.4, n);
        const rightIsland = computeHorseshoeHeight(nx, ny, 0.74, 0.5, 0.21, 0.4, n);
        elev = Math.max(leftIsland, rightIsland);
      } else if (config.topology === 'river_split') {
        const dist = Math.hypot((nx - 0.5) / 0.42, (ny - 0.5) / 0.43);
        elev = 1.06 - dist * 0.95 + (n - 0.5) * 0.24;
        const riverX = 0.5 + Math.sin(ny * Math.PI * 2.5) * 0.06;
        const rCut = Math.exp(-Math.pow((nx - riverX) / 0.028, 2)) * 0.74;
        elev -= rCut;
      } else if (config.topology === 'single_island') {
        const dist = Math.hypot((nx - 0.5) / 0.4, (ny - 0.5) / 0.42);
        elev = 1.08 - dist * 0.9 + (n - 0.5) * 0.25;
      } else {
        const centers = [
          [0.24, 0.28],
          [0.75, 0.27],
          [0.5, 0.5],
          [0.26, 0.74],
          [0.74, 0.73],
        ];
        for (const [cx, cy] of centers) {
          const d = Math.hypot((nx - cx) / 0.16, (ny - cy) / 0.19);
          elev = Math.max(elev, 1.04 - d * 0.9 + (n - 0.5) * 0.22);
        }
      }

      if (elev < config.seaLevel - 0.12) {
        row.push(0);
      } else if (elev < config.seaLevel + 0.03) {
        row.push(1);
      } else if (elev < config.seaLevel + 0.11) {
        row.push(2);
      } else {
        row.push(3);
      }
    }
    grid.push(row);
  }

  if (config.topology === 'horseshoe_lagoon') {
    for (let y = 5; y <= 11; y++) {
      for (let x = 23; x <= 33; x++) {
        const d = Math.hypot((x - 28) / 5.2, (y - 8) / 3.2);
        if (d < 0.95 && grid[y]?.[x] === 3) {
          grid[y][x] = 4;
        }
      }
    }
    for (let step = 0; step <= 11; step++) {
      const rx = 31 + Math.round(step * 0.48);
      const ry = 9 + step;
      if (grid[ry] && grid[ry][rx] !== undefined && grid[ry][rx] !== 1) {
        grid[ry][rx] = 5;
        if (grid[ry][rx + 1] !== undefined && grid[ry][rx + 1] === 3) {
          grid[ry][rx + 1] = 5;
        }
      }
    }
    for (let y = 12; y <= 16; y++) {
      for (let x = 34; x <= 40; x++) {
        if (grid[y]?.[x] === 3) {
          grid[y][x] = 2;
        }
      }
    }
  } else if (config.topology === 'single_island' || config.topology === 'river_split') {
    for (let y = 9; y <= 14; y++) {
      for (let x = 25; x <= 34; x++) {
        const d = Math.hypot((x - 29.5) / 4.8, (y - 11.5) / 2.8);
        if (d < 0.95 && grid[y]?.[x] === 3) grid[y][x] = 4;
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

  if (config.topology === 'horseshoe_lagoon') {
    if (terrain[15]?.[36] === 5) addProp('bridge', 36, 15, 0);
    if (terrain[15]?.[37] === 5) addProp('bridge', 37, 15, 0);

    addProp('campfire', 37, 13, 0);
    addProp('hut', 34, 13, 1);
    addProp('hut', 34, 16, 1);
    addProp('hut', 39, 16, 1);
    addProp('stone_shelter', 41, 13, 1);
    addProp('torch', 33, 15, 0);
    addProp('torch', 40, 14, 0);

    if (terrain[35]?.[48] === 3 || terrain[35]?.[48] === 2) {
      addProp('well_tower', 48, 35, 1);
    }

    addProp('fish', 37, 25, 1);
    addProp('fish', 39, 28, 1);
    addProp('fish', 36, 30, 1);
  }

  for (let y = 2; y < GRID_ROWS - 2; y++) {
    for (let x = 2; x < GRID_COLS - 2; x++) {
      if (terrain[y][x] === 2) {
        const r = hash2D(x, y, config.seed + 31);
        if (r > 0.86) {
          addProp('palm_tree', x, y, 2);
        } else if (r < 0.025) {
          addProp('boulder', x, y, 2);
        }
      }
    }
  }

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

  for (let y = 4; y < GRID_ROWS - 4; y++) {
    for (let x = 4; x < GRID_COLS - 4; x++) {
      if (terrain[y][x] === 1 && hash2D(x, y, config.seed + 404) > 0.988) {
        addProp('fish', x, y, 2);
      }
    }
  }

  return props;
}

// ============================================================================
// HIGH-CRAFT 16-BIT SPRITE MATRICES (1px Pixel-by-Pixel dengan Outline Gelap)
// ============================================================================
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

  // Bayangan oval lembut di bawah objek darat
  if (prop.type !== 'fish' && prop.type !== 'bridge') {
    ctx.fillStyle = 'rgba(12, 20, 14, 0.28)';
    ctx.fillRect(startX + 2, pyBottom - 2, Math.max(4, w - 4), 2);
  }

  // Pendar cahaya hangat untuk Api Unggun & Obor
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
    showMinimap?: boolean;
    outputScale?: number;
  } = {}
) {
  const scale = options.outputScale ?? 1;
  const nativeW = GRID_COLS * NATIVE_PX_PER_TILE; // 640
  const nativeH = GRID_ROWS * NATIVE_PX_PER_TILE; // 360

  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = nativeW;
  baseCanvas.height = nativeH;
  const bCtx = baseCanvas.getContext('2d')!;
  bCtx.imageSmoothingEnabled = false;

  // PASS 1: Sub-Pixel Terrain Buffer (640x360) dengan Coastline Organik & Seafoam
  const imgData = bCtx.createImageData(nativeW, nativeH);
  const buf = new Uint32Array(imgData.data.buffer);

  // Petakan TerrainId ke nilai elevasi kontinu agar interpolasi sub-piksel mulus & organik
  const elevMap: Record<TerrainId, number> = {
    0: 0.12, // deep_water
    1: 0.36, // shallow_water
    2: 0.52, // sand
    3: 0.72, // grass
    4: 0.94, // cliff
    5: 0.34, // river (air)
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

      const e00 = elevMap[t00];
      const e10 = elevMap[t10];
      const e01 = elevMap[t01];
      const e11 = elevMap[t11];

      const interpElev =
        (e00 * (1 - fx) + e10 * fx) * (1 - fy) +
        (e01 * (1 - fx) + e11 * fx) * fy;

      // Micro-noise 16-bit untuk memecah garis tepi jadi piksel alami
      const microNoise =
        (fbm2D(px * 0.085, py * 0.085, 733, 3) - 0.5) * 0.075;
      const hVal = interpElev + microNoise;

      const centerGx = Math.min(GRID_COLS - 1, Math.floor(px / NATIVE_PX_PER_TILE));
      const centerGy = Math.min(GRID_ROWS - 1, Math.floor(py / NATIVE_PX_PER_TILE));
      const centerTile = terrain[centerGy][centerGx];
      const grain = hash2D(px, py, 911);

      let color = C_DEEP_1;

      if (centerTile === 5) {
        // Sungai berliku dengan tepian pasir tipis & kilau arus
        if (hVal > 0.43) {
          color = C_SAND_WET;
        } else {
          color = grain > 0.84 ? C_RIVER_2 : C_RIVER_1;
          if ((px + py) % 7 === 0 && grain > 0.65) color = C_RIVER_FOAM;
        }
      } else if (centerTile === 4 || hVal > 0.83) {
        // Tebing batu bertingkat dengan bayangan sisi selatan & retakan
        if (hVal < 0.855) {
          color = C_CLIFF_OUTLINE;
        } else if (terrain[Math.min(GRID_ROWS - 1, centerGy + 1)][centerGx] !== 4 && py % NATIVE_PX_PER_TILE >= 5) {
          color = C_CLIFF_DARK;
        } else {
          const crack = fbm2D(px * 0.18, py * 0.18, 419, 2);
          if (crack > 0.72) color = C_CLIFF_CRACK;
          else if (grain > 0.62) color = C_CLIFF_TOP;
          else color = C_CLIFF_MID;
        }
      } else if (hVal < 0.23) {
        // Laut Dalam dengan riak ombak horizontal 16-bit
        color = grain > 0.55 ? C_DEEP_2 : C_DEEP_1;
        if (py % 5 === 0 && hash2D(Math.floor(px / 4), py, 211) > 0.82) {
          color = C_DEEP_GLINT;
        } else if (grain > 0.993) {
          color = C_DEEP_SPARK;
        }
      } else if (hVal < 0.31) {
        // Perairan Pesisir Menengah
        color = C_MID_WATER;
        if (py % 6 === 0 && hash2D(Math.floor(px / 3), py, 313) > 0.84) {
          color = C_SHALLOW_1;
        }
      } else if (hVal < 0.425) {
        // Air Dangkal / Laguna + Buih Ombak Putih di bibir pantai (0.405..0.425)
        if (hVal >= 0.413) {
          color = grain > 0.35 ? C_SURF_BRIGHT : C_SURF_FOAM;
        } else if (hVal >= 0.402 && grain > 0.55) {
          color = C_SURF_FOAM;
        } else {
          color = grain > 0.68 ? C_SHALLOW_2 : C_SHALLOW_1;
        }
      } else if (hVal < 0.575) {
        // Pantai Pasir Emas dengan pasir basah di tepi air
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
        // Padang Rumput Subur dengan Dither Tepi & Bunga Liar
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

  // Grid Editor Opsional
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

  // PASS 2: Y-Sorted High-Craft Pixel Sprites (Pohon, Pondok, Api Unggun, dll.)
  const sortedProps = [...props].sort((a, b) => a.gy - b.gy);
  for (const prop of sortedProps) {
    const cx = (prop.gx + 0.5) * NATIVE_PX_PER_TILE;
    const by = (prop.gy + 1) * NATIVE_PX_PER_TILE;
    drawPixelSprite(bCtx, prop, cx, by);
  }

  // PASS 3: Awan Tipis Melayang di atas Laut & Tepi Pulau
  if (options.showClouds) {
    bCtx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    bCtx.fillRect(42, 208, 72, 14);
    bCtx.fillRect(54, 200, 46, 26);
    bCtx.fillRect(510, 178, 84, 16);
    bCtx.fillRect(526, 170, 52, 28);
  }

  // PASS 4: Pin Lokasi Faksi & Sorotan
  for (const m of markers) {
    const cx = Math.round((m.gx + 0.5) * NATIVE_PX_PER_TILE);
    const cy = Math.round((m.gy + 0.5) * NATIVE_PX_PER_TILE);
    const pinColor =
      m.type === 'faction_a'
        ? '#3B82F6'
        : m.type === 'faction_b'
          ? '#EF4444'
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

  // PASS 5: Minimap RPG Pojok Kanan Bawah
  if (options.showMinimap) {
    const mmW = GRID_COLS; // 80px
    const mmH = GRID_ROWS; // 45px
    const ox = nativeW - mmW - 10;
    const oy = nativeH - mmH - 10;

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

    bCtx.strokeStyle = '#FACC15';
    bCtx.strokeRect(ox + 1.5, oy + 1.5, mmW - 3, mmH - 3);
  }

  // Salin ke kanvas output dengan integer scaling tajam (1x = 640x360, 3x = 1920x1080)
  canvas.width = nativeW * scale;
  canvas.height = nativeH * scale;
  const outCtx = canvas.getContext('2d')!;
  outCtx.imageSmoothingEnabled = false;
  outCtx.clearRect(0, 0, canvas.width, canvas.height);
  outCtx.drawImage(baseCanvas, 0, 0, canvas.width, canvas.height);
}
