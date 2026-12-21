'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Download,
  Copy,
  Check,
  Sparkles,
  RotateCcw,
  Users,
  Map as MapIcon,
} from 'lucide-react';
import {
  AGENT_PRESETS,
  ANIMATION_CLIPS,
  BIOME_PREVIEWS,
  BiomePreviewId,
  DEFAULT_AGENT,
  FRAME_H,
  FRAME_W,
  HeadgearStyle,
  OUTFIT_SWATCHES,
  PixelAgentConfig,
  SKIN_SWATCHES,
  TOTAL_FRAMES,
  AccessoryTool,
} from '@/types/seratus-dunia';
import {
  buildSpriteSheetCanvas,
  renderSingleFrameCanvas,
} from '@/components/seratus-dunia/PixelSpriteEngine';
import IslandGeneratorTab from '@/components/seratus-dunia/IslandGeneratorTab';

const HEADGEAR_OPTIONS: { id: HeadgearStyle; label: string }[] = [
  { id: 'gondrong_bagas', label: 'Gondrong Bagas' },
  { id: 'pendek_rapi', label: 'Pendek Rapi' },
  { id: 'ikat_kepala', label: 'Ikat Kepala' },
  { id: 'topi_jerami', label: 'Topi Jerami' },
  { id: 'helm_proyek', label: 'Helm Proyek' },
  { id: 'botak', label: 'Botak' },
];

const TOOL_OPTIONS: { id: AccessoryTool; label: string }[] = [
  { id: 'blueprint', label: 'Blueprint' },
  { id: 'kapak', label: 'Kapak' },
  { id: 'cangkul', label: 'Cangkul' },
  { id: 'obor', label: 'Obor Api' },
  { id: 'tombak', label: 'Tombak' },
  { id: 'none', label: 'Kosong' },
];

export default function SeratusDuniaStudioPage() {
  const [subTab, setSubTab] = useState<'character' | 'island'>('island');
  const [config, setConfig] = useState<PixelAgentConfig>(DEFAULT_AGENT);
  const [biome, setBiome] = useState<BiomePreviewId>('rumput');
  const [activeClip, setActiveClip] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(true);
  const [exportScale, setExportScale] = useState<number>(1);
  const [copied, setCopied] = useState<boolean>(false);

  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stripCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const updateConfig = <K extends keyof PixelAgentConfig>(
    key: K,
    value: PixelAgentConfig[K]
  ) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  useEffect(() => {
    let tick = 0;
    const clip = ANIMATION_CLIPS[activeClip];

    const drawLive = () => {
      const canvas = liveCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const zoom = 12;
      canvas.width = FRAME_W * zoom;
      canvas.height = FRAME_H * zoom;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(4 * zoom, 17 * zoom, 8 * zoom, 2 * zoom);

      const offset = playing ? tick % clip.frameCount : 0;
      const frameIdx = clip.startFrame + offset;
      const frameCanvas = renderSingleFrameCanvas(config, frameIdx);

      ctx.drawImage(
        frameCanvas,
        0,
        0,
        FRAME_W,
        FRAME_H,
        0,
        0,
        canvas.width,
        canvas.height
      );
    };

    drawLive();
    const intervalMs = Math.round(1000 / clip.fps);
    const timer = setInterval(() => {
      if (playing) {
        tick += 1;
        drawLive();
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [config, activeClip, playing]);

  useEffect(() => {
    const canvas = stripCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const previewScale = 3;
    const sheet = buildSpriteSheetCanvas(config, previewScale);
    canvas.width = sheet.width;
    canvas.height = sheet.height;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(sheet, 0, 0);
  }, [config]);

  const buildMetadataJson = () => {
    return JSON.stringify(
      {
        channel: 'seratus-dunia',
        spriteType: '16bit-agent-strip',
        frameWidth: FRAME_W * exportScale,
        frameHeight: FRAME_H * exportScale,
        totalFrames: TOTAL_FRAMES,
        sheetWidth: FRAME_W * TOTAL_FRAMES * exportScale,
        sheetHeight: FRAME_H * exportScale,
        scale: exportScale,
        animations: ANIMATION_CLIPS.reduce(
          (acc, clip) => {
            acc[clip.name] = {
              startFrame: clip.startFrame,
              frameCount: clip.frameCount,
              fps: clip.fps,
            };
            return acc;
          },
          {} as Record<string, { startFrame: number; frameCount: number; fps: number }>
        ),
        agent: config,
      },
      null,
      2
    );
  };

  const handleDownloadPng = () => {
    const sheet = buildSpriteSheetCanvas(config, exportScale);
    sheet.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${config.agentName || 'agent'}_${exportScale}x.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  const handleDownloadJson = () => {
    const blob = new Blob([buildMetadataJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.agentName || 'agent'}_sprite.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(buildMetadataJson());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const activeBiome = BIOME_PREVIEWS[biome];

  return (
    <main className="max-w-7xl mx-auto p-4 space-y-4">
      {/* Sub-Navigasi Seratus Dunia: Generator Pulau vs Karakter */}
      <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 p-1.5 rounded-2xl w-fit">
        <button
          onClick={() => setSubTab('island')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
            subTab === 'island'
              ? 'bg-amber-500 text-zinc-950'
              : 'text-zinc-400 hover:text-zinc-100'
          }`}
        >
          <MapIcon className="w-4 h-4" />
          <span>Generator Pulau (Peta 16-Bit)</span>
        </button>

        <button
          onClick={() => setSubTab('character')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
            subTab === 'character'
              ? 'bg-amber-500 text-zinc-950'
              : 'text-zinc-400 hover:text-zinc-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Karakter & Sprite Sheet</span>
        </button>
      </div>

      {/* TAB 1: GENERATOR PULAU */}
      <div className={subTab === 'island' ? 'block' : 'hidden'}>
        <IslandGeneratorTab />
      </div>

      {/* TAB 2: KARAKTER & SPRITE SHEET */}
      <div
        className={
          subTab === 'character'
            ? 'grid grid-cols-1 lg:grid-cols-12 gap-4'
            : 'hidden'
        }
      >
        <section className="lg:col-span-3 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-4 h-fit">
          <div>
            <label className="text-xs font-medium text-zinc-400 block mb-1">
              ID / Nama Karakter
            </label>
            <input
              type="text"
              value={config.agentName}
              onChange={(e) => updateConfig('agentName', e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-mono focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-400 block mb-1">
              Tag Faksi / Peran
            </label>
            <input
              type="text"
              value={config.factionTag}
              onChange={(e) => updateConfig('factionTag', e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-mono focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Preset Karakter Seratus Dunia
            </h2>
            <div className="space-y-1.5">
              {Object.keys(AGENT_PRESETS).map((presetKey) => (
                <button
                  key={presetKey}
                  onClick={() => setConfig(AGENT_PRESETS[presetKey])}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs bg-zinc-950 border border-zinc-800 hover:border-amber-400/50 text-zinc-200 transition"
                >
                  {presetKey}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
              Latar Uji Bioma Pulau
            </h2>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(BIOME_PREVIEWS) as BiomePreviewId[]).map((bKey) => {
                const b = BIOME_PREVIEWS[bKey];
                return (
                  <button
                    key={bKey}
                    onClick={() => setBiome(bKey)}
                    className={`flex items-center justify-between px-2.5 py-2 rounded-xl text-xs border transition ${
                      biome === bKey
                        ? 'border-amber-400 bg-zinc-800 text-zinc-100'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                    }`}
                  >
                    <span className="truncate">{b.label.split(' ')[0]}</span>
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-zinc-600 shrink-0"
                      style={{ backgroundColor: b.bg }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 flex flex-col gap-3">
          <div
            className="rounded-2xl border border-zinc-800 p-6 flex flex-col items-center justify-center min-h-[340px] relative transition-colors"
            style={{
              backgroundColor: activeBiome.bg,
              backgroundImage: `linear-gradient(to right, ${activeBiome.grid} 1px, transparent 1px), linear-gradient(to bottom, ${activeBiome.grid} 1px, transparent 1px)`,
              backgroundSize: '24px 24px',
            }}
          >
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-zinc-950/80 text-zinc-200 border border-zinc-800">
              16×20 px • {ANIMATION_CLIPS[activeClip].name.toUpperCase()}
            </span>

            <canvas
              ref={liveCanvasRef}
              style={{ imageRendering: 'pixelated' }}
              className="drop-shadow-md"
            />

            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 bg-zinc-950/85 p-1.5 rounded-xl border border-zinc-800">
              {ANIMATION_CLIPS.map((clip, idx) => (
                <button
                  key={clip.name}
                  onClick={() => setActiveClip(idx)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono uppercase transition ${
                    activeClip === idx
                      ? 'bg-amber-500 text-zinc-950 font-bold'
                      : 'text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {clip.name}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Sprite Sheet (8 Frame: Idle, Walk, Work, Panic)</span>
              <span className="font-mono text-zinc-300">
                {FRAME_W * TOTAL_FRAMES * exportScale}×{FRAME_H * exportScale}px
              </span>
            </div>
            <div className="overflow-x-auto bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex items-center justify-center">
              <canvas
                ref={stripCanvasRef}
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPlaying((p) => !p)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-zinc-800 text-zinc-100"
              >
                {playing ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                {playing ? 'Pause' : 'Play'}
              </button>

              <button
                onClick={() => setConfig(DEFAULT_AGENT)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-100"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>

              <select
                value={exportScale}
                onChange={(e) => setExportScale(Number(e.target.value))}
                className="px-2.5 py-2 rounded-xl text-xs font-mono bg-zinc-950 border border-zinc-800 text-zinc-200"
              >
                <option value={1}>1x (128×20)</option>
                <option value={4}>4x (512×80)</option>
              </select>
            </div>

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
                .PNG
              </button>
            </div>
          </div>
        </section>

        <section className="lg:col-span-4 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-4 h-fit">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
              Rambut & Penutup Kepala
            </h2>
            <div className="grid grid-cols-2 gap-1.5">
              {HEADGEAR_OPTIONS.map((item) => (
                <button
                  key={item.id}
                  onClick={() => updateConfig('headgear', item.id)}
                  className={`px-2.5 py-2 rounded-xl text-xs text-left border transition ${
                    config.headgear === item.id
                      ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
              Alat / Properti Tangan
            </h2>
            <div className="grid grid-cols-3 gap-1.5">
              {TOOL_OPTIONS.map((tool) => (
                <button
                  key={tool.id}
                  onClick={() => updateConfig('accessory', tool.id)}
                  className={`px-2.5 py-2 rounded-xl text-xs text-center border transition ${
                    config.accessory === tool.id
                      ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                  }`}
                >
                  {tool.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-zinc-800">
            <div>
              <span className="text-xs text-zinc-400 block mb-1.5">Warna Kulit</span>
              <div className="flex items-center gap-2">
                {SKIN_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => updateConfig('skinColor', hex)}
                    className={`w-7 h-7 rounded-lg border-2 ${
                      config.skinColor === hex ? 'border-amber-400 scale-110' : 'border-zinc-700'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs text-zinc-400 block mb-1.5">Warna Seragam Faksi</span>
              <div className="flex flex-wrap items-center gap-2">
                {OUTFIT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => updateConfig('shirtColor', hex)}
                    className={`w-7 h-7 rounded-lg border-2 ${
                      config.shirtColor === hex ? 'border-amber-400 scale-110' : 'border-zinc-700'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  type="color"
                  value={config.shirtColor}
                  onChange={(e) => updateConfig('shirtColor', e.target.value)}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="flex items-center justify-between px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs">
                <span className="text-zinc-400">Rambut</span>
                <input
                  type="color"
                  value={config.hairColor}
                  onChange={(e) => updateConfig('hairColor', e.target.value)}
                  className="w-6 h-6 bg-transparent border-0 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs">
                <span className="text-zinc-400">Celana</span>
                <input
                  type="color"
                  value={config.pantsColor}
                  onChange={(e) => updateConfig('pantsColor', e.target.value)}
                  className="w-6 h-6 bg-transparent border-0 cursor-pointer"
                />
              </label>
            </div>

            <label className="flex items-center justify-between px-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs cursor-pointer">
              <span className="text-zinc-300">Auto 16-Bit Pixel Outline (#141218)</span>
              <input
                type="checkbox"
                checked={config.outline}
                onChange={(e) => updateConfig('outline', e.target.checked)}
                className="accent-amber-400 w-4 h-4"
              />
            </label>
          </div>
        </section>
      </div>
    </main>
  );
}
