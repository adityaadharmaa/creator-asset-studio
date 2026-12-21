'use client';

import { useRef, useState } from 'react';
import {
  Copy,
  Check,
  Download,
  RotateCcw,
  Eye,
  Sparkles,
} from 'lucide-react';
import StickmanCanvas from '@/components/pola-nalar/StickmanCanvas';
import {
  DEFAULT_POSE,
  EXPRESSION_OPTIONS,
  POSE_PRESETS,
  SCENE_MOODS,
  SceneMoodId,
  StickmanPose,
} from '@/types/pola-nalar';

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (val: number) => void;
}

function SliderControl({
  label,
  value,
  min,
  max,
  onChange,
}: SliderControlProps) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-zinc-400">{label}</span>
        <span className="font-mono text-zinc-200">{value}°</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-amber-400 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
      />
    </div>
  );
}

export default function PolaNalarStudioPage() {
  const [pose, setPose] = useState<StickmanPose>(DEFAULT_POSE);
  const [showGuides, setShowGuides] = useState(true);
  const [copied, setCopied] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const updatePose = <K extends keyof StickmanPose>(
    key: K,
    value: StickmanPose[K]
  ) => {
    setPose((prev) => ({ ...prev, [key]: value }));
  };

  const handleSceneChange = (mood: SceneMoodId) => {
    setPose((prev) => ({
      ...prev,
      sceneMood: mood,
      strokeColor: SCENE_MOODS[mood].stroke,
    }));
  };

  const applyPreset = (presetName: string) => {
    const preset = POSE_PRESETS[presetName];
    if (!preset) return;
    setPose((prev) => ({
      ...prev,
      ...preset,
      name: presetName.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
    }));
  };

  const handleCopyJson = async () => {
    const payload = JSON.stringify(
      {
        channel: 'pola-nalar',
        backgroundHex: SCENE_MOODS[pose.sceneMood].bg,
        ...pose,
      },
      null,
      2
    );
    await navigator.clipboard.writeText(payload);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadJson = () => {
    const payload = JSON.stringify(
      {
        channel: 'pola-nalar',
        backgroundHex: SCENE_MOODS[pose.sceneMood].bg,
        ...pose,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pose.name || 'stickman-pose'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadSvg = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgRef.current);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pose.name || 'stickman-pose'}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeScene = SCENE_MOODS[pose.sceneMood];

  return (
    <main className="max-w-7xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
      <section className="lg:col-span-3 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-5 h-fit">
        <div>
          <label className="text-xs font-medium text-zinc-400 block mb-1.5">
            Nama Keyframe / Pose
          </label>
          <input
            type="text"
            value={pose.name}
            onChange={(e) => updatePose('name', e.target.value)}
            className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-mono focus:outline-none focus:border-amber-400"
          />
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            7 Ekspresi Wajib
          </h2>
          <div className="grid grid-cols-2 gap-1.5">
            {EXPRESSION_OPTIONS.map((item) => (
              <button
                key={item.id}
                onClick={() => updatePose('expression', item.id)}
                className={`px-2.5 py-2 rounded-xl text-xs font-medium text-left transition border ${
                  pose.expression === item.id
                    ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            Palet Latar Adegan
          </h2>
          <div className="space-y-1.5">
            {(Object.keys(SCENE_MOODS) as SceneMoodId[]).map((moodKey) => {
              const mood = SCENE_MOODS[moodKey];
              return (
                <button
                  key={moodKey}
                  onClick={() => handleSceneChange(moodKey)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs border transition ${
                    pose.sceneMood === moodKey
                      ? 'border-amber-400 bg-zinc-800 text-zinc-100'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span>{mood.label}</span>
                  <span
                    className="w-4 h-4 rounded-full border border-zinc-600"
                    style={{ backgroundColor: mood.bg }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Preset Pose Cepat
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {Object.keys(POSE_PRESETS).map((presetName) => (
              <button
                key={presetName}
                onClick={() => applyPreset(presetName)}
                className="px-2.5 py-1.5 rounded-lg text-xs bg-zinc-950 border border-zinc-800 hover:border-amber-400/50 text-zinc-300 transition"
              >
                {presetName}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="lg:col-span-5 flex flex-col gap-3">
        <div
          className="rounded-2xl border border-zinc-800 overflow-hidden flex items-center justify-center p-4 transition-colors duration-200 min-h-[480px]"
          style={{ backgroundColor: activeScene.bg }}
        >
          <StickmanCanvas
            pose={pose}
            svgRef={svgRef}
            showGuides={showGuides}
          />
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowGuides((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition ${
                showGuides
                  ? 'bg-zinc-800 border-zinc-700 text-zinc-100'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Guide
            </button>

            <button
              onClick={() => setPose(DEFAULT_POSE)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyJson}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-100 transition"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? 'Tersalin!' : 'Copy JSON'}
            </button>

            <button
              onClick={handleDownloadJson}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition"
            >
              <Download className="w-3.5 h-3.5" />
              .JSON
            </button>

            <button
              onClick={handleDownloadSvg}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition"
            >
              <Download className="w-3.5 h-3.5" />
              .SVG
            </button>
          </div>
        </div>
      </section>

      <section className="lg:col-span-4 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-4 h-fit">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Artikulasi Sendi & Pandangan
        </h2>

        <div className="grid grid-cols-2 gap-3 pb-3 border-b border-zinc-800">
          <SliderControl
            label="Miring Kepala"
            value={pose.headTilt}
            min={-30}
            max={30}
            onChange={(v) => updatePose('headTilt', v)}
          />
          <SliderControl
            label="Condong Badan"
            value={pose.torsoLean}
            min={-25}
            max={25}
            onChange={(v) => updatePose('torsoLean', v)}
          />
          <SliderControl
            label="Pupil X"
            value={pose.pupilX}
            min={-8}
            max={8}
            onChange={(v) => updatePose('pupilX', v)}
          />
          <SliderControl
            label="Pupil Y"
            value={pose.pupilY}
            min={-8}
            max={8}
            onChange={(v) => updatePose('pupilY', v)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 pb-3 border-b border-zinc-800">
          <SliderControl
            label="Bahu Kiri"
            value={pose.leftShoulder}
            min={-165}
            max={165}
            onChange={(v) => updatePose('leftShoulder', v)}
          />
          <SliderControl
            label="Siku Kiri"
            value={pose.leftElbow}
            min={-145}
            max={145}
            onChange={(v) => updatePose('leftElbow', v)}
          />
          <SliderControl
            label="Bahu Kanan"
            value={pose.rightShoulder}
            min={-165}
            max={165}
            onChange={(v) => updatePose('rightShoulder', v)}
          />
          <SliderControl
            label="Siku Kanan"
            value={pose.rightElbow}
            min={-145}
            max={145}
            onChange={(v) => updatePose('rightElbow', v)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <SliderControl
            label="Panggul Kiri"
            value={pose.leftHip}
            min={-65}
            max={65}
            onChange={(v) => updatePose('leftHip', v)}
          />
          <SliderControl
            label="Lutut Kiri"
            value={pose.leftKnee}
            min={-90}
            max={90}
            onChange={(v) => updatePose('leftKnee', v)}
          />
          <SliderControl
            label="Panggul Kanan"
            value={pose.rightHip}
            min={-65}
            max={65}
            onChange={(v) => updatePose('rightHip', v)}
          />
          <SliderControl
            label="Lutut Kanan"
            value={pose.rightKnee}
            min={-90}
            max={90}
            onChange={(v) => updatePose('rightKnee', v)}
          />
        </div>
      </section>
    </main>
  );
}
