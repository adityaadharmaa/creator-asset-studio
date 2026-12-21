'use client';

import { useState } from 'react';
import {
  Copy,
  Check,
  Download,
  RotateCcw,
  Play,
  Pause,
  Code2,
} from 'lucide-react';
import NalarupaViewport from '@/components/nalarupa-lab/NalarupaViewport';
import {
  DEFAULT_NALARUPA,
  NalarupaPresetConfig,
  PART_OPTIONS,
  PHYSICS_TOKENS,
  PhysicsTokenId,
  STUDIO_BACKGROUNDS,
} from '@/types/nalarupa-lab';

export default function NalarupaLabStudioPage() {
  const [config, setConfig] = useState<NalarupaPresetConfig>(DEFAULT_NALARUPA);
  const [copiedJson, setCopiedJson] = useState(false);
  const [copiedR3f, setCopiedR3f] = useState(false);

  const updateConfig = <K extends keyof NalarupaPresetConfig>(
    key: K,
    value: NalarupaPresetConfig[K]
  ) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const applyPhysicsToken = (tokenId: PhysicsTokenId) => {
    const token = PHYSICS_TOKENS[tokenId];
    setConfig((prev) => ({
      ...prev,
      physicsToken: tokenId,
      primaryHex: token.hex,
      rimHex: token.rimHex,
    }));
  };

  const generateR3fSnippet = () => {
    return `{/* Nalarupa Lab V2.2.0 Lighting & Solid Material Rig (${config.presetName}) */}
<color attach="background" args={['${config.bgHex}']} />
<ambientLight intensity={0.45} />
<directionalLight position={[3.5, 5, 4]} intensity={${config.keyIntensity}} color="#FFF7ED" />
<directionalLight position={[-4, 1.5, 2.5]} intensity={0.7} color="#93C5FD" />
<directionalLight position={[-2.5, 3.2, -4.5]} intensity={${config.rimIntensity}} color="${config.rimHex}" />

<meshStandardMaterial
  color="${config.primaryHex}"
  metalness={${config.metalness}}
  roughness={${config.roughness}}
/>`;
  };

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(
      JSON.stringify({ channel: 'nalarupa-lab', version: '2.2.0', ...config }, null, 2)
    );
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1800);
  };

  const handleCopyR3f = async () => {
    await navigator.clipboard.writeText(generateR3fSnippet());
    setCopiedR3f(true);
    setTimeout(() => setCopiedR3f(false), 1800);
  };

  const handleDownloadJson = () => {
    const blob = new Blob(
      [JSON.stringify({ channel: 'nalarupa-lab', version: '2.2.0', ...config }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.presetName || 'nalarupa-rig'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="max-w-7xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* PANEL KIRI: Komponen Standar & Token Warna Fisika */}
      <section className="lg:col-span-3 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-4 h-fit">
        <div>
          <label className="text-xs font-medium text-zinc-400 block mb-1">
            Nama Preset Rig 3D
          </label>
          <input
            type="text"
            value={config.presetName}
            onChange={(e) => updateConfig('presetName', e.target.value)}
            className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-mono focus:outline-none focus:border-amber-400"
          />
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            Komponen 3D Standar
          </h2>
          <div className="space-y-1.5">
            {PART_OPTIONS.map((part) => (
              <button
                key={part.id}
                onClick={() => updateConfig('partType', part.id)}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium border transition ${
                  config.partType === part.id
                    ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                {part.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            4 Token Warna Fisika Resmi
          </h2>
          <div className="space-y-1.5">
            {(Object.keys(PHYSICS_TOKENS) as PhysicsTokenId[]).map((tKey) => {
              const token = PHYSICS_TOKENS[tKey];
              return (
                <button
                  key={tKey}
                  onClick={() => applyPhysicsToken(tKey)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs border transition ${
                    config.physicsToken === tKey
                      ? 'border-amber-400 bg-zinc-800 text-zinc-100'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  <div className="text-left">
                    <div className="font-medium text-zinc-200">{token.label}</div>
                    <div className="text-[10px] text-zinc-500">{token.desc}</div>
                  </div>
                  <span
                    className="w-4 h-4 rounded-full border border-zinc-600 shrink-0"
                    style={{ backgroundColor: token.hex }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* PANEL TENGAH: Viewport 3D WebGL & Tombol Export */}
      <section className="lg:col-span-5 flex flex-col gap-3">
        <div className="relative">
          <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-zinc-950/80 text-zinc-300 border border-zinc-800 pointer-events-none">
            Geser 3D untuk memutar • Solid PBR
          </span>
          <NalarupaViewport config={config} />
        </div>

        {/* Toolbar Bawah Viewport */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => updateConfig('autoMotion', !config.autoMotion)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-zinc-800 text-zinc-100"
            >
              {config.autoMotion ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              {config.autoMotion ? 'Micro-Motion' : 'Paused'}
            </button>

            <button
              onClick={() => setConfig(DEFAULT_NALARUPA)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-100"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyR3f}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-zinc-950 transition"
            >
              {copiedR3f ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Code2 className="w-3.5 h-3.5" />
              )}
              {copiedR3f ? 'R3F Disalin!' : 'Copy R3F'}
            </button>

            <button
              onClick={handleCopyJson}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-100"
            >
              {copiedJson ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedJson ? 'JSON OK' : 'JSON'}
            </button>

            <button
              onClick={handleDownloadJson}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950"
            >
              <Download className="w-3.5 h-3.5" />
              .JSON
            </button>
          </div>
        </div>
      </section>

      {/* PANEL KANAN: Exploded Teardown, Rim Lighting & Material PBR */}
      <section className="lg:col-span-4 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-4 h-fit">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="font-semibold text-amber-300">
              Exploded Teardown Preview
            </span>
            <span className="font-mono text-zinc-200">{config.teardownProgress}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={config.teardownProgress}
            onChange={(e) => updateConfig('teardownProgress', Number(e.target.value))}
            className="w-full accent-amber-400 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
          />
        </div>

        <div className="space-y-3 pt-2 border-t border-zinc-800">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Studio & Rim Lighting
          </h2>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-zinc-400">Intensitas Rim Light</span>
              <span className="font-mono text-zinc-200">{config.rimIntensity}</span>
            </div>
            <input
              type="range"
              min={0}
              max={6}
              step={0.2}
              value={config.rimIntensity}
              onChange={(e) => updateConfig('rimIntensity', Number(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-zinc-400">Intensitas Key Light</span>
              <span className="font-mono text-zinc-200">{config.keyIntensity}</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={4}
              step={0.1}
              value={config.keyIntensity}
              onChange={(e) => updateConfig('keyIntensity', Number(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center justify-between px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs">
              <span className="text-zinc-400">Rim Color</span>
              <input
                type="color"
                value={config.rimHex}
                onChange={(e) => updateConfig('rimHex', e.target.value)}
                className="w-6 h-6 bg-transparent border-0 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs">
              <span className="text-zinc-400">Housing</span>
              <input
                type="color"
                value={config.housingHex}
                onChange={(e) => updateConfig('housingHex', e.target.value)}
                className="w-6 h-6 bg-transparent border-0 cursor-pointer"
              />
            </label>
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-zinc-800">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Material Solid PBR
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400">Metalness</span>
                <span className="font-mono text-zinc-200">{config.metalness}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={config.metalness}
                onChange={(e) => updateConfig('metalness', Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400">Roughness</span>
                <span className="font-mono text-zinc-200">{config.roughness}</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={config.roughness}
                onChange={(e) => updateConfig('roughness', Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
              />
            </div>
          </div>

          <div>
            <span className="text-xs text-zinc-400 block mb-1.5">Latar Studio</span>
            <div className="grid grid-cols-3 gap-1.5">
              {STUDIO_BACKGROUNDS.map((bg) => (
                <button
                  key={bg.hex}
                  onClick={() => updateConfig('bgHex', bg.hex)}
                  className={`px-2 py-1.5 rounded-lg text-[11px] border transition ${
                    config.bgHex === bg.hex
                      ? 'border-amber-400 bg-zinc-800 text-zinc-100'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                  }`}
                >
                  {bg.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
