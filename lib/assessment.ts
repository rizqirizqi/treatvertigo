import type {
  AssessmentAnswers,
  CanalType,
  Diagnosis,
  Pathology,
  Side,
  TriggerFinding,
} from "./types";
import { canalLabels } from "./canals";

/** Observed beat direction used to map trigger poses → canal. */
export type ObservedNystagmusPattern =
  | "up_torsional"
  | "down"
  | "geotropic"
  | "ageotropic";

export function canalForObservedPattern(
  pattern: ObservedNystagmusPattern,
): CanalType {
  if (pattern === "up_torsional") return "posterior";
  if (pattern === "down") return "anterior";
  return "lateral";
}

export function pathologyForObservedPattern(
  pattern: ObservedNystagmusPattern,
): Pathology {
  return pattern === "ageotropic" ? "cupulolithiasis" : "canalithiasis";
}

export function defaultPatternForCanal(
  canal: CanalType,
): ObservedNystagmusPattern {
  if (canal === "posterior") return "up_torsional";
  if (canal === "anterior") return "down";
  return "geotropic";
}

export function observedPatternOptions(
  findings: TriggerFinding[],
): Array<{
  value: ObservedNystagmusPattern;
  label: string;
  hint: string;
}> {
  const canals = new Set(findings.map((f) => f.canal));
  const options: Array<{
    value: ObservedNystagmusPattern;
    label: string;
    hint: string;
  }> = [];

  if (canals.has("posterior")) {
    options.push({
      value: "up_torsional",
      label: "Upbeat + torsional",
      hint: "Dix-Hallpike → posterior canal",
    });
  }
  if (canals.has("anterior")) {
    options.push({
      value: "down",
      label: "Downbeat vertical",
      hint: "Deep hang → anterior canal",
    });
  }
  if (canals.has("lateral")) {
    options.push(
      {
        value: "geotropic",
        label: "Geotropic horizontal",
        hint: "Toward ground → lateral canalithiasis",
      },
      {
        value: "ageotropic",
        label: "Ageotropic horizontal",
        hint: "Away from ground → lateral cupulolithiasis",
      },
    );
  }

  return options;
}

/** True when pose findings alone are ambiguous (e.g. DH right + roll right). */
export function needsNystagmusDifferentiation(
  findings: TriggerFinding[],
): boolean {
  const canals = new Set(findings.map((f) => f.canal));
  const hasVertical = canals.has("posterior") || canals.has("anterior");
  const hasLateral = canals.has("lateral");
  return hasVertical && hasLateral;
}

/** Ask for beat direction when vertical + lateral findings conflict. */
export function shouldAskObservedPattern(findings: TriggerFinding[]): boolean {
  return needsNystagmusDifferentiation(findings);
}

export const initialAnswers: AssessmentAnswers = {
  redFlags: null,
  timingTrigger: null,
  triggerCanal: null,
  triggerFindings: [],
  dixHallpike: null,
  nystagmusDirection: null,
  nystagmusDuration: null,
  supineRoll: null,
  horizontalType: null,
  affectedSide: null,
};

export type QuestionId =
  | "redFlags"
  | "timingTrigger"
  | "triggerPosition"
  | "dixHallpike"
  | "nystagmusDirection"
  | "nystagmusDuration"
  | "supineRoll"
  | "horizontalType"
  | "affectedSide";

export interface QuestionOption {
  value: string;
  label: string;
  hint?: string;
}

export interface QuestionGuideSection {
  title: string;
  body: string;
  steps?: string[];
}

export interface Question {
  id: QuestionId;
  title: string;
  description: string;
  options: QuestionOption[];
  /** Interactive pose step instead of multiple-choice options. */
  interactive?: "pose";
  /** Optional how-to guidance shown above the answer choices. */
  guide?: QuestionGuideSection[];
}

export function getNextQuestion(answers: AssessmentAnswers): Question | null {
  if (answers.redFlags === null) {
    return {
      id: "redFlags",
      title: "Are red flags present?",
      description:
        "Screen for stroke risk before BPPV testing. If any item below is present, stop CRP and escalate.",
      guide: [
        {
          title: "Red flags",
          body: "Check for:",
          steps: [
            "Sudden severe headache",
            "Weakness, numbness, speech or vision change",
            "Cannot walk / severe unsteadiness",
            "Severe neck pain",
          ],
        },
        {
          title: "HINTS (only if vertigo is continuous)",
          body: "Three quick bedside tests:",
          steps: [
            "Head Impulse — catch-up saccade = usually peripheral; normal impulse = worry central",
            "Nystagmus — one-way horizontal = peripheral; direction-changing / vertical / torsional = central",
            "Test of Skew — vertical eye shift on alternate cover = central",
          ],
        },
        {
          title: "If red flags or central HINTS",
          body: "Do not reposition. Start stroke workup:",
          steps: [
            "ABCs + glucose + neuro exam",
            "Activate your local stroke / emergency pathway",
            "Urgent imaging (CT/MRI as per protocol)",
          ],
        },
      ],
      options: [
        {
          value: "yes",
          label: "Yes — red flags or central HINTS",
          hint: "Stop CRP → stroke workup",
        },
        {
          value: "no",
          label: "No — clear to continue",
          hint: "Continue positional BPPV assessment",
        },
      ],
    };
  }

  if (answers.redFlags) return null;

  if (answers.timingTrigger === null) {
    return {
      id: "timingTrigger",
      title: "Classify by timing & trigger",
      description: "How do the episodes start and how long do they last?",
      options: [
        {
          value: "positional",
          label: "Triggered positional",
          hint: "Brief spinning when rolling in bed or looking up — suspect BPPV",
        },
        {
          value: "spontaneous",
          label: "Continuous or spontaneous",
          hint: "Ongoing dizziness — consider neuritis, migraine, or other causes",
        },
      ],
    };
  }

  if (answers.timingTrigger === "spontaneous") return null;

  if (answers.triggerCanal === null) {
    return {
      id: "triggerPosition",
      title: "Which position triggers nystagmus?",
      description:
        "Move into each provocative pose and watch for nystagmus. If both Dix-Hallpike and supine roll look positive, use beat direction to tell the canals apart.",
      options: [],
      interactive: "pose",
    };
  }

  if (answers.triggerCanal === "posterior") {
    if (answers.nystagmusDuration === null) {
      return {
        id: "nystagmusDuration",
        title: "Nystagmus duration",
        description:
          "Duration distinguishes canalithiasis from cupulolithiasis in the posterior canal.",
        options: [
          {
            value: "under_60",
            label: "t < 60 sec",
            hint: "Canalithiasis → Epley",
          },
          {
            value: "over_60",
            label: "t ≥ 60 sec",
            hint: "Cupulolithiasis → Semont",
          },
        ],
      };
    }
    return null;
  }

  if (answers.triggerCanal === "anterior") {
    return null;
  }

  if (answers.triggerCanal === "lateral") {
    if (answers.horizontalType === null) {
      return horizontalTypeQuestion();
    }
    return null;
  }

  // Fallback: legacy questionnaire path if triggerCanal unset somehow
  if (answers.dixHallpike === null) {
    return {
      id: "dixHallpike",
      title: "Dix-Hallpike maneuver result",
      description:
        "After performing Dix-Hallpike, what nystagmus pattern did you observe?",
      options: [
        {
          value: "positive",
          label: "Positive vertical ± torsional",
          hint: "Vertical canal BPPV",
        },
        {
          value: "negative_or_horizontal",
          label: "Negative or horizontal nystagmus",
          hint: "Proceed to Supine Roll for lateral canal",
        },
      ],
    };
  }

  if (answers.dixHallpike === "positive") {
    if (answers.nystagmusDirection === null) {
      return {
        id: "nystagmusDirection",
        title: "Nystagmus direction",
        description:
          "Which vertical canal pattern matches the Dix-Hallpike response?",
        options: [
          {
            value: "up_torsional",
            label: "Vertical UP + torsional",
            hint: "Posterior canal",
          },
          {
            value: "down",
            label: "Vertical DOWN",
            hint: "Anterior canal",
          },
        ],
      };
    }

    if (answers.nystagmusDuration === null) {
      const isPosterior = answers.nystagmusDirection === "up_torsional";
      return {
        id: "nystagmusDuration",
        title: "Nystagmus duration",
        description: isPosterior
          ? "Duration distinguishes canalithiasis from cupulolithiasis in the posterior canal."
          : "Anterior canal BPPV typically presents with short-duration nystagmus (canalithiasis).",
        options: isPosterior
          ? [
              {
                value: "under_60",
                label: "t < 60 sec",
                hint: "Canalithiasis → Epley",
              },
              {
                value: "over_60",
                label: "t ≥ 60 sec",
                hint: "Cupulolithiasis → Semont",
              },
            ]
          : [
              {
                value: "under_60",
                label: "t < 60 sec",
                hint: "Canalithiasis → Deep Head Hang",
              },
            ],
      };
    }

    if (answers.affectedSide === null) {
      return sideQuestion();
    }

    return null;
  }

  if (answers.supineRoll === null) {
    return {
      id: "supineRoll",
      title: "Supine Roll (lateral canal) result",
      description:
        "Perform the Supine Roll maneuver to assess the horizontal canal.",
      options: [
        { value: "positive", label: "Positive", hint: "Horizontal canal BPPV" },
        {
          value: "negative",
          label: "Negative",
          hint: "Rule out BPPV; reassess later",
        },
      ],
    };
  }

  if (answers.supineRoll === "negative") return null;

  if (answers.horizontalType === null) {
    return horizontalTypeQuestion();
  }

  if (answers.affectedSide === null) return sideQuestion();

  return null;
}

function sideQuestion(): Question {
  return {
    id: "affectedSide",
    title: "Which side is affected?",
    description:
      "Select the ear/canal side that produced the stronger or diagnostic response.",
    options: [
      { value: "right", label: "Right ear" },
      { value: "left", label: "Left ear" },
    ],
  };
}

/** Chart step: horizontal nystagmus type after positive supine roll. */
function horizontalTypeQuestion(): Question {
  return {
    id: "horizontalType",
    title: "Horizontal nystagmus type",
    description:
      "With the patient supine, roll the head (or body) to each side and watch the horizontal fast phase.",
    guide: [
      {
        title: "How to check",
        body: "Compare both ears-down positions.",
        steps: [
          "Lie flat, then turn head ~90° right — watch eyes",
          "Return to center, then turn ~90° left — watch eyes",
          "Note: which way the fast phase beats, and which side feels worse",
        ],
      },
      {
        title: "Geotropic",
        body: "Fast phase toward the ground (beating down toward the lower ear).",
        steps: [
          "Usually stronger / worse symptoms with the affected ear down",
          "Typically brief (t < 60 sec) → canalithiasis",
          "Treat with BBQ (Lempert) or Gufoni",
        ],
      },
      {
        title: "Ageotropic / apogeotropic",
        body: "Fast phase away from the ground (beating up toward the upper ear).",
        steps: [
          "Usually less severe with the affected ear down",
          "Often lasts longer (t ≥ 60 sec) → cupulolithiasis",
          "Detach debris (shake/vibrate), then Modified Gufoni / Appiani / Casani",
        ],
      },
    ],
    options: [
      {
        value: "geotropic",
        label: "Geotropic (toward ground)",
        hint: "Affected side = worse; canalithiasis → BBQ / Gufoni",
      },
      {
        value: "ageotropic",
        label: "Ageotropic / apogeotropic (away from ground)",
        hint: "Affected side = less severe; cupulolithiasis → detach then modified Gufoni",
      },
    ],
  };
}

export function findingKey(finding: TriggerFinding): string {
  return `${finding.canal}:${finding.side}`;
}

export function formatFinding(finding: TriggerFinding): string {
  const ear = finding.side === "right" ? "Right" : "Left";
  return `${ear} ${canalLabels[finding.canal].toLowerCase()}`;
}

/**
 * Map demonstrated provocative pose(s) to downstream assessment answers.
 * `canal`/`side` are the primary (strongest) finding used for treatment pathway.
 * Optional `observedPattern` differentiates e.g. Dix-Hallpike vs supine roll.
 */
export function applyTriggerPosition(
  answers: AssessmentAnswers,
  canal: CanalType,
  side: Side,
  findings: TriggerFinding[] = [{ canal, side }],
  observedPattern?: ObservedNystagmusPattern | null,
): AssessmentAnswers {
  const unique = new Map<string, TriggerFinding>();
  for (const finding of findings) unique.set(findingKey(finding), finding);
  if (!unique.has(findingKey({ canal, side }))) {
    unique.set(findingKey({ canal, side }), { canal, side });
  }

  const pattern =
    observedPattern ??
    (canal === "posterior"
      ? "up_torsional"
      : canal === "anterior"
        ? "down"
        : null);
  const resolvedCanal = pattern ? canalForObservedPattern(pattern) : canal;
  const matchingFinding =
    [...unique.values()].find(
      (f) => f.canal === resolvedCanal && f.side === side,
    ) ??
    [...unique.values()].find((f) => f.canal === resolvedCanal) ??
    { canal: resolvedCanal, side };

  const next: AssessmentAnswers = {
    ...answers,
    triggerCanal: matchingFinding.canal,
    affectedSide: matchingFinding.side,
    triggerFindings: [...unique.values()],
  };

  if (matchingFinding.canal === "posterior") {
    next.dixHallpike = "positive";
    next.nystagmusDirection = "up_torsional";
    next.supineRoll = uniqueHasLateral(unique) ? "positive" : null;
    next.horizontalType = null;
    next.nystagmusDuration = null;
  } else if (matchingFinding.canal === "anterior") {
    next.dixHallpike = "positive";
    next.nystagmusDirection = "down";
    next.nystagmusDuration = "under_60";
    next.supineRoll = uniqueHasLateral(unique) ? "positive" : null;
    next.horizontalType = null;
  } else {
    next.dixHallpike = uniqueHasVertical(unique)
      ? "positive"
      : "negative_or_horizontal";
    next.nystagmusDirection = null;
    next.supineRoll = "positive";
    next.nystagmusDuration = null;
    next.horizontalType = null;
    if (pattern === "geotropic" || pattern === "ageotropic") {
      next.horizontalType = pattern;
      next.nystagmusDuration = pattern === "geotropic" ? "under_60" : "over_60";
    }
  }

  return next;
}

function uniqueHasLateral(unique: Map<string, TriggerFinding>): boolean {
  for (const finding of unique.values()) {
    if (finding.canal === "lateral") return true;
  }
  return false;
}

function uniqueHasVertical(unique: Map<string, TriggerFinding>): boolean {
  for (const finding of unique.values()) {
    if (finding.canal === "posterior" || finding.canal === "anterior")
      return true;
  }
  return false;
}

function multiCanalNote(answers: AssessmentAnswers): string {
  const findings = answers.triggerFindings ?? [];
  if (findings.length <= 1) return "";
  const primaryKey = findingKey({
    canal: answers.triggerCanal!,
    side: answers.affectedSide ?? "right",
  });
  const others = findings
    .filter((f) => findingKey(f) !== primaryKey)
    .map(formatFinding);
  if (others.length === 0) return "";
  return ` Also positive: ${others.join(", ")} — treat the clearest/strongest canal first, then reassess (multi-canal BPPV is possible).`;
}

export function applyAnswer(
  answers: AssessmentAnswers,
  questionId: QuestionId,
  value: string,
): AssessmentAnswers {
  const next = { ...answers };

  switch (questionId) {
    case "redFlags":
      next.redFlags = value === "yes";
      break;
    case "timingTrigger":
      next.timingTrigger = value as AssessmentAnswers["timingTrigger"];
      break;
    case "triggerPosition":
      break;
    case "dixHallpike":
      next.dixHallpike = value as AssessmentAnswers["dixHallpike"];
      break;
    case "nystagmusDirection":
      next.nystagmusDirection =
        value as AssessmentAnswers["nystagmusDirection"];
      break;
    case "nystagmusDuration":
      next.nystagmusDuration = value as AssessmentAnswers["nystagmusDuration"];
      break;
    case "supineRoll":
      next.supineRoll = value as AssessmentAnswers["supineRoll"];
      break;
    case "horizontalType":
      next.horizontalType = value as AssessmentAnswers["horizontalType"];
      next.nystagmusDuration = value === "geotropic" ? "under_60" : "over_60";
      break;
    case "affectedSide":
      next.affectedSide = value as Side;
      break;
  }

  return next;
}

export function isAssessmentComplete(answers: AssessmentAnswers): boolean {
  return getNextQuestion(answers) === null && answers.redFlags !== null;
}

/** Count answered fields for progress UI (ignores empty arrays). */
export function countAnswered(answers: AssessmentAnswers): number {
  return Object.entries(answers).filter(([, value]) => {
    if (Array.isArray(value)) return value.length > 0;
    return value !== null;
  }).length;
}

export function deriveDiagnosis(answers: AssessmentAnswers): Diagnosis {
  const side: Side = answers.affectedSide ?? "right";
  const note = multiCanalNote(answers);
  const primaryKey =
    answers.triggerCanal && answers.affectedSide
      ? findingKey({
          canal: answers.triggerCanal,
          side: answers.affectedSide,
        })
      : null;
  const additionalFindings = (answers.triggerFindings ?? []).filter(
    (f) => primaryKey === null || findingKey(f) !== primaryKey,
  );

  if (answers.redFlags) {
    return {
      kind: "red_flag",
      canal: null,
      side,
      pathology: null,
      treatment: "hints_workup",
      title: "Red flags — urgent evaluation",
      summary:
        "Do not perform canalith repositioning. Complete HINTS if vertigo is continuous (Head Impulse, Nystagmus pattern, Test of Skew). Central HINTS or other red flags → activate stroke pathway, ABCs/glucose, and urgent neuroimaging per local protocol.",
    };
  }

  if (answers.timingTrigger === "spontaneous") {
    return {
      kind: "other",
      canal: null,
      side,
      pathology: null,
      treatment: "other_causes",
      title: "Non-positional vertigo",
      summary:
        "Continuous or spontaneous dizziness points away from classic BPPV. Evaluate for vestibular neuritis, vestibular migraine, and other peripheral or central causes.",
    };
  }

  if (
    answers.dixHallpike === "positive" &&
    answers.nystagmusDirection === "up_torsional"
  ) {
    const isCanalithiasis = answers.nystagmusDuration === "under_60";
    return {
      kind: "bppv",
      canal: "posterior",
      side,
      pathology: isCanalithiasis ? "canalithiasis" : "cupulolithiasis",
      treatment: isCanalithiasis ? "epley" : "semont",
      title: `${capitalize(side)} posterior canal BPPV`,
      summary:
        (isCanalithiasis
          ? "Short-duration upbeat-torsional nystagmus indicates free-floating otoconia (canalithiasis). Treat with the Epley maneuver."
          : "Persistent nystagmus suggests otoconia adhered to the cupula (cupulolithiasis). Treat with the Semont liberatory maneuver.") +
        note,
      additionalFindings,
    };
  }

  if (
    answers.dixHallpike === "positive" &&
    answers.nystagmusDirection === "down"
  ) {
    return {
      kind: "bppv",
      canal: "anterior",
      side,
      pathology: "canalithiasis",
      treatment: "deep_head_hang",
      title: `${capitalize(side)} anterior canal BPPV`,
      summary:
        "Downbeat nystagmus on Dix-Hallpike suggests anterior canal canalithiasis. Treat with the Deep Head Hang maneuver." +
        note,
      additionalFindings,
    };
  }

  if (answers.supineRoll === "negative") {
    return {
      kind: "rule_out",
      canal: null,
      side,
      pathology: null,
      treatment: "rule_out_bppv",
      title: "BPPV not confirmed",
      summary:
        "Dix-Hallpike and Supine Roll were negative. Rule out BPPV for now, reassess later, and consider alternative diagnoses.",
    };
  }

  if (answers.horizontalType === "geotropic") {
    return {
      kind: "bppv",
      canal: "lateral",
      side,
      pathology: "canalithiasis",
      treatment: "bbq_lempert",
      title: `${capitalize(side)} lateral canal BPPV (geotropic)`,
      summary:
        "Geotropic horizontal nystagmus with worse symptoms on the affected side indicates free otoconia in the lateral canal. Treat with BBQ (Lempert) or Gufoni maneuver." +
        note,
      additionalFindings,
    };
  }

  return {
    kind: "bppv",
    canal: "lateral",
    side,
    pathology: "cupulolithiasis",
    treatment: "modified_gufoni",
    title: `${capitalize(side)} lateral canal BPPV (ageotropic)`,
    summary:
      "Ageotropic nystagmus with less severe symptoms on the affected side suggests cupulolithiasis. Detach debris (shake/vibrate), then use Modified Gufoni, Appiani, or Casani." +
      note,
    additionalFindings,
  };
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
