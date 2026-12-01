export type CanalType = "posterior" | "anterior" | "lateral";
export type Side = "left" | "right";
export type Pathology = "canalithiasis" | "cupulolithiasis";
export type AppPhase =
  "home" | "assess" | "pathology" | "treatment" | "followup";

export type TreatmentId =
  | "epley"
  | "semont"
  | "deep_head_hang"
  | "bbq_lempert"
  | "gufoni"
  | "modified_gufoni"
  | "hints_workup"
  | "other_causes"
  | "rule_out_bppv";

export interface TriggerFinding {
  canal: CanalType;
  side: Side;
}

export interface AssessmentAnswers {
  redFlags: boolean | null;
  timingTrigger: "positional" | "spontaneous" | null;
  /** Primary canal chosen from the provocative position(s) demonstrated. */
  triggerCanal: CanalType | null;
  /** All positions that triggered nystagmus (may be multi-canal). */
  triggerFindings: TriggerFinding[];
  dixHallpike: "positive" | "negative_or_horizontal" | null;
  nystagmusDirection: "up_torsional" | "down" | null;
  nystagmusDuration: "under_60" | "over_60" | null;
  supineRoll: "positive" | "negative" | null;
  horizontalType: "geotropic" | "ageotropic" | null;
  affectedSide: Side | null;
}

export interface Diagnosis {
  kind: "bppv" | "red_flag" | "other" | "rule_out";
  canal: CanalType | null;
  side: Side;
  pathology: Pathology | null;
  treatment: TreatmentId;
  title: string;
  summary: string;
  /** Other positive positions when more than one triggered nystagmus. */
  additionalFindings?: TriggerFinding[];
}

export interface HeadPose {
  pitch: number;
  yaw: number;
  roll: number;
}

/** Torso orientation in degrees (exam-table space). */
export interface BodyPose {
  pitch: number;
  yaw: number;
  roll: number;
}

export interface ManeuverStep {
  id: string;
  label: string;
  duration: number;
  /** Head pose relative to the torso (cervical motion). */
  pose: HeadPose;
  /** Whole-body / torso orientation on the table. */
  body: BodyPose;
  /**
   * Target debris position along the affected canal (0 = ampulla, 1 = utricle exit).
   * Animated during treatment so viewers see otoconia migrate with each CRP step.
   */
  debrisT: number;
  narration: string;
}
