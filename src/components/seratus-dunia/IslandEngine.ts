import {
  GRID_COLS,
  GRID_ROWS,
  IslandGeneratorConfig,
  MapMarker,
  TILE_DEFS,
  TileId,
} from '@/types/seratus-dunia-island';

function hash2D(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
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
    freq *= 2.05;
  }
  return value / norm;
}

function computeTopologyMask(
  nx: number,
  ny: number,
  topology: IslandGeneratorConfig['topology']
): number {
  // nx, ny dalam rentang 0..1
  if (topology === 'single_island') {
    const dx = (nx - 0.5) * 1.15;
    const dy = (ny - 0.5) * 1.15;
    const d = Math.sqrt(dx * dx + dy * dy);
    return Math.max(0, 1 - d * 2.1);
  }

  if (topology === 'twin_factions') {
    const dLeft = Math.hypot((nx - 0.27) * 1.35, (ny - 0.5) * 1.15);
    const dRight = Math.hypot((nx - 0.73) * 1.35, (ny - 0.5) * 1.15);
    const leftMask = Math.max(0, 1 - dLeft * 2.55);
    const rightMask = Math.max(0, 1 - dRight * 2.55);
    // Selat pemisah di tengah (x = 0.5)
    const straitCut = Math.exp(-Math.pow((nx - 0.5) / 0.055, 2)) * 0.65;
    return Math.max(0, Math.max(leftMask, rightMask) - straitCut);
  }

  if (topology === 'river_split') {
    const d = Math.hypot((nx - 0.5) * 1.05, (ny - 0.5) * 1.1);
    const base = Math.max(0, 1 - d * 1.95);
    const riverCenter = 0.5 + Math.sin(ny * Math.PI * 3) * 0.065;
    const riverCut = Math.exp(-Math.pow((nx - riverCenter) / 0.036, 2)) * 0.75;
    return Math.max(0, base - riverCut);
  }

  if (topology === 'atoll_ring') {
    const d = Math.hypot((nx - 0.5) * 1.1, (ny - 0.5) * 1.1);
    const ring = 1 - Math.abs(d - 0.27) * 4.5;
    return Math.max(0, ring);
  }

  // archipelago
  const centers = [
    [0.24, 0.3],
    [0.74, 0.28],
    [0.5, 0.52],
    [0.28, 0.74],
    [0.75, 0.72],
  ];
  let best = 0;
  for (const [cx, cy] of centers) {
    const d = Math.hypot((nx - cx) * 1.2, (ny - cy) * 1.2);
    best = Math.max(best, Math.max(0, 1 - d * 4.1));
  }
  return best;
}

export function generateIslandGrid(config: IslandGeneratorConfig): TileId[][] {
  const grid: TileId[][] = [];

  for (let y = 0; y < GRID_ROWS; y++) {
    const row: TileId[] = [];
    for (let x = 0; x < GRID_COLS; x++) {
      const nx = x / (GRID_COLS - 1);
      const ny = y / (GRID_ROWS - 1);

      const noise = fbm2D(nx * 5.2, ny * 3.4, config.seed, 4);
      const moisture = fbm2D(nx * 6.5 + 11.3, ny * 4.5 + 7.1, config.seed + 555, 3);
      const mask = computeTopologyMask(nx, ny, config.topology);

      const elevation = mask * 0.72 + noise * 0.42 - 0.12;

      if (elevation < config.seaLevel - 0.11) {
        row.push(0); // Laut Dalam
      } else if (elevation < config.seaLevel) {
        row.push(1); // Air Dangkal
      } else if (elevation < config.seaLevel + 0.055) {
        row.push(2); // Pantai Pasir
      } else if (elevation > config.mountainLevel) {
        row.push(5); // Gunung / Batu
      } else if (moisture > 1 - config.forestDensity) {
        row.push(4); // Hutan Lebat
      } else {
        row.push(3); // Padang Rumput
      }
    }
    grid.push(row);
  }

  return grid;
}

export function renderIslandToCanvas(
  canvas: HTMLCanvasElement,
  grid: TileId[][],
  tileSize: number,
  markers: MapMarker[] = [],
  showGridLines: boolean = false
) {
  canvas.width = GRID_COLS * tileSize;
  canvas.height = GRID_ROWS * tileSize;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;

  const u = Math.max(1, Math.floor(tileSize / 8)); // unit sub-piksel 16-bit

  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      const tile = grid[y]?.[x] ?? 0;
      const px = x * tileSize;
      const py = y * tileSize;
      const h = hash2D(x, y, 991);

      ctx.fillStyle = TILE_DEFS[tile].color;
      ctx.fillRect(px, py, tileSize, tileSize);

      // Detail tekstur 16-bit deterministik per bioma
      if (tile === 0) {
        if (h > 0.76) {
          ctx.fillStyle = '#2563EB';
          ctx.fillRect(px + u * 2, py + u * 4, u * 3, u);
        }
      } else if (tile === 1) {
        if (h > 0.65) {
          ctx.fillStyle = '#60A5FA';
          ctx.fillRect(px + u * 2, py + u * 3, u * 4, u);
        }
      } else if (tile === 2) {
        if (h > 0.58) {
          ctx.fillStyle = '#CA8A04';
          ctx.fillRect(px + u * 3, py + u * 5, u * 2, u);
        }
      } else if (tile === 3) {
        if (h > 0.52) {
          ctx.fillStyle = '#65A30D';
          ctx.fillRect(px + u * 2, py + u * 3, u, u * 2);
          ctx.fillRect(px + u * 5, py + u * 5, u, u);
        }
      } else if (tile === 4) {
        // Batang & Kanopi Pohon Pixel Art
        ctx.fillStyle = '#451A03';
        ctx.fillRect(px + u * 3, py + u * 5, u * 2, u * 3);
        ctx.fillStyle = '#15803D';
        ctx.fillRect(px + u, py + u * 2, u * 6, u * 4);
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(px + u * 2, py + u, u * 4, u * 2);
      } else if (tile === 5) {
        // Tekstur Tebing Batu
        ctx.fillStyle = '#A8A29E';
        ctx.fillRect(px + u, py + u, u * 4, u * 2);
        ctx.fillStyle = '#292524';
        ctx.fillRect(px + u * 3, py + u * 5, u * 4, u * 2);
      } else if (tile === 6) {
        // Papan Jembatan Kayu
        ctx.fillStyle = '#78350F';
        ctx.fillRect(px, py, tileSize, u);
        ctx.fillRect(px, py + tileSize - u, tileSize, u);
        ctx.fillStyle = '#D97706';
        ctx.fillRect(px + u, py + u * 2, u * 2, u * 4);
        ctx.fillRect(px + u * 5, py + u * 2, u * 2, u * 4);
      }

      if (showGridLines && tileSize >= 10) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, tileSize - 1, tileSize - 1);
      }
    }
  }

  // Gambar Pin Marker jika ada
  for (const m of markers) {
    const cx = (m.gx + 0.5) * tileSize;
    const cy = (m.gy + 0.5) * tileSize;
    const pinColor =
      m.type === 'faction_a'
        ? '#3B82F6'
        : m.type === 'faction_b'
          ? '#EF4444'
          : '#F59E0B';

    ctx.fillStyle = '#09090B';
    ctx.fillRect(cx - u * 3, cy - u * 3, u * 6, u * 6);
    ctx.fillStyle = pinColor;
    ctx.fillRect(cx - u * 2, cy - u * 2, u * 4, u * 4);

    if (tileSize >= 12) {
      ctx.font = `bold ${Math.max(10, Math.round(tileSize * 0.72))}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#09090B';
      ctx.fillText(m.label, cx + 1, cy - tileSize * 0.45 + 1);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(m.label, cx, cy - tileSize * 0.45);
    }
  }
}
