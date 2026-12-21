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
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_ISLAND_CONFIG,
  DEFAULT_MARKERS,
  GRID_COLS,
  GRID_ROWS,
  IslandGeneratorConfig,
  IslandTopologyId,
  MapMarker,
  MapProp,
  MarkerType,
  PROP_DEFS,
  PropId,
  TERRAIN_DEFS,
  TerrainId,
  TOPOLOGY_OPTIONS,
} from '@/types/seratus-dunia-island';
import {
  generateIslandTerrain,
  populateIslandProps,
  renderIslandFullCanvas,
} from '@/components/seratus-dunia/IslandEngine';

type BrushCategory = 'terrain' | 'prop' | 'marker' | 'view';

export default function IslandGeneratorTab() {
  const [config, setConfig] = useState<IslandGeneratorConfig>(DEFAULT_ISLAND_CONFIG);
  const [terrain, setTerrain] = useState<TerrainId[][]>(() =>
    generateIslandTerrain(DEFAULT_ISLAND_CONFIG)
  );
  const [props, setProps] = useState<MapProp[]>(() =>
    populateIslandProps(generateIslandTerrain(DEFAULT_ISLAND_CONFIG), DEFAULT_ISLAND_CONFIG)
  );
  const [markers, setMarkers] = useState<MapMarker[]>(DEFAULT_MARKERS);

  const [history, setHistory] = useState<{ terrain: TerrainId[][]; props: MapProp[] }[]>([]);
  const [brushCat, setBrushCat] = useState<BrushCategory>('prop');
  const [selectedTerrain, setSelectedTerrain] = useState<TerrainId>(3);
  const [selectedProp, setSelectedProp] = useState<PropId>('hut');
  const [brushSize, setBrushSize] = useState<number>(1);
  const [activeMarkerType, setActiveMarkerType] = useState<MarkerType>('bagas_spot');

  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [cleanPngExport, setCleanPngExport] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderIslandFullCanvas(canvas, terrain, props, 14, markers, {
      showGrid,
      showClouds: config.showClouds,
      showMinimap: config.showMinimap,
    });
  }, [terrain, props, markers, showGrid, config.showClouds, config.showMinimap]);

  const regenerateAll = (nextCfg: IslandGeneratorConfig) => {
    setConfig(nextCfg);
    setHistory([]);
    const nextTerrain = generateIslandTerrain(nextCfg);
    setTerrain(nextTerrain);
    setProps(populateIslandProps(nextTerrain, nextCfg));
  };

  const handleRandomSeed = () => {
    const nextSeed = Math.floor(100000 + Math.random() * 899999);
    regenerateAll({ ...config, seed: nextSeed });
  };

  const handleAutoRepopulateProps = () => {
    pushUndo();
    setProps(populateIslandProps(terrain, config));
  };

  const pushUndo = () => {
    setHistory((prev) => [
      ...prev.slice(-12),
      {
        terrain: terrain.map((r) => [...r]),
        props: props.map((p) => ({ ...p })),
      },
    ]);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setTerrain(last.terrain);
    setProps(last.props);
  };

  const getGridCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const gx = Math.floor(((e.clientX - rect.left) / rect.width) * GRID_COLS);
    const gy = Math.floor(((e.clientY - rect.top) / rect.height) * GRID_ROWS);
    if (gx < 0 || gy < 0 || gx >= GRID_COLS || gy >= GRID_ROWS) return null;
    return { gx, gy };
  };

  const applyStrokeAt = (gx: number, gy: number) => {
    if (brushCat === 'terrain') {
      setTerrain((prev) => {
        const next = prev.map((r) => [...r]);
        const offset = brushSize === 1 ? 0 : 1;
        for (let dy = -offset; dy <= offset; dy++) {
          for (let dx = -offset; dx <= offset; dx++) {
            const tx = gx + dx;
            const ty = gy + dy;
            if (tx >= 0 && ty >= 0 && tx < GRID_COLS && ty < GRID_ROWS) {
              next[ty][tx] = selectedTerrain;
            }
          }
        }
        return next;
      });
    } else if (brushCat === 'prop') {
      setProps((prev) => {
        const filtered = prev.filter((p) => !(p.gx === gx && p.gy === gy));
        if (selectedProp === 'none') return filtered;
        return [
          ...filtered,
          { id: `p_${selectedProp}_${gx}_${gy}`, type: selectedProp, gx, gy },
        ];
      });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (brushCat === 'view') return;
    const coords = getGridCoords(e);
    if (!coords) return;

    if (brushCat === 'marker') {
      const labelMap: Record<MarkerType, string> = {
        faction_a: 'Faksi A',
        faction_b: 'Faksi B',
        bagas_spot: 'Bagas',
      };
      setMarkers((prev) => [
        ...prev.filter((m) => m.type !== activeMarkerType),
        {
          id: `m_${activeMarkerType}`,
          label: labelMap[activeMarkerType],
          type: activeMarkerType,
          gx: coords.gx,
          gy: coords.gy,
        },
      ]);
      return;
    }

    pushUndo();
    isDrawingRef.current = true;
    applyStrokeAt(coords.gx, coords.gy);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || brushCat === 'view' || brushCat === 'marker') return;
    const coords = getGridCoords(e);
    if (!coords) return;
    applyStrokeAt(coords.gx, coords.gy);
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
  };

  const buildJsonPayload = () => {
    return JSON.stringify(
      {
        channel: 'seratus-dunia',
        assetType: '16bit-island-world',
        mapName: config.mapName,
        seed: config.seed,
        topology: config.topology,
        gridCols: GRID_COLS,
        gridRows: GRID_ROWS,
        fullHdResolution: { width: 1920, height: 1080, tileSizePx: 24 },
        terrainLegend: TERRAIN_DEFS,
        markers,
        props,
        terrain,
      },
      null,
      2
    );
  };

  const handleDownloadPng = () => {
    const out = document.createElement('canvas');
    // 80x45 * 24px = 1920x1080 Full HD tajam!
    renderIslandFullCanvas(
      out,
      terrain,
      props,
      24,
      cleanPngExport ? [] : markers,
      {
        showGrid: false,
        showClouds: config.showClouds,
        showMinimap: !cleanPngExport && config.showMinimap,
      }
    );
    out.toBlob((blob) => {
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
    const blob = new Blob([buildJsonPayload()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.mapName || 'pulau'}_world.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(buildJsonPayload());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* PANEL KIRI: Topologi, Seed & Populasi Otomatis */}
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
            Seed Dunia
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              value={config.seed}
              onChange={(e) =>
                regenerateAll({ ...config, seed: Number(e.target.value) || 1 })
              }
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-mono focus:outline-none focus:border-amber-400"
            />
            <button
              onClick={handleRandomSeed}
              title="Acak Pulau & Isi Baru"
              className="p-2 bg-amber-500 hover:bg-amber-400 text-zinc-950 rounded-xl transition shrink-0"
            >
              <Shuffle className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            Bentuk Pulau
          </h2>
          <div className="space-y-1.5">
            {TOPOLOGY_OPTIONS.map((item) => (
              <button
                key={item.id}
                onClick={() =>
                  regenerateAll({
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
              <span className="text-zinc-400">Tinggi Air Laut</span>
              <span className="font-mono text-zinc-200">
                {Math.round(config.seaLevel * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.28}
              max={0.56}
              step={0.02}
              value={config.seaLevel}
              onChange={(e) =>
                regenerateAll({ ...config, seaLevel: Number(e.target.value) })
              }
              className="w-full accent-amber-400 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-zinc-400">Kepadatan Hutan & Pohon</span>
              <span className="font-mono text-zinc-200">
                {Math.round(config.forestDensity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.15}
              max={0.85}
              step={0.05}
              value={config.forestDensity}
              onChange={(e) =>
                regenerateAll({
                  ...config,
                  forestDensity: Number(e.target.value),
                })
              }
              className="w-full accent-amber-400 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
            />
          </div>

          <button
            onClick={handleAutoRepopulateProps}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-amber-500/30 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Isi Ulang Pohon & Desa Otomatis
          </button>

          <div className="space-y-1.5 pt-1">
            <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer">
              <span>Awan Tipis Melayang</span>
              <input
                type="checkbox"
                checked={config.showClouds}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, showClouds: e.target.checked }))
                }
                className="accent-amber-400 w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer">
              <span>Preview Minimap Pojok</span>
              <input
                type="checkbox"
                checked={config.showMinimap}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, showMinimap: e.target.checked }))
                }
                className="accent-amber-400 w-4 h-4"
              />
            </label>
          </div>
        </div>
      </section>

      {/* PANEL TENGAH: Canvas Pulau Full HD Preview & Export */}
      <section className="lg:col-span-6 flex flex-col gap-3">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-2.5 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 px-1">
            <span>
              {GRID_COLS}×{GRID_ROWS} • {props.length} OBJEK/PROP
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

          <div className="rounded-xl overflow-hidden border border-zinc-800 bg-[#113264]">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              style={{ imageRendering: 'pixelated' }}
              className={`w-full h-auto block ${
                brushCat === 'view' ? 'touch-auto cursor-grab' : 'touch-none cursor-crosshair'
              }`}
            />
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={cleanPngExport}
              onChange={(e) => setCleanPngExport(e.target.checked)}
              className="accent-amber-400 w-4 h-4"
            />
            <span>PNG Bersih (Tanpa Pin & Minimap)</span>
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
              {copied ? 'Tersalin' : 'JSON'}
            </button>

            <button
              onClick={handleDownloadJson}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950"
            >
              <Download className="w-3.5 h-3.5" />
              .JSON
            </button>

            <button
              onClick={handleDownloadPng}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950"
            >
              <Download className="w-3.5 h-3.5" />
              .PNG 1080p
            </button>
          </div>
        </div>
      </section>

      {/* PANEL KANAN: Kuas Isi Pulau (Pohon/Desa) & Kuas Medan */}
      <section className="lg:col-span-3 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-4 h-fit">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Alat Editor Peta
          </span>
          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-zinc-800 disabled:opacity-40 text-zinc-200"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </button>
        </div>

        {/* 4 Kategori Kuas */}
        <div className="grid grid-cols-4 gap-1">
          {(
            [
              { id: 'prop', label: 'Isi/Prop', icon: Sparkles },
              { id: 'terrain', label: 'Medan', icon: Paintbrush },
              { id: 'marker', label: 'Pin', icon: MapPin },
              { id: 'view', label: 'Geser', icon: Eye },
            ] as { id: BrushCategory; label: string; icon: React.ElementType }[]
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setBrushCat(tab.id)}
                className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl text-[10px] font-medium border transition ${
                  brushCat === tab.id
                    ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* KONTROL KATEGORI 1: ISI PULAU (POHON, PONDOK, API UNGGUN, DLL) */}
        {brushCat === 'prop' && (
          <div className="space-y-1.5">
            <button
              onClick={() => setSelectedProp('none')}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs border transition ${
                selectedProp === 'none'
                  ? 'border-red-400 bg-red-500/15 text-red-300'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5 text-red-400" />
              <span>Hapus Prop / Objek</span>
            </button>

            <div className="grid grid-cols-1 gap-1.5 max-h-[340px] overflow-y-auto pr-1">
              {Object.values(PROP_DEFS).map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedProp(p.id)}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs border transition ${
                    selectedProp === p.id
                      ? 'border-amber-400 bg-zinc-800 text-zinc-100'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-zinc-600 shrink-0"
                      style={{ backgroundColor: p.badge }}
                    />
                    <span>{p.label}</span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500">
                    {p.walkable ? 'LEWAT' : 'SOLID'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* KONTROL KATEGORI 2: MEDAN (LAUT, PASIR, RUMPUT, TEBING, SUNGAI) */}
        {brushCat === 'terrain' && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-1.5">
              {Object.values(TERRAIN_DEFS).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedTerrain(t.id)}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs border transition ${
                    selectedTerrain === t.id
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
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <span className="text-xs text-zinc-400">Ukuran Kuas:</span>
              {[1, 3].map((sz) => (
                <button
                  key={sz}
                  onClick={() => setBrushSize(sz)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono border ${
                    brushSize === sz
                      ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  {sz}×{sz}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* KONTROL KATEGORI 3: PIN LOKASI */}
        {brushCat === 'marker' && (
          <div className="space-y-1.5">
            {(
              [
                { type: 'faction_a', label: 'Spawn Faksi A', dot: 'bg-blue-500' },
                { type: 'faction_b', label: 'Spawn Faksi B', dot: 'bg-red-500' },
                { type: 'bagas_spot', label: 'Titik Proyek Bagas', dot: 'bg-amber-500' },
              ] as { type: MarkerType; label: string; dot: string }[]
            ).map((item) => (
              <button
                key={item.type}
                onClick={() => setActiveMarkerType(item.type)}
                className={`w-full flex items-center gap-2 py-2.5 px-3 rounded-xl text-xs border ${
                  activeMarkerType === item.type
                    ? 'border-amber-400 bg-zinc-800 text-zinc-100'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${item.dot}`} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}

        {brushCat === 'view' && (
          <p className="text-xs text-zinc-400 leading-relaxed bg-zinc-950 border border-zinc-800 rounded-xl p-3">
            Mode geser aktif. Sentuh dan gulir layar peta dengan aman tanpa mengubah medan maupun posisi bangunan.
          </p>
        )}
      </section>
    </div>
  );
}
