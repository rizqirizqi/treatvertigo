import type {
  BodyPose,
  CanalType,
  Diagnosis,
  HeadPose,
  Pathology,
  Side,
} from "./types";

export type NystagmusPattern =
  | "upbeat_torsional"
  | "downbeat"
  | "horizontal_geotropic"
  | "horizontal_ageotropic";

export interface NystagmusState {
  active: boolean;
  pattern: NystagmusPattern | null;
  intensity: number;
  provocation: number;
  label: string;
  description: string;
  beatsPerSecond: number;
  fatigable: boolean;
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

function patternForDiagnosis(diagnosis: Diagnosis): NystagmusPattern | null {
  if (diagnosis.kind !== "bppv" || !diagnosis.canal) return null;

  if (diagnosis.canal === "posterior") return "upbeat_torsional";
  if (diagnosis.canal === "anterior") return "downbeat";

  return diagnosis.pathology === "cupulolithiasis"
    ? "horizontal_ageotropic"
    : "horizontal_geotropic";
}

function patternLabel(pattern: NystagmusPattern, side: Side): string {
  switch (pattern) {
    case "upbeat_torsional":
      return `Upbeat + torsional (${side})`;
    case "downbeat":
      return "Downbeat vertical";
    case "horizontal_geotropic":
      return "Geotropic horizontal";
    case "horizontal_ageotropic":
      return "Ageotropic horizontal";
  }
}

function patternDescription(pattern: NystagmusPattern): string {
  switch (pattern) {
    case "upbeat_torsional":
      return "Fast phase upbeat with torsion toward the affected ear — classic posterior canal (Dix-Hallpike).";
    case "downbeat":
      return "Fast phase beats downward — anterior canal pattern.";
    case "horizontal_geotropic":
      return "Fast phase toward the ground. Worse with affected ear down (canalithiasis).";
    case "horizontal_ageotropic":
      return "Fast phase away from the ground. Less severe on the affected side (cupulolithiasis).";
  }
}

/** Provisional BPPV diagnosis used to drive nystagmus during assessment preview. */
export function diagnosisFromPreview(preview: {
  canal: CanalType;
  side: Side;
  pathology: Pathology;
}): Diagnosis {
  return {
    kind: "bppv",
    canal: preview.canal,
    side: preview.side,
    pathology: preview.pathology,
    treatment: "epley",
    title: "",
    summary: "",
  };
}

/** How provocative the current head pose is for this canal (0–1). */
export function provocativeScore(
  canal: CanalType,
  side: Side,
  pose: HeadPose,
): number {
  // Positive yaw = face toward patient's left (+X); right ear = negative yaw
  const s = side === "right" ? -1 : 1;

  if (canal === "posterior") {
    // Dix-Hallpike: moderate extension + clear ~45° turn; not a deep midline hang.
    // Recline/extension is required — upright head-turn alone (Epley step 2) must not provoke.
    const pitchScore = clamp01((-pose.pitch - 20) / 65);
    const tooDeep = clamp01((-pose.pitch - 140) / 40);
    const yawScore = 1 - Math.min(1, Math.abs(pose.yaw - s * 45) / 40);
    const notRolled = clamp01(1 - Math.abs(pose.roll) / 40);
    const reclined = clamp01((-pose.pitch - 15) / 50);
    return clamp01(
      (pitchScore * 0.4 + yawScore * 0.6 + notRolled * 0.15 - tooDeep * 0.45) *
        reclined,
    );
  }

  if (canal === "anterior") {
    // Deep head hang: deep extension, little/no turn; slight yaw picks side.
    // Extension is required — upright / near-neutral must not look like anterior.
    const pitchScore = clamp01((-pose.pitch - 70) / 80);
    const littleYaw = clamp01(1 - Math.abs(pose.yaw) / 35);
    const sideBias = 1 - Math.min(1, Math.abs(pose.yaw - s * 8) / 40);
    const notRolled = clamp01(1 - Math.abs(pose.roll) / 40);
    const deepHang = clamp01((-pose.pitch - 55) / 75);
    return clamp01(
      (pitchScore * 0.5 +
        littleYaw * 0.15 +
        sideBias * 0.3 +
        notRolled * 0.05) *
        deepHang,
    );
  }

  // Lateral: supine + ear toward table.
  // Diagnostic supine roll = head yaw while flat; BBQ treatment may use body roll.
  const supine = clamp01(1 - Math.abs(pose.pitch + 90) / 45);
  const yawEarDown = clamp01((side === "right" ? -pose.yaw : pose.yaw) / 50);
  const rollEarDown = clamp01((side === "right" ? pose.roll : -pose.roll) / 50);
  const earDown = Math.max(yawEarDown, rollEarDown);
  return clamp01(supine * 0.45 + earDown * 0.55);
}

/** Canalithiasis: debris must move this fast (path units/sec) to start a bout. */
export const DEBRIS_SPEED_TRIGGER = 0.032;

/** Seconds of nystagmus after free debris stops moving (canalithiasis). */
export const DEBRIS_AFTERGLOW_SEC = 5.5;

/** Map instantaneous debris speed → bout intensity (0–1). */
export function debrisMotionIntensity(speed: number): number {
  if (speed < DEBRIS_SPEED_TRIGGER) return 0;
  return clamp01(0.42 + (speed - DEBRIS_SPEED_TRIGGER) * 3.2);
}

/**
 * Canalithiasis afterglow: brief plateau after motion stops, then fade.
 * `secondsSinceMotion` is 0 while debris is still moving significantly.
 */
export function debrisAfterglowIntensity(
  peakIntensity: number,
  secondsSinceMotion: number,
  afterglowSec = DEBRIS_AFTERGLOW_SEC,
): number {
  if (peakIntensity <= 0) return 0;
  if (secondsSinceMotion <= 0) return peakIntensity;
  if (secondsSinceMotion >= afterglowSec) return 0;
  const plateau = 1.15;
  if (secondsSinceMotion <= plateau) return peakIntensity;
  return (
    peakIntensity *
    (1 - (secondsSinceMotion - plateau) / (afterglowSec - plateau))
  );
}

export function describeNystagmus(
  diagnosis: Diagnosis | null,
  pose: HeadPose,
  options?: {
    force?: boolean;
    isTreatment?: boolean;
    treatmentStepProvokes?: boolean;
    /** 0–1 from debris motion + afterglow (canalithiasis / freed cupulo). */
    debrisIntensity?: number;
  },
): NystagmusState {
  const inactive: NystagmusState = {
    active: false,
    pattern: null,
    intensity: 0,
    provocation: 0,
    label: "No nystagmus",
    description: "Eyes are stable in this position.",
    beatsPerSecond: 0,
    fatigable: false,
  };

  if (
    !diagnosis ||
    diagnosis.kind !== "bppv" ||
    !diagnosis.canal ||
    !diagnosis.pathology
  ) {
    return inactive;
  }

  const pattern = patternForDiagnosis(diagnosis);
  if (!pattern) return inactive;

  const provocation = provocativeScore(diagnosis.canal, diagnosis.side, pose);
  const fatigable = diagnosis.pathology === "canalithiasis";
  const debrisIntensity = clamp01(options?.debrisIntensity ?? 0);

  // Cupulolithiasis: pose-driven while adhered; debris adds when freed mid-maneuver
  const poseTrigger = 0.18;
  const poseIntensity = fatigable
    ? 0
    : provocation >= poseTrigger
      ? clamp01(0.45 + provocation * 0.55)
      : provocation > 0.12
        ? provocation * 0.5
        : 0;

  // Treatment pose fallback only for cupulolithiasis (canalithiasis uses debris)
  const treatmentIntensity =
    !fatigable && options?.treatmentStepProvokes
      ? clamp01(0.7 + provocation * 0.3)
      : !fatigable && options?.isTreatment && provocation >= 0.22
        ? clamp01(0.55 + provocation * 0.4)
        : 0;

  const forceIntensity = options?.force ? 0.95 : 0;

  const intensity = Math.max(
    forceIntensity,
    debrisIntensity,
    treatmentIntensity,
    poseIntensity,
  );
  const active = intensity >= 0.2;

  return {
    active,
    pattern,
    intensity: active ? intensity : 0,
    provocation,
    label: patternLabel(pattern, diagnosis.side),
    description: patternDescription(pattern),
    beatsPerSecond: fatigable ? 1.5 + intensity * 0.7 : 1.3 + intensity * 0.6,
    fatigable,
  };
}

export function nystagmusOffsets(
  pattern: NystagmusPattern,
  side: Side,
  phase: number,
  intensity: number,
): { x: number; y: number; torsion: number } {
  // Sawtooth: slow drift (+1 → -1 over 82%) then fast corrective beat (-1 → +1 over 18%)
  const cycle = ((phase % 1) + 1) % 1;
  const slowEnd = 0.82;
  const saw =
    cycle < slowEnd
      ? 1 - (cycle / slowEnd) * 2
      : -1 + ((cycle - slowEnd) / (1 - slowEnd)) * 2;

  const amp = 0.016 * Math.max(0.4, intensity);
  const s = side === "right" ? -1 : 1;

  switch (pattern) {
    case "upbeat_torsional":
      return {
        x: saw * amp * 0.25 * s,
        y: saw * amp,
        torsion: -s * saw * 0.55 * intensity,
      };
    case "downbeat":
      return {
        x: 0,
        y: -saw * amp,
        torsion: -s * saw * 0.12 * intensity,
      };
    case "horizontal_geotropic":
      return {
        x: saw * amp * 1.15 * s,
        y: saw * amp * 0.08,
        torsion: 0,
      };
    case "horizontal_ageotropic":
      return {
        x: -saw * amp * 1.15 * s,
        y: saw * amp * 0.08,
        torsion: 0,
      };
  }
}

export function pathologyFatigueFactor(
  pathology: Pathology | null,
  elapsedSec: number,
): number {
  if (pathology === "cupulolithiasis") return 1;
  // Brief latency, clear peak, then partial fatigue (never fully silent mid-bout)
  if (elapsedSec < 0.35) return clamp01(0.45 + (elapsedSec / 0.35) * 0.55);
  if (elapsedSec < 6) return 1;
  if (elapsedSec < 14) return clamp01(0.35 + (1 - (elapsedSec - 6) / 8) * 0.65);
  return 0.35;
}

/** Approximate world head orientation from torso + cervical pose. */
export function composeWorldHeadPose(
  bodyPose: BodyPose,
  headPose: HeadPose,
): HeadPose {
  return {
    pitch: bodyPose.pitch + headPose.pitch,
    yaw: bodyPose.yaw + headPose.yaw,
    roll: bodyPose.roll + headPose.roll,
  };
}

/** True when a treatment maneuver step is likely to elicit nystagmus. */
export function stepProvokesNystagmus(
  canal: CanalType | null,
  bodyPose: BodyPose,
  headPose: HeadPose,
  side: Side,
): boolean {
  if (!canal) return false;
  return (
    provocativeScore(canal, side, composeWorldHeadPose(bodyPose, headPose)) >=
    0.3
  );
}

export function provocativePoseFor(
  canal: CanalType,
  side: Side,
): { body: BodyPose; head: HeadPose } {
  // Positive yaw → patient's left; right-affected Dix-Hallpike uses negative yaw
  const yawSign = side === "right" ? -1 : 1;
  if (canal === "lateral") {
    // Stay flat on the back; turn the head 90° so the ear faces the table
    return {
      body: { pitch: -90, yaw: 0, roll: 0 },
      head: { pitch: 0, yaw: yawSign * 90, roll: 0 },
    };
  }
  if (canal === "anterior") {
    // Deep midline hang — much more extension, almost no turn
    return {
      body: { pitch: -90, yaw: 0, roll: 0 },
      head: { pitch: -70, yaw: yawSign * 8, roll: 0 },
    };
  }
  // Dix-Hallpike — clear 45° turn with milder extension
  return {
    body: { pitch: -90, yaw: 0, roll: 0 },
    head: { pitch: -25, yaw: yawSign * 45, roll: 0 },
  };
}

export interface CanalInference {
  canal: CanalType;
  side: Side;
  score: number;
  label: string;
  description: string;
}

const CANAL_SIDES: Array<{ canal: CanalType; side: Side }> = [
  { canal: "posterior", side: "right" },
  { canal: "posterior", side: "left" },
  { canal: "anterior", side: "right" },
  { canal: "anterior", side: "left" },
  { canal: "lateral", side: "right" },
  { canal: "lateral", side: "left" },
];

function inferenceLabel(canal: CanalType, side: Side): string {
  const ear = side === "right" ? "Right" : "Left";
  if (canal === "posterior") return `${ear} posterior (Dix-Hallpike)`;
  if (canal === "anterior") return `${ear} anterior (deep head hang)`;
  return `${ear} lateral (supine roll)`;
}

function inferenceDescription(canal: CanalType, side: Side): string {
  const ear = side === "right" ? "right" : "left";
  if (canal === "posterior")
    return `Supine with the head turned ~45° toward the ${ear} ear and mildly extended — Dix-Hallpike for the ${ear} posterior canal.`;
  if (canal === "anterior")
    return `Supine with a deep head hang (chin up, little turn) — classic for ${ear} anterior canal BPPV.`;
  return `Lying flat on the back with the head turned so the ${ear} ear faces the table — supine roll for the ${ear} lateral canal.`;
}

/**
 * Infer the most likely affected canal from the current body + head pose.
 * Returns null when the pose is not clearly provocative for any canal.
 */
export function inferCanalFromPose(
  bodyPose: BodyPose,
  headPose: HeadPose,
  minScore = 0.42,
): CanalInference | null {
  const world = composeWorldHeadPose(bodyPose, headPose);
  let best: CanalInference | null = null;

  for (const { canal, side } of CANAL_SIDES) {
    const score = provocativeScore(canal, side, world);
    if (!best || score > best.score) {
      best = {
        canal,
        side,
        score,
        label: inferenceLabel(canal, side),
        description: inferenceDescription(canal, side),
      };
    }
  }

  if (!best || best.score < minScore) return null;
  return best;
}
