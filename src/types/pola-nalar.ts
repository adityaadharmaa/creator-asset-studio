export type ExpressionId =
  | 'netral'
  | 'overthinking'
  | 'bingung'
  | 'cemas'
  | 'terkejut'
  | 'sedih'
  | 'aha_moment';

export type SceneMoodId = 'krem_default' | 'konflik' | 'solusi' | 'refleksi';

export interface StickmanPose {
  name: string;
  expression: ExpressionId;
  sceneMood: SceneMoodId;
  strokeColor: string;
  strokeWidth: number;
  headRadius: number;
  headTilt: number;
  torsoLean: number;
  pupilX: number;
  pupilY: number;
  leftShoulder: number;
  leftElbow: number;
  rightShoulder: number;
  rightElbow: number;
  leftHip: number;
  leftKnee: number;
  rightHip: number;
  rightKnee: number;
}

export const SCENE_MOODS: Record<
  SceneMoodId,
  { label: string; bg: string; stroke: string }
> = {
  krem_default: {
    label: 'Krem Hangat (Default)',
    bg: '#F6F3EB',
    stroke: '#181818',
  },
  konflik: {
    label: 'Biru Keabu-abuan (Konflik)',
    bg: '#CBD5E1',
    stroke: '#181818',
  },
  solusi: {
    label: 'Kuning Lembut (Solusi)',
    bg: '#FEF3C7',
    stroke: '#181818',
  },
  refleksi: {
    label: 'Biru Malam (Refleksi)',
    bg: '#1E293B',
    stroke: '#F8FAFC',
  },
};

export const EXPRESSION_OPTIONS: { id: ExpressionId; label: string }[] = [
  { id: 'netral', label: 'Netral' },
  { id: 'overthinking', label: 'Overthinking' },
  { id: 'bingung', label: 'Bingung' },
  { id: 'cemas', label: 'Cemas' },
  { id: 'terkejut', label: 'Terkejut' },
  { id: 'sedih', label: 'Sedih' },
  { id: 'aha_moment', label: 'Aha Moment' },
];

export const DEFAULT_POSE: StickmanPose = {
  name: 'pose_netral_01',
  expression: 'netral',
  sceneMood: 'krem_default',
  strokeColor: '#181818',
  strokeWidth: 6,
  headRadius: 130,
  headTilt: 0,
  torsoLean: 0,
  pupilX: 0,
  pupilY: 0,
  leftShoulder: -22,
  leftElbow: -12,
  rightShoulder: 22,
  rightElbow: 12,
  leftHip: -14,
  leftKnee: 6,
  rightHip: 14,
  rightKnee: -6,
};

export const POSE_PRESETS: Record<string, Partial<StickmanPose>> = {
  'Berdiri Netral': {
    expression: 'netral',
    headTilt: 0,
    torsoLean: 0,
    pupilX: 0,
    pupilY: 0,
    leftShoulder: -22,
    leftElbow: -12,
    rightShoulder: 22,
    rightElbow: 12,
    leftHip: -14,
    leftKnee: 6,
    rightHip: 14,
    rightKnee: -6,
  },
  'Overthinking (Pegang Kepala)': {
    expression: 'overthinking',
    headTilt: -10,
    torsoLean: -6,
    pupilX: 5,
    pupilY: -6,
    leftShoulder: -135,
    leftElbow: -115,
    rightShoulder: 18,
    rightElbow: 24,
    leftHip: -12,
    leftKnee: 8,
    rightHip: 15,
    rightKnee: -5,
  },
  'Bingung (Angkat Bahu)': {
    expression: 'bingung',
    headTilt: 9,
    torsoLean: 2,
    pupilX: -4,
    pupilY: -3,
    leftShoulder: -68,
    leftElbow: -62,
    rightShoulder: 68,
    rightElbow: 62,
    leftHip: -15,
    leftKnee: 5,
    rightHip: 15,
    rightKnee: -5,
  },
  'Aha Moment (Menunjuk Ide)': {
    expression: 'aha_moment',
    headTilt: 4,
    torsoLean: 4,
    pupilX: 3,
    pupilY: -4,
    leftShoulder: -20,
    leftElbow: -15,
    rightShoulder: 145,
    rightElbow: -25,
    leftHip: -16,
    leftKnee: 4,
    rightHip: 18,
    rightKnee: -8,
  },
  'Cemas (Menunduk)': {
    expression: 'cemas',
    headTilt: -14,
    torsoLean: -10,
    pupilX: -5,
    pupilY: 5,
    leftShoulder: -32,
    leftElbow: -55,
    rightShoulder: 32,
    rightElbow: 55,
    leftHip: -10,
    leftKnee: 12,
    rightHip: 12,
    rightKnee: 8,
  },
};
