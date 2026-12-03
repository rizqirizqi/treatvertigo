import { useSyncExternalStore } from "react";
import {
  applyAnswer,
  applyTriggerPosition,
  deriveDiagnosis,
  getNextQuestion,
  initialAnswers,
  isAssessmentComplete,
  type QuestionId,
} from "./assessment";
import { getManeuverSteps, neutralBody, neutralHead } from "./maneuvers";
import { restingCanalT } from "./canals";
import type { ObservedNystagmusPattern } from "./assessment";
import type { NystagmusPattern } from "./nystagmus";
import type {
  AppPhase,
  AssessmentAnswers,
  BodyPose,
  CanalType,
  Diagnosis,
  HeadPose,
  ManeuverStep,
  Pathology,
  Side,
  TriggerFinding,
} from "./types";

export interface NystagmusPreview {
  canal: CanalType;
  side: Side;
  pathology: Pathology;
}

export interface NystagmusLive {
  active: boolean;
  label: string;
  description: string;
  intensity: number;
  beatsPerSecond: number;
  pattern: NystagmusPattern | null;
}

const quietNystagmus: NystagmusLive = {
  active: false,
  label: "No nystagmus",
  description: "Eyes are stable in this position.",
  intensity: 0,
  beatsPerSecond: 0,
  pattern: null,
};

interface AppState {
  phase: AppPhase;
  answers: AssessmentAnswers;
  answerHistory: AssessmentAnswers[];
  diagnosis: Diagnosis | null;
  headPose: HeadPose;
  bodyPose: BodyPose;
  isPlayingPathology: boolean;
  isPlayingTreatment: boolean;
  maneuverSteps: ManeuverStep[];
  maneuverStepIndex: number;
  manualControl: "head" | "canal" | null;
  canalParticleT: number;
  /** Live |debris velocity| along canal (path units/sec); high-frequency, silent updates. */
  debrisSpeed: number;
  selectedCanal: CanalType | null;
  isDraggingCanal: boolean;
  forceNystagmus: boolean;
  nystagmusPreview: NystagmusPreview | null;
  nystagmusLive: NystagmusLive;
  nystagmusBoutKey: number;
  simulationResetKey: number;
  maneuverSeekKey: number;
  setPhase: (phase: AppPhase) => void;
  answerQuestion: (questionId: QuestionId, value: string) => void;
  confirmTriggerPosition: (
    canal: CanalType,
    side: Side,
    findings?: TriggerFinding[],
    observedPattern?: ObservedNystagmusPattern | null,
  ) => void;
  setNystagmusPreview: (preview: NystagmusPreview | null) => void;
  goBackAssessment: () => void;
  resetAssessment: () => void;
  startAssessment: () => void;
  setHeadPose: (pose: Partial<HeadPose>) => void;
  setBodyPose: (pose: Partial<BodyPose>) => void;
  setPatientPose: (poses: {
    head?: Partial<HeadPose>;
    body?: Partial<BodyPose>;
  }) => void;
  setManualControl: (mode: "head" | "canal" | null) => void;
  setCanalParticleT: (t: number) => void;
  setDebrisSpeed: (speed: number) => void;
  setSelectedCanal: (canal: CanalType | null) => void;
  setDraggingCanal: (dragging: boolean) => void;
  setForceNystagmus: (force: boolean) => void;
  setNystagmusLive: (live: NystagmusLive) => void;
  bumpNystagmusBout: () => void;
  setPlayingPathology: (playing: boolean) => void;
  setPlayingTreatment: (playing: boolean) => void;
  setManeuverStepIndex: (index: number) => void;
  seekManeuverStep: (delta: number) => void;
  resetSimulation: () => void;
  goToPathology: () => void;
  goToTreatment: () => void;
  goToFollowup: () => void;
}

type Listener = () => void;

const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function assign(partial: Partial<AppState>) {
  state = { ...state, ...partial };
  emit();
}

function patch(updater: (current: AppState) => Partial<AppState>) {
  assign(updater(state));
}

function finalizeAssessmentAnswers(
  answers: AssessmentAnswers,
  options?: { keepPose?: boolean; pushHistory?: boolean },
) {
  const complete = isAssessmentComplete(answers);
  const diagnosis = complete ? deriveDiagnosis(answers) : null;
  const maneuverSteps = diagnosis
    ? getManeuverSteps(diagnosis.treatment, diagnosis.side)
    : [];
  const answerHistory =
    options?.pushHistory === false
      ? state.answerHistory
      : [...state.answerHistory, state.answers];

  assign({
    answers,
    answerHistory,
    diagnosis,
    maneuverSteps,
    maneuverStepIndex: 0,
    phase: complete ? "pathology" : "assess",
    isPlayingPathology: false,
    canalParticleT: restingCanalT(diagnosis?.canal, diagnosis?.pathology),
    debrisSpeed: 0,
    headPose: options?.keepPose && !complete ? state.headPose : neutralHead,
    bodyPose: options?.keepPose && !complete ? state.bodyPose : neutralBody,
    selectedCanal: diagnosis?.canal ?? answers.triggerCanal,
    isDraggingCanal: false,
    manualControl: null,
    forceNystagmus: false,
    nystagmusPreview: null,
    nystagmusLive: quietNystagmus,
    nystagmusBoutKey: state.nystagmusBoutKey + 1,
    simulationResetKey: state.simulationResetKey + 1,
  });
}

let state: AppState = {
  phase: "home",
  answers: initialAnswers,
  answerHistory: [],
  diagnosis: null,
  headPose: neutralHead,
  bodyPose: neutralBody,
  isPlayingPathology: false,
  isPlayingTreatment: false,
  maneuverSteps: [],
  maneuverStepIndex: 0,
  manualControl: null,
  canalParticleT: 0.16,
  debrisSpeed: 0,
  selectedCanal: null,
  isDraggingCanal: false,
  forceNystagmus: false,
  nystagmusPreview: null,
  nystagmusLive: quietNystagmus,
  nystagmusBoutKey: 0,
  simulationResetKey: 0,
  maneuverSeekKey: 0,

  setPhase: (phase) => assign({ phase }),

  startAssessment: () =>
    assign({
      phase: "assess",
      answers: initialAnswers,
      answerHistory: [],
      diagnosis: null,
      headPose: neutralHead,
      bodyPose: neutralBody,
      isPlayingPathology: false,
      isPlayingTreatment: false,
      maneuverSteps: [],
      maneuverStepIndex: 0,
      manualControl: null,
      canalParticleT: 0.12,
      debrisSpeed: 0,
      selectedCanal: null,
      isDraggingCanal: false,
      forceNystagmus: false,
      nystagmusPreview: null,
      nystagmusLive: quietNystagmus,
      nystagmusBoutKey: 0,
    }),

  answerQuestion: (questionId, value) => {
    const answers = applyAnswer(state.answers, questionId, value);
    finalizeAssessmentAnswers(answers);
  },

  confirmTriggerPosition: (canal, side, findings, observedPattern) => {
    const answers = applyTriggerPosition(
      state.answers,
      canal,
      side,
      findings ?? [{ canal, side }],
      observedPattern,
    );
    finalizeAssessmentAnswers(answers, { keepPose: true });
  },

  setNystagmusPreview: (preview) => {
    const prev = state.nystagmusPreview;
    const same =
      (prev === null && preview === null) ||
      (prev !== null &&
        preview !== null &&
        prev.canal === preview.canal &&
        prev.side === preview.side &&
        prev.pathology === preview.pathology);
    if (same) return;
    assign({
      nystagmusPreview: preview,
      nystagmusBoutKey: state.nystagmusBoutKey + 1,
      nystagmusLive: preview ? state.nystagmusLive : quietNystagmus,
    });
  },

  goBackAssessment: () => {
    if (state.answerHistory.length === 0) {
      state.resetAssessment();
      return;
    }

    const answerHistory = [...state.answerHistory];
    const previous = answerHistory.pop()!;
    assign({
      answers: previous,
      answerHistory,
      diagnosis: null,
      maneuverSteps: [],
      maneuverStepIndex: 0,
      phase: "assess",
      isPlayingPathology: false,
      isPlayingTreatment: false,
      headPose: neutralHead,
      bodyPose: neutralBody,
      selectedCanal: previous.triggerCanal,
      isDraggingCanal: false,
      manualControl: null,
      forceNystagmus: false,
      nystagmusPreview: null,
      nystagmusLive: quietNystagmus,
      nystagmusBoutKey: state.nystagmusBoutKey + 1,
      canalParticleT: 0.12,
      debrisSpeed: 0,
    });
  },

  resetAssessment: () =>
    assign({
      phase: "home",
      answers: initialAnswers,
      answerHistory: [],
      diagnosis: null,
      headPose: neutralHead,
      bodyPose: neutralBody,
      isPlayingPathology: false,
      isPlayingTreatment: false,
      maneuverSteps: [],
      maneuverStepIndex: 0,
      manualControl: null,
      canalParticleT: 0.12,
      debrisSpeed: 0,
      selectedCanal: null,
      isDraggingCanal: false,
      forceNystagmus: false,
      nystagmusPreview: null,
      nystagmusLive: quietNystagmus,
      nystagmusBoutKey: 0,
    }),

  setHeadPose: (pose) =>
    patch((current) => ({
      headPose: { ...current.headPose, ...pose },
    })),

  setBodyPose: (pose) =>
    patch((current) => ({
      bodyPose: { ...current.bodyPose, ...pose },
    })),

  setPatientPose: ({ head, body }) =>
    patch((current) => ({
      headPose: head ? { ...current.headPose, ...head } : current.headPose,
      bodyPose: body ? { ...current.bodyPose, ...body } : current.bodyPose,
    })),

  setManualControl: (mode) =>
    assign({
      manualControl: mode,
      isPlayingPathology: false,
      isPlayingTreatment: false,
    }),

  setCanalParticleT: (t) =>
    assign({ canalParticleT: Math.min(1, Math.max(0, t)) }),

  // High-frequency; mute emit so React subscribers are not flooded each frame.
  setDebrisSpeed: (speed) => {
    const next = Math.max(0, speed);
    if (Math.abs(state.debrisSpeed - next) < 0.004) return;
    state = { ...state, debrisSpeed: next };
  },

  setSelectedCanal: (canal) =>
    assign({
      selectedCanal: canal,
      manualControl: canal ? "head" : state.manualControl,
      isPlayingPathology: false,
      isPlayingTreatment: false,
    }),

  setDraggingCanal: (dragging) =>
    assign({
      isDraggingCanal: dragging,
      manualControl: dragging ? "head" : state.manualControl,
      isPlayingPathology: dragging ? false : state.isPlayingPathology,
      isPlayingTreatment: dragging ? false : state.isPlayingTreatment,
    }),

  setForceNystagmus: (force) =>
    patch((current) => ({
      forceNystagmus: force,
      nystagmusBoutKey: force
        ? current.nystagmusBoutKey + 1
        : current.nystagmusBoutKey,
    })),

  bumpNystagmusBout: () =>
    patch((current) => ({ nystagmusBoutKey: current.nystagmusBoutKey + 1 })),

  setNystagmusLive: (live) => {
    const prev = state.nystagmusLive;
    if (
      prev.active === live.active &&
      prev.label === live.label &&
      prev.pattern === live.pattern &&
      Math.abs(prev.intensity - live.intensity) < 0.05
    ) {
      return;
    }
    assign({ nystagmusLive: live });
  },

  setPlayingPathology: (playing) =>
    assign({
      isPlayingPathology: playing,
      isPlayingTreatment: playing ? false : state.isPlayingTreatment,
      manualControl: playing ? null : state.manualControl,
      isDraggingCanal: playing ? false : state.isDraggingCanal,
    }),

  setPlayingTreatment: (playing) => {
    const steps = state.maneuverSteps;
    const finished =
      playing &&
      !state.isPlayingTreatment &&
      steps.length > 0 &&
      state.maneuverStepIndex >= steps.length - 1;
    const restartFromStart =
      playing &&
      !state.isPlayingTreatment &&
      (finished || state.maneuverStepIndex === 0);
    const first = finished ? steps[0] : undefined;
    const startT = restingCanalT(
      state.diagnosis?.canal,
      state.diagnosis?.pathology,
    );

    assign({
      isPlayingTreatment: playing,
      isPlayingPathology: playing ? false : state.isPlayingPathology,
      manualControl: playing ? null : state.manualControl,
      isDraggingCanal: playing ? false : state.isDraggingCanal,
      // Resume mid-maneuver after Pause; restart only from the end
      maneuverStepIndex: finished ? 0 : state.maneuverStepIndex,
      headPose: first?.pose ?? state.headPose,
      bodyPose: first?.body ?? state.bodyPose,
      canalParticleT: restartFromStart ? startT : state.canalParticleT,
      debrisSpeed: restartFromStart ? 0 : state.debrisSpeed,
      simulationResetKey: finished
        ? state.simulationResetKey + 1
        : state.simulationResetKey,
    });
  },

  setManeuverStepIndex: (index) =>
    patch((current) => ({
      maneuverStepIndex: index,
      nystagmusBoutKey: current.nystagmusBoutKey + 1,
    })),

  seekManeuverStep: (delta) => {
    const steps = state.maneuverSteps;
    if (steps.length === 0) return;
    const next = Math.max(
      0,
      Math.min(steps.length - 1, state.maneuverStepIndex + delta),
    );
    if (next === state.maneuverStepIndex) return;
    const step = steps[next];
    if (!step) return;
    assign({
      maneuverStepIndex: next,
      headPose: step.pose,
      bodyPose: step.body,
      canalParticleT: step.debrisT,
      manualControl: null,
      isDraggingCanal: false,
      nystagmusBoutKey: state.nystagmusBoutKey + 1,
      maneuverSeekKey: state.maneuverSeekKey + 1,
    });
  },

  resetSimulation: () =>
    patch((current) => {
      const first =
        current.phase === "treatment" ? current.maneuverSteps[0] : undefined;
      return {
        headPose: first?.pose ?? neutralHead,
        bodyPose: first?.body ?? neutralBody,
        canalParticleT: restingCanalT(
          current.diagnosis?.canal,
          current.diagnosis?.pathology,
        ),
        debrisSpeed: 0,
        manualControl: null,
        isPlayingPathology: false,
        isPlayingTreatment: false,
        maneuverStepIndex: 0,
        forceNystagmus: false,
        nystagmusPreview: null,
        nystagmusLive: quietNystagmus,
        simulationResetKey: current.simulationResetKey + 1,
      };
    }),

  goToPathology: () =>
    assign({
      phase: "pathology",
      isPlayingPathology: false,
      isPlayingTreatment: false,
      headPose: neutralHead,
      bodyPose: neutralBody,
      canalParticleT: restingCanalT(
        state.diagnosis?.canal,
        state.diagnosis?.pathology,
      ),
      debrisSpeed: 0,
      selectedCanal: state.diagnosis?.canal ?? null,
      isDraggingCanal: false,
      forceNystagmus: false,
      nystagmusPreview: null,
      nystagmusLive: quietNystagmus,
      nystagmusBoutKey: state.nystagmusBoutKey + 1,
      simulationResetKey: state.simulationResetKey + 1,
    }),

  goToTreatment: () => {
    const first = state.maneuverSteps[0];
    assign({
      phase: "treatment",
      isPlayingPathology: false,
      isPlayingTreatment: true,
      maneuverStepIndex: 0,
      headPose: first?.pose ?? neutralHead,
      bodyPose: first?.body ?? neutralBody,
      canalParticleT: restingCanalT(
        state.diagnosis?.canal,
        state.diagnosis?.pathology,
      ),
      debrisSpeed: 0,
      manualControl: null,
      isDraggingCanal: false,
      forceNystagmus: false,
      nystagmusPreview: null,
      nystagmusBoutKey: state.nystagmusBoutKey + 1,
      simulationResetKey: state.simulationResetKey + 1,
    });
  },

  goToFollowup: () =>
    assign({
      phase: "followup",
      isPlayingPathology: false,
      isPlayingTreatment: false,
      headPose: neutralHead,
      bodyPose: neutralBody,
      isDraggingCanal: false,
      forceNystagmus: false,
      nystagmusPreview: null,
      nystagmusLive: quietNystagmus,
    }),
};

export function useAppStore<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(state),
  );
}

useAppStore.getState = () => state;

export function useCurrentQuestion() {
  return getNextQuestion(useAppStore((s) => s.answers));
}
