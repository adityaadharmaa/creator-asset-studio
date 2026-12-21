import {
  GRID_COLS,
  GRID_ROWS,
  IslandGeneratorConfig,
  MapMarker,
  MapProp,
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
  let elev = 1.08 - dist * 0.92 + (noise - 0.5) * 0.24;

  // Teluk bundar di bagian tengah-bawah pulau
  const lagDx = (nx - cx) / (rx * 0.44);
  const lagDy = (ny - (cy + ry * 0.24)) / (ry * 0.43);
  const lagDist = Math.sqrt(lagDx * lagDx + lagDy * lagDy);
  if (lagDist < 1.0) {
    elev -= (1.0 - lagDist) * 1.15;
  }

  // Mulut saluran sempit di bagian bawah teluk
  if (ny > cy + ry * 0.42 && ny < cy + ry * 1.08) {
    const channelDist = Math.abs(nx - cx) / (rx * 0.13);
    if (channelDist < 1.0) {
      elev -= (1.0 - channelDist) * 0.85;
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
      const n = fbm2D(nx * 6.5, ny * 4.2, config.seed, 4);

      let elev = 0;

      if (config.topology === 'horseshoe_lagoon') {
        elev = computeHorseshoeHeight(nx, ny, 0.49, 0.49, 0.34, 0.44, n);

        // 3 Pulau satelit kecil (kiri atas, kanan atas, dan tepat di depan mulut teluk bawah)
        const isletTL = Math.hypot((nx - 0.18) / 0.045, (ny - 0.16) / 0.055);
        const isletTR = Math.hypot((nx - 0.81) / 0.042, (ny - 0.22) / 0.052);
        const isletBot = Math.hypot((nx - 0.49) / 0.044, (ny - 0.91) / 0.052);
        const isletElev = Math.max(
          1.02 - isletTL * 0.85,
          1.02 - isletTR * 0.85,
          1.04 - isletBot * 0.85
        );
        elev = Math.max(elev, isletElev);
      } else if (config.topology === 'twin_horseshoe') {
        const leftIsland = computeHorseshoeHeight(nx, ny, 0.26, 0.5, 0.21, 0.4, n);
        const rightIsland = computeHorseshoeHeight(nx, ny, 0.74, 0.5, 0.21, 0.4, n);
        elev = Math.max(leftIsland, rightIsland);
      } else if (config.topology === 'river_split') {
        const dist = Math.hypot((nx - 0.5) / 0.42, (ny - 0.5) / 0.43);
        elev = 1.06 - dist * 0.95 + (n - 0.5) * 0.25;
        const riverX = 0.5 + Math.sin(ny * Math.PI * 2.5) * 0.06;
        const rCut = Math.exp(-Math.pow((nx - riverX) / 0.028, 2)) * 0.72;
        elev -= rCut;
      } else if (config.topology === 'single_island') {
        const dist = Math.hypot((nx - 0.5) / 0.4, (ny - 0.5) / 0.42);
        elev = 1.08 - dist * 0.92 + (n - 0.5) * 0.26;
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
        row.push(0); // Laut Dalam
      } else if (elev < config.seaLevel + 0.03) {
        row.push(1); // Air Dangkal / Laguna
      } else if (elev < config.seaLevel + 0.11) {
        row.push(2); // Pantai Pasir
      } else {
        row.push(3); // Padang Rumput
      }
    }
    grid.push(row);
  }

  // Tambahkan Dataran Tinggi Batu & Aliran Sungai untuk topologi teluk
  if (config.topology === 'horseshoe_lagoon') {
    // Dataran tinggi batu di kiri atas pulau
    for (let y = 5; y <= 11; y++) {
      for (let x = 23; x <= 33; x++) {
        const d = Math.hypot((x - 28) / 5.2, (y - 8) / 3.2);
        if (d < 0.95 && grid[y]?.[x] === 3) {
          grid[y][x] = 4; // Cliff
        }
      }
    }
    // Aliran sungai diagonal dari tebing batu menuju laguna tengah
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
    // Area kamp berpasir di sekitar muara sungai (x: 34..40, y: 12..16)
    for (let y = 12; y <= 16; y++) {
      for (let x = 34; x <= 40; x++) {
        if (grid[y]?.[x] === 3) {
          grid[y][x] = 2;
        }
      }
    }
  } else if (config.topology === 'single_island' || config.topology === 'river_split') {
    for (let y = 10; y <= 15; y++) {
      for (let x = 26; x <= 34; x++) {
        if (grid[y]?.[x] === 3) grid[y][x] = 4;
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
    if (gx < 1 || gy < 1 || gx >= GRID_COLS - 1 || gy >= GRID_ROWS - 1) return false;
    for (let dy = -minSpacing; dy <= minSpacing; dy++) {
      for (let dx = -minSpacing; dx <= minSpacing; dx++) {
        if (occupied.has(`${gx + dx},${gy + dy}`)) return false;
      }
    }
    occupied.add(`${gx},${gy}`);
    props.push({ id: `p_${type}_${gx}_${gy}`, type, gx, gy });
    return true;
  };

  // 1. Jika topologi Teluk Tapal Kuda, bangun Desa/Kamp utama & Jembatan seperti referensi
  if (config.topology === 'horseshoe_lagoon') {
    // Jembatan kayu menyeberangi sungai dekat kamp
    if (terrain[15]?.[36] === 5) addProp('bridge', 36, 15, 0);
    if (terrain[15]?.[37] === 5) addProp('bridge', 37, 15, 0);

    // Api unggun pusat kamp & pemukiman pondok
    addProp('campfire', 37, 13, 0);
    addProp('hut', 34, 13, 1);
    addProp('hut', 34, 16, 1);
    addProp('hut', 39, 16, 1);
    addProp('stone_shelter', 41, 13, 1);
    addProp('torch', 33, 15, 0);
    addProp('torch', 40, 14, 0);

    // Sumur / Pos Pantau di semenanjung kanan bawah
    if (terrain[35]?.[48] === 3 || terrain[35]?.[48] === 2) {
      addProp('well_tower', 48, 35, 1);
    }

    // Ikan berenang di laguna tengah
    addProp('fish', 37, 25, 1);
    addProp('fish', 39, 28, 1);
    addProp('fish', 36, 30, 1);
  }

  // 2. Tanam Pohon Kelapa di bibir pantai pasir yang bersebelahan dengan rumput/air
  for (let y = 2; y < GRID_ROWS - 2; y++) {
    for (let x = 2; x < GRID_COLS - 2; x++) {
      if (terrain[y][x] === 2) {
        const r = hash2D(x, y, config.seed + 31);
        if (r > 0.87) {
          addProp('palm_tree', x, y, 2);
        }
      }
    }
  }

  // 3. Tanam Hutan Rimbun (Oak) & Pinus berkelompok di padang rumput
  for (let y = 2; y < GRID_ROWS - 2; y++) {
    for (let x = 2; x < GRID_COLS - 2; x++) {
      if (terrain[y][x] === 3) {
        const cluster = fbm2D(x * 0.22, y * 0.22, config.seed + 77, 2);
        const r = hash2D(x, y, config.seed + 109);

        if (cluster > 1 - config.forestDensity * 0.85 && r > 0.56) {
          const treeType = r > 0.84 ? 'pine_tree' : 'oak_tree';
          addProp(treeType, x, y, 1);
        } else if (r > 0.992) {
          addProp('torch', x, y, 2);
        }
      }
    }
  }

  // 4. Ikan tambahan di air dangkal laguna
  for (let y = 4; y < GRID_ROWS - 4; y++) {
    for (let x = 4; x < GRID_COLS - 4; x++) {
      if (terrain[y][x] === 1 && hash2D(x, y, config.seed + 404) > 0.988) {
        addProp('fish', x, y, 2);
      }
    }
  }

  return props;
}

function drawSingleProp(
  ctx: CanvasRenderingContext2D,
  prop: MapProp,
  tileSize: number
) {
  const px = prop.gx * tileSize;
  const py = prop.gy * tileSize;
  const u = Math.max(1, tileSize / 12); // skala proporsional

  const rect = (ox: number, oy: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(px + ox * u),
      Math.round(py + oy * u),
      Math.max(1, Math.round(w * u)),
      Math.max(1, Math.round(h * u))
    );
  };

  if (prop.type === 'palm_tree') {
    // Bayangan pantai
    rect(3, 10, 7, 2, 'rgba(0,0,0,0.22)');
    // Batang melengkung
    rect(5, 6, 2, 5, '#78350F');
    rect(6, 4, 2, 3, '#92400E');
    // Daun palem 4 arah
    rect(2, 2, 9, 2, '#15803D');
    rect(3, 1, 7, 2, '#22C55E');
    rect(1, 4, 3, 2, '#16A34A');
    rect(9, 4, 3, 2, '#16A34A');
  } else if (prop.type === 'oak_tree') {
    rect(2, 10, 8, 2, 'rgba(0,0,0,0.25)');
    rect(5, 8, 2, 3, '#451A03');
    // Outline gelap & tajuk hijau berlapis
    rect(2, 2, 8, 7, '#14532D');
    rect(3, 1, 6, 7, '#16A34A');
    rect(3, 2, 4, 3, '#4ADE80');
  } else if (prop.type === 'pine_tree') {
    rect(3, 10, 6, 2, 'rgba(0,0,0,0.25)');
    rect(5, 9, 2, 2, '#451A03');
    rect(2, 6, 8, 3, '#14532D');
    rect(3, 4, 6, 3, '#166534');
    rect(4, 2, 4, 2, '#15803D');
    rect(5, 1, 2, 1, '#22C55E');
  } else if (prop.type === 'hut') {
    // Pondok kemah bundar jerami
    rect(1, 10, 10, 2, 'rgba(0,0,0,0.28)');
    rect(2, 4, 8, 6, '#92400E');
    rect(3, 2, 6, 6, '#D97706');
    rect(4, 2, 4, 2, '#F59E0B');
    // Pintu gelap
    rect(5, 7, 2, 3, '#1C1917');
  } else if (prop.type === 'campfire') {
    // Pendar cahaya hangat
    rect(1, 2, 10, 9, 'rgba(251, 146, 60, 0.25)');
    // Kayu bakar menyilang
    rect(3, 8, 6, 2, '#78350F');
    // Api oranye-kuning
    rect(4, 4, 4, 4, '#EA580C');
    rect(5, 3, 2, 4, '#FACC15');
  } else if (prop.type === 'stone_shelter') {
    // Kubah shelter batu
    rect(1, 10, 10, 2, 'rgba(0,0,0,0.28)');
    rect(2, 3, 8, 7, '#6B7280');
    rect(3, 2, 6, 2, '#9CA3AF');
    rect(5, 6, 2, 4, '#111827');
  } else if (prop.type === 'torch') {
    rect(2, 1, 8, 8, 'rgba(250, 204, 21, 0.25)');
    rect(5, 5, 2, 6, '#78350F');
    rect(5, 3, 2, 2, '#F97316');
    rect(5, 2, 2, 1, '#FEF08A');
  } else if (prop.type === 'well_tower') {
    rect(2, 10, 8, 2, 'rgba(0,0,0,0.28)');
    rect(3, 6, 6, 4, '#78716C');
    rect(3, 3, 1, 3, '#78350F');
    rect(8, 3, 1, 3, '#78350F');
    rect(2, 2, 8, 2, '#B45309');
    rect(4, 6, 4, 2, '#38BDF8');
  } else if (prop.type === 'bridge') {
    rect(0, 1, 12, 10, '#78350F');
    rect(0, 2, 12, 8, '#B45309');
    rect(1, 2, 2, 8, '#D97706');
    rect(5, 2, 2, 8, '#D97706');
    rect(9, 2, 2, 8, '#D97706');
  } else if (prop.type === 'fish') {
    rect(3, 5, 5, 2, '#FACC15');
    rect(8, 4, 2, 4, '#F59E0B');
    rect(4, 5, 1, 1, '#1E293B');
  }
}

export function renderIslandFullCanvas(
  canvas: HTMLCanvasElement,
  terrain: TerrainId[][],
  props: MapProp[],
  tileSize: number,
  markers: MapMarker[] = [],
  options: {
    showGrid?: boolean;
    showClouds?: boolean;
    showMinimap?: boolean;
  } = {}
) {
  canvas.width = GRID_COLS * tileSize;
  canvas.height = GRID_ROWS * tileSize;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;

  const u = Math.max(1, Math.floor(tileSize / 8));

  // PASS 1: Render Medan & Garis Buih Ombak Putih Otomatis
  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      const t = terrain[y]?.[x] ?? 0;
      const px = x * tileSize;
      const py = y * tileSize;
      const h = hash2D(x, y, 991);

      if (t === 0) {
        ctx.fillStyle = '#113264';
        ctx.fillRect(px, py, tileSize, tileSize);
        if (h > 0.78) {
          ctx.fillStyle = '#2563EB';
          ctx.fillRect(px + u * 2, py + u * 4, u * 3, u);
        } else if (h < 0.08) {
          ctx.fillStyle = '#93C5FD';
          ctx.fillRect(px + u * 3, py + u * 3, u * 2, u);
        }
      } else if (t === 1) {
        ctx.fillStyle = '#2B8CBE';
        ctx.fillRect(px, py, tileSize, tileSize);
        if (h > 0.72) {
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(px + u * 2, py + u * 3, u * 4, u);
        }

        // Buih ombak putih otomatis di sisi yang berbatasan dengan pasir (t === 2)
        const foamSize = Math.max(2, Math.round(tileSize * 0.16));
        ctx.fillStyle = '#E0F2FE';
        if (terrain[y - 1]?.[x] === 2) ctx.fillRect(px, py, tileSize, foamSize);
        if (terrain[y + 1]?.[x] === 2)
          ctx.fillRect(px, py + tileSize - foamSize, tileSize, foamSize);
        if (terrain[y]?.[x - 1] === 2) ctx.fillRect(px, py, foamSize, tileSize);
        if (terrain[y]?.[x + 1] === 2)
          ctx.fillRect(px + tileSize - foamSize, py, foamSize, tileSize);
      } else if (t === 2) {
        ctx.fillStyle = '#E8C568';
        ctx.fillRect(px, py, tileSize, tileSize);
        if (h > 0.62) {
          ctx.fillStyle = '#D4AC4E';
          ctx.fillRect(px + u * 2, py + u * 5, u * 2, u);
        }
      } else if (t === 3) {
        ctx.fillStyle = h > 0.5 ? '#65AD3B' : '#5C9F34';
        ctx.fillRect(px, py, tileSize, tileSize);
        if (h > 0.74) {
          ctx.fillStyle = '#7EC444';
          ctx.fillRect(px + u * 2, py + u * 2, u * 2, u * 2);
        }
        // Bunga liar kecil warna-warni
        if (h > 0.94) {
          ctx.fillStyle = '#F87171';
          ctx.fillRect(px + u * 4, py + u * 4, u, u);
        } else if (h < 0.04) {
          ctx.fillStyle = '#60A5FA';
          ctx.fillRect(px + u * 3, py + u * 5, u, u);
        }
      } else if (t === 4) {
        // Dataran tinggi batu + dinding tebing 2.5D di sisi selatan
        ctx.fillStyle = '#7D828A';
        ctx.fillRect(px, py, tileSize, tileSize);
        ctx.fillStyle = '#9CA3AF';
        ctx.fillRect(px + u, py + u, u * 5, u * 2);
        if (terrain[y + 1]?.[x] !== 4) {
          ctx.fillStyle = '#4B5563';
          ctx.fillRect(px, py + Math.round(tileSize * 0.65), tileSize, Math.round(tileSize * 0.35));
        }
      } else if (t === 5) {
        // Aliran sungai biru cerah dengan kilau arus
        ctx.fillStyle = '#38A3E8';
        ctx.fillRect(px, py, tileSize, tileSize);
        ctx.fillStyle = '#BAE6FD';
        ctx.fillRect(px + u * 2, py + u * 3, u * 3, u);
      }

      if (options.showGrid && tileSize >= 10) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, tileSize - 1, tileSize - 1);
      }
    }
  }

  // PASS 2: Urutkan Props berdasarkan Y (Y-Sorting) agar tumpang tindih 2.5D natural
  const sortedProps = [...props].sort((a, b) => a.gy - b.gy);
  for (const prop of sortedProps) {
    drawSingleProp(ctx, prop, tileSize);
  }

  // PASS 3: Awan Tipis Melayang (Opsional)
  if (options.showClouds) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    const w = canvas.width;
    const h = canvas.height;
    ctx.beginPath();
    ctx.ellipse(w * 0.14, h * 0.62, w * 0.08, h * 0.045, 0, 0, Math.PI * 2);
    ctx.ellipse(w * 0.86, h * 0.56, w * 0.09, h * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // PASS 4: Pin Lokasi Faksi & Sorotan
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

    if (tileSize >= 10) {
      ctx.font = `bold ${Math.max(10, Math.round(tileSize * 0.85))}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#09090B';
      ctx.fillText(m.label, cx + 1, cy - tileSize * 0.5 + 1);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(m.label, cx, cy - tileSize * 0.5);
    }
  }

  // PASS 5: Minimap RPG Pojok Kanan Bawah (Opsional)
  if (options.showMinimap) {
    const mmScale = Math.max(2, Math.floor(tileSize / 6));
    const mmW = GRID_COLS * mmScale;
    const mmH = GRID_ROWS * mmScale;
    const pad = Math.round(tileSize * 0.8);
    const ox = canvas.width - mmW - pad;
    const oy = canvas.height - mmH - pad;

    ctx.fillStyle = '#451A03';
    ctx.fillRect(ox - 4, oy - 4, mmW + 8, mmH + 8);
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox - 4, oy - 4, mmW + 8, mmH + 8);

    const miniColors: Record<TerrainId, string> = {
      0: '#113264',
      1: '#2B8CBE',
      2: '#E8C568',
      3: '#65AD3B',
      4: '#7D828A',
      5: '#38A3E8',
    };

    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        ctx.fillStyle = miniColors[terrain[y][x]];
        ctx.fillRect(ox + x * mmScale, oy + y * mmScale, mmScale, mmScale);
      }
    }

    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ox + 2, oy + 2, mmW - 4, mmH - 4);
  }
}
