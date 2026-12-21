'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Shuffle,
  Paintbrush,
  Eye,
  MapPin,
  Undo2,
  Download,
  Copy,
  Check,
  Grid,
} from 'lucide-react';
import {
  DEFAULT_ISLAND_CONFIG,
  DEFAULT_MARKERS,
  GRID_COLS,
  GRID_ROWS,
  IslandGeneratorConfig,
  IslandTopologyId,
  MapMarker,
  MarkerType,
  TILE_DEFS,
  TileId,
  TOPOLOGY_OPTIONS,
} from '@/types/seratus-dunia-island';
import {
  generateIslandGrid,
  renderIslandToCanvas,
} from '@/components/seratus-dunia/IslandEngine';

type InteractionTool = 'view' | 'paint' | 'marker';

export default function IslandGeneratorTab() {
  const [config, setConfig] = useState<IslandGeneratorConfig>(DEFAULT_ISLAND_CONFIG);
  const [grid, setGrid] = useState<TileId[][]>(() =>
    generateIslandGrid(DEFAULT_ISLAND_CONFIG)
  );
  const [history, setHistory] = useState<TileId[][][]>([]);
  const [markers, setMarkers] = useState<MapMarker[]>(DEFAULT_MARKERS);

  const [tool, setTool] = useState<InteractionTool>('paint');
  const [selectedTile, setSelectedTile] = useState<TileId>(6); // Default Jembatan Kayu
  const [brushRadius, setBrushRadius] = useState<number>(1);
  const [activeMarkerType, setActiveMarkerType] = useState<MarkerType>('bagas_spot');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [includeMarkersInPng, setIncludeMarkersInPng] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);

  // Render ulang viewport saat grid/marker/gridLines berubah
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderIslandToCanvas(canvas, grid, 16, markers, showGrid);
  }, [grid, markers, showGrid]);

  const regenerateProcedural = (nextCfg: IslandGeneratorConfig) => {
    setConfig(nextCfg);
    setHistory([]);
    setGrid(generateIslandGrid(nextCfg));
  };

  const handleRandomSeed = () => {
    const nextSeed = Math.floor(100000 + Math.random() * 899999);
    regenerateProcedural({ ...config, seed: nextSeed });
  };

  const pushHistory = (currentGrid: TileId[][]) => {
    setHistory((prev) => [...prev.slice(-14), currentGrid.map((row) => [...row])]);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setGrid(previous);
  };

  const getGridCoordsFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = GRID_COLS / rect.width;
    const scaleY = GRID_ROWS / rect.height;
    const gx = Math.floor((e.clientX - rect.left) * scaleX);
    const gy = Math.floor((e.clientY - rect.top) * scaleY);
    if (gx < 0 || gy < 0 || gx >= GRID_COLS || gy >= GRID_ROWS) return null;
    return { gx, gy };
  };

  const applyPaintAt = (gx: number, gy: number) => {
    setGrid((prev) => {
      const next = prev.map((r) => [...r]);
      const offset = brushRadius === 1 ? 0 : 1;
      for (let dy = -offset; dy <= offset; dy++) {
        for (let dx = -offset; dx <= offset; dx++) {
          const tx = gx + dx;
          const ty = gy + dy;
          if (tx >= 0 && ty >= 0 && tx < GRID_COLS && ty < GRID_ROWS) {
            next[ty][tx] = selectedTile;
          }
        }
      }
      return next;
    });
  };

  const placeMarkerAt = (gx: number, gy: number) => {
    const labelMap: Record<MarkerType, string> = {
      faction_a: 'Faksi A',
      faction_b: 'Faksi B',
      bagas_spot: 'Bagas',
    };
    setMarkers((prev) => {
      const filtered = prev.filter((m) => m.type !== activeMarkerType);
      return [
        ...filtered,
        {
          id: `m_${activeMarkerType}`,
          label: labelMap[activeMarkerType],
          type: activeMarkerType,
          gx,
          gy,
        },
      ];
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool === 'view') return;
    const coords = getGridCoordsFromPointer(e);
    if (!coords) return;

    if (tool === 'paint') {
      pushHistory(grid);
      isDrawingRef.current = true;
      applyPaintAt(coords.gx, coords.gy);
    } else if (tool === 'marker') {
      placeMarkerAt(coords.gx, coords.gy);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool !== 'paint' || !isDrawingRef.current) return;
    const coords = getGridCoordsFromPointer(e);
    if (!coords) return;
    applyPaintAt(coords.gx, coords.gy);
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
  };

  const buildTilemapJson = () => {
    return JSON.stringify(
      {
        channel: 'seratus-dunia',
        assetType: '16bit-island-tilemap',
        mapName: config.mapName,
        seed: config.seed,
        topology: config.topology,
        gridCols: GRID_COLS,
        gridRows: GRID_ROWS,
        recommendedResolution: { width: 1920, height: 1080, tileSizePx: 30 },
        legend: Object.values(TILE_DEFS).reduce(
          (acc, t) => {
            acc[t.id] = { key: t.key, walkable: t.walkable, color: t.color };
            return acc;
          },
          {} as Record<number, { key: string; walkable: boolean; color: string }>
        ),
        markers,
        tiles: grid,
      },
      null,
      2
    );
  };

  const handleDownloadFullHdPng = () => {
    const exportCanvas = document.createElement('canvas');
    // 64x36 * 30px = 1920x1080 Full HD tajam!
    renderIslandToCanvas(
      exportCanvas,
      grid,
      30,
      includeMarkersInPng ? markers : [],
      false
    );
    exportCanvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${config.mapName || 'pulau'}_1920x1080.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  const handleDownloadJson = () => {
    const blob = new Blob([buildTilemapJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.mapName || 'pulau'}_tilemap.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(buildTilemapJson());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* PANEL KIRI: Seed, Topologi & Parameter Geografis */}
      <section className="lg:col-span-3 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-4 h-fit">
        <div>
          <label className="text-xs font-medium text-zinc-400 block mb-1">
            Nama Peta / Episode
          </label>
          <input
            type="text"
            value={config.mapName}
            onChange={(e) => setConfig((p) => ({ ...p, mapName: e.target.value }))}
            className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-mono focus:outline-none focus:border-amber-400"
          />
        </div>

        <div>
          <label className="text-xs font-medium text-zinc-400 block mb-1">
            Seed Pulau Prosedural
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              value={config.seed}
              onChange={(e) =>
                regenerateProcedural({ ...config, seed: Number(e.target.value) || 1 })
              }
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-mono focus:outline-none focus:border-amber-400"
            />
            <button
              onClick={handleRandomSeed}
              title="Acak Pulau Baru"
              className="p-2 bg-amber-500 hover:bg-amber-400 text-zinc-950 rounded-xl transition shrink-0"
            >
              <Shuffle className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            Bentuk Topologi Pulau
          </h2>
          <div className="space-y-1.5">
            {TOPOLOGY_OPTIONS.map((item) => (
              <button
                key={item.id}
                onClick={() =>
                  regenerateProcedural({
                    ...config,
                    topology: item.id as IslandTopologyId,
                  })
                }
                className={`w-full text-left px-3 py-2 rounded-xl text-xs border transition ${
                  config.topology === item.id
                    ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <div className="font-medium">{item.label}</div>
                <div className="text-[10px] text-zinc-500">{item.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-zinc-800">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-zinc-400">Permukaan Air Laut</span>
              <span className="font-mono text-zinc-200">
                {Math.round(config.seaLevel * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.22}
              max={0.62}
              step={0.02}
              value={config.seaLevel}
              onChange={(e) =>
                regenerateProcedural({ ...config, seaLevel: Number(e.target.value) })
              }
              className="w-full accent-amber-400 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-zinc-400">Kepadatan Hutan</span>
              <span className="font-mono text-zinc-200">
                {Math.round(config.forestDensity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={0.85}
              step={0.05}
              value={config.forestDensity}
              onChange={(e) =>
                regenerateProcedural({
                  ...config,
                  forestDensity: Number(e.target.value),
                })
              }
              className="w-full accent-amber-400 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-zinc-400">Batas Pegunungan</span>
              <span className="font-mono text-zinc-200">
                {Math.round(config.mountainLevel * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.58}
              max={0.95}
              step={0.02}
              value={config.mountainLevel}
              onChange={(e) =>
                regenerateProcedural({
                  ...config,
                  mountainLevel: Number(e.target.value),
                })
              }
              className="w-full accent-amber-400 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
            />
          </div>
        </div>
      </section>

      {/* PANEL TENGAH: Canvas Pulau 16:9 & Toolbar Export */}
      <section className="lg:col-span-6 flex flex-col gap-3">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-2.5 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 px-1">
            <span>
              GRID {GRID_COLS}×{GRID_ROWS} (16:9) •{' '}
              {tool === 'paint'
                ? `KUAS: ${TILE_DEFS[selectedTile].label.toUpperCase()}`
                : tool === 'marker'
                  ? 'TAP PETA UNTUK PIN LOKASI'
                  : 'MODE GESER LAYAR'}
            </span>
            <button
              onClick={() => setShowGrid((g) => !g)}
              className={`flex items-center gap-1 px-2 py-0.5 rounded border ${
                showGrid
                  ? 'border-amber-400/50 text-amber-300 bg-amber-500/10'
                  : 'border-zinc-700 text-zinc-400'
              }`}
            >
              <Grid className="w-3 h-3" />
              Grid
            </button>
          </div>

          <div className="rounded-xl overflow-hidden border border-zinc-800 bg-blue-950">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              style={{ imageRendering: 'pixelated' }}
              className={`w-full h-auto block ${
                tool === 'view' ? 'touch-auto cursor-grab' : 'touch-none cursor-crosshair'
              }`}
            />
          </div>
        </div>

        {/* Toolbar Export Full HD & JSON */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeMarkersInPng}
              onChange={(e) => setIncludeMarkersInPng(e.target.checked)}
              className="accent-amber-400 w-4 h-4"
            />
            <span>Sertakan Label Pin di PNG</span>
          </label>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyJson}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-100"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? 'Tersalin' : 'Copy JSON'}
            </button>

            <button
              onClick={handleDownloadJson}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950"
            >
              <Download className="w-3.5 h-3.5" />
              .JSON
            </button>

            <button
              onClick={handleDownloadFullHdPng}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950"
            >
              <Download className="w-3.5 h-3.5" />
              .PNG HD
            </button>
          </div>
        </div>
      </section>

      {/* PANEL KANAN: Kuas Medan Manual & Pin Lokasi */}
      <section className="lg:col-span-3 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-4 h-fit">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            Mode Sentuh Peta
          </h2>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              onClick={() => setTool('paint')}
              className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl text-[11px] font-medium border transition ${
                tool === 'paint'
                  ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400'
              }`}
            >
              <Paintbrush className="w-4 h-4" />
              <span>Kuas</span>
            </button>

            <button
              onClick={() => setTool('marker')}
              className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl text-[11px] font-medium border transition ${
                tool === 'marker'
                  ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400'
              }`}
            >
              <MapPin className="w-4 h-4" />
              <span>Pin Titik</span>
            </button>

            <button
              onClick={() => setTool('view')}
              className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl text-[11px] font-medium border transition ${
                tool === 'view'
                  ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400'
              }`}
            >
              <Eye className="w-4 h-4" />
              <span>Geser</span>
            </button>
          </div>
        </div>

        {/* Pilihan Tile Kuas */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Bioma Kuas
            </span>
            <button
              onClick={handleUndo}
              disabled={history.length === 0}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs bg-zinc-800 disabled:opacity-40 text-zinc-200"
            >
              <Undo2 className="w-3 h-3" />
              Undo
            </button>
          </div>

          <div className="grid grid-cols-1 gap-1.5">
            {(Object.keys(TILE_DEFS) as unknown as TileId[]).map((key) => {
              const t = TILE_DEFS[Number(key) as TileId];
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setTool('paint');
                    setSelectedTile(t.id);
                  }}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs border transition ${
                    tool === 'paint' && selectedTile === t.id
                      ? 'border-amber-400 bg-zinc-800 text-zinc-100'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-4 h-4 rounded border border-zinc-600 shrink-0"
                      style={{ backgroundColor: t.color }}
                    />
                    <span>{t.label}</span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500">
                    {t.walkable ? 'JALAN' : 'BLOK'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <span className="text-xs text-zinc-400">Ukuran Kuas:</span>
            {[1, 3].map((sz) => (
              <button
                key={sz}
                onClick={() => setBrushRadius(sz)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono border ${
                  brushRadius === sz
                    ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                }`}
              >
                {sz}×{sz}
              </button>
            ))}
          </div>
        </div>

        {/* Pilihan Pin Lokasi Spawn */}
        <div className="pt-2 border-t border-zinc-800 space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Pin Spawn & Sorotan
          </h2>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { type: 'faction_a', label: 'Faksi A', dot: 'bg-blue-500' },
                { type: 'faction_b', label: 'Faksi B', dot: 'bg-red-500' },
                { type: 'bagas_spot', label: 'Bagas', dot: 'bg-amber-500' },
              ] as { type: MarkerType; label: string; dot: string }[]
            ).map((item) => (
              <button
                key={item.type}
                onClick={() => {
                  setTool('marker');
                  setActiveMarkerType(item.type);
                }}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs border ${
                  tool === 'marker' && activeMarkerType === item.type
                    ? 'border-amber-400 bg-zinc-800 text-zinc-100'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${item.dot}`} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
