import {
  ChevronLeft,
  ChevronRight,
  Hand,
  Pause,
  Play,
  RotateCcw,
  Waves,
} from "lucide-react";
import { formatFinding } from "../../lib/assessment";
import { canalLabels } from "../../lib/canals";
import {
  debrisStageLabel,
  neutralBody,
  neutralHead,
  treatmentLabels,
} from "../../lib/maneuvers";
import { provocativePoseFor } from "../../lib/nystagmus";
import type { CanalType, HeadPose, Side } from "../../lib/types";
import { useAppStore } from "../../lib/store";
import { SimulationCanvas } from "./SimulationCanvas";

function poseFromDebris(canal: CanalType, t: number, side: Side): HeadPose {
  const yawSign = side === "right" ? -1 : 1;
  const rollSign = side === "right" ? 1 : -1;
  if (canal === "lateral") {
    if (t < 0.5) {
      return { pitch: -90, yaw: yawSign * (1 - t / 0.5) * 90, roll: 0 };
    }
    return {
      pitch: -90,
      yaw: 0,
      roll: -rollSign * ((t - 0.5) / 0.5) * 180,
    };
  }
  if (canal === "anterior") {
    if (t < 0.58) {
      return { pitch: -(t / 0.58) * 145, yaw: 0, roll: 0 };
    }
    return {
      pitch: -145 + ((t - 0.58) / 0.42) * 145,
      yaw: 0,
      roll: 0,
    };
  }
  if (t < 0.52) {
    return {
      pitch: -(Math.max(0, t - 0.12) / 0.4) * 120,
      yaw: yawSign * 45,
      roll: 0,
    };
  }
  return {
    pitch: -120 + ((t - 0.52) / 0.48) * 120,
    yaw: -yawSign * 45,
    roll: -rollSign * Math.min(90, ((t - 0.52) / 0.35) * 90),
  };
}

export function SimulationPanel() {
  const phase = useAppStore((s) => s.phase);
  const diagnosis = useAppStore((s) => s.diagnosis);
  const headPose = useAppStore((s) => s.headPose);
  const setHeadPose = useAppStore((s) => s.setHeadPose);
  const setPatientPose = useAppStore((s) => s.setPatientPose);
  const setBodyPose = useAppStore((s) => s.setBodyPose);
  const canalParticleT = useAppStore((s) => s.canalParticleT);
  const setCanalParticleT = useAppStore((s) => s.setCanalParticleT);
  const manualControl = useAppStore((s) => s.manualControl);
  const setManualControl = useAppStore((s) => s.setManualControl);
  const isPlayingPathology = useAppStore((s) => s.isPlayingPathology);
  const isPlayingTreatment = useAppStore((s) => s.isPlayingTreatment);
  const setPlayingPathology = useAppStore((s) => s.setPlayingPathology);
  const setPlayingTreatment = useAppStore((s) => s.setPlayingTreatment);
  const maneuverSteps = useAppStore((s) => s.maneuverSteps);
  const maneuverStepIndex = useAppStore((s) => s.maneuverStepIndex);
  const seekManeuverStep = useAppStore((s) => s.seekManeuverStep);
  const goToTreatment = useAppStore((s) => s.goToTreatment);
  const goToPathology = useAppStore((s) => s.goToPathology);
  const goToFollowup = useAppStore((s) => s.goToFollowup);
  const goBackAssessment = useAppStore((s) => s.goBackAssessment);
  const resetSimulation = useAppStore((s) => s.resetSimulation);
  const resetAssessment = useAppStore((s) => s.resetAssessment);
  const nystagmusLive = useAppStore((s) => s.nystagmusLive);
  const setForceNystagmus = useAppStore((s) => s.setForceNystagmus);
  const bumpNystagmusBout = useAppStore((s) => s.bumpNystagmusBout);

  if (!diagnosis) return null;

  const isBppv = diagnosis.kind === "bppv";
  const currentStep = maneuverSteps[maneuverStepIndex];
  const treatmentFinished =
    phase === "treatment" &&
    !isPlayingTreatment &&
    maneuverSteps.length > 0 &&
    maneuverStepIndex >= maneuverSteps.length - 1;
  const title =
    phase === "treatment"
      ? treatmentLabels[diagnosis.treatment]
      : diagnosis.title;

  return (
    <section className="mx-auto flex h-[calc(100dvh-7rem)] max-h-[calc(100dvh-7rem)] w-full max-w-6xl flex-col overflow-hidden px-3 py-2 sm:h-[calc(100dvh-8.5rem)] sm:max-h-[calc(100dvh-8.5rem)] sm:px-4 sm:py-3">
      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_minmax(0,1.1fr)] gap-2 lg:grid-cols-[1.35fr_1fr] lg:grid-rows-none lg:gap-3">
        <div className="relative flex min-h-0 flex-col">
          <div className="min-h-0 flex-1 [&_>div]:h-full [&_>div]:min-h-0">
            <SimulationCanvas
              side={diagnosis.side}
              activeCanal={diagnosis.canal}
              pathology={diagnosis.pathology}
              fillHeight
              compact
            />
          </div>
        </div>

        <div className="flex min-h-0 flex-col gap-2 overflow-hidden">
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-0.5">
            <header className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-700 sm:text-xs sm:tracking-[0.18em]">
                {phase === "treatment"
                  ? "Treatment simulation"
                  : "What's happening"}
              </p>
              <h2 className="font-display text-xl font-semibold text-teal-950 sm:text-2xl">
                {title}
              </h2>
              <p className="text-xs leading-snug text-teal-900/80 sm:text-sm sm:leading-relaxed">
                {diagnosis.summary}
              </p>
              {isBppv && diagnosis.canal && diagnosis.pathology && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-medium text-teal-900 sm:px-3 sm:py-1 sm:text-xs">
                    {canalLabels[diagnosis.canal]}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900 sm:px-3 sm:py-1 sm:text-xs">
                    {diagnosis.pathology === "canalithiasis"
                      ? "Canalithiasis (free debris)"
                      : "Cupulolithiasis (adhered)"}
                  </span>
                  <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[11px] font-medium text-cyan-900 sm:px-3 sm:py-1 sm:text-xs">
                    {diagnosis.side === "right" ? "Right" : "Left"} ear
                  </span>
                  {diagnosis.additionalFindings &&
                    diagnosis.additionalFindings.length > 0 && (
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-900 sm:px-3 sm:py-1 sm:text-xs">
                        Also +{" "}
                        {diagnosis.additionalFindings
                          .map(formatFinding)
                          .join(", ")}
                      </span>
                    )}
                </div>
              )}
            </header>

            {isBppv ? (
              <>
                <div className="space-y-2 rounded-xl border border-teal-100 bg-white/80 p-2.5 sm:rounded-2xl sm:p-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-teal-950">
                      Playback
                    </h3>
                    <div className="flex gap-1.5 sm:gap-2">
                      {phase === "treatment" && (
                        <button
                          type="button"
                          onClick={() => seekManeuverStep(-1)}
                          disabled={maneuverStepIndex <= 0}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-teal-200 bg-white px-2 py-1.5 text-xs font-medium text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-40 sm:px-2.5 sm:py-2 sm:text-sm"
                          aria-label="Previous treatment step"
                        >
                          <ChevronLeft className="h-4 w-4" />
                          <span className="hidden sm:inline">Prev</span>
                        </button>
                      )}
                      {phase === "pathology" ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPlayingPathology(!isPlayingPathology)
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:px-3 sm:py-2 sm:text-sm"
                          aria-label={
                            isPlayingPathology
                              ? "Pause pathology animation"
                              : "Play pathology animation"
                          }
                        >
                          {isPlayingPathology ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                          {isPlayingPathology ? "Pause" : "Play"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setPlayingTreatment(!isPlayingTreatment)
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:px-3 sm:py-2 sm:text-sm"
                          aria-label={
                            isPlayingTreatment
                              ? "Pause treatment animation"
                              : treatmentFinished
                                ? "Replay treatment animation"
                                : "Play treatment animation"
                          }
                        >
                          {isPlayingTreatment ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                          {isPlayingTreatment
                            ? "Pause"
                            : treatmentFinished
                              ? "Replay"
                              : "Play"}
                        </button>
                      )}
                      {phase === "treatment" && (
                        <button
                          type="button"
                          onClick={() => seekManeuverStep(1)}
                          disabled={
                            maneuverStepIndex >= maneuverSteps.length - 1
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-teal-200 bg-white px-2 py-1.5 text-xs font-medium text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-40 sm:px-2.5 sm:py-2 sm:text-sm"
                          aria-label="Next treatment step"
                        >
                          <span className="hidden sm:inline">Next</span>
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={resetSimulation}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs font-medium text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:px-3 sm:py-2 sm:text-sm"
                        aria-label="Reset head and canal position"
                      >
                        <RotateCcw className="h-4 w-4" />
                        Reset
                      </button>
                    </div>
                  </div>

                  {phase === "treatment" && currentStep && (
                    <div className="space-y-1.5 rounded-xl bg-teal-50 px-2.5 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-700 sm:text-xs">
                        Step {maneuverStepIndex + 1} / {maneuverSteps.length}:{" "}
                        {currentStep.label}
                      </p>
                      <p className="text-xs text-teal-900 sm:text-sm">
                        {currentStep.narration}
                      </p>
                      <div className="rounded-lg border border-amber-200/80 bg-amber-50/90 px-2.5 py-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800 sm:text-xs">
                            Debris migration
                          </p>
                          <p className="text-[11px] font-medium text-amber-900 sm:text-xs">
                            {debrisStageLabel(canalParticleT)}
                          </p>
                        </div>
                        <div
                          className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-amber-200/70 sm:h-2"
                          role="progressbar"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={Math.round(canalParticleT * 100)}
                          aria-label="Debris progress from ampulla to utricle"
                        >
                          <div
                            className="h-full rounded-full bg-amber-500 transition-[width] duration-300 ease-out"
                            style={{
                              width: `${Math.round(canalParticleT * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {phase === "pathology" && (
                    <p className="text-xs text-teal-900/80 sm:text-sm">
                      Amber particles are free otoconia — they settle downhill
                      with gravity whenever the head moves.
                    </p>
                  )}

                  {isBppv &&
                    diagnosis.canal &&
                    (phase === "pathology" || phase === "treatment") && (
                      <div
                        className={`rounded-xl px-2.5 py-2 text-xs sm:text-sm ${
                          nystagmusLive.active
                            ? "bg-rose-50 text-rose-950"
                            : "bg-slate-50 text-slate-700"
                        }`}
                      >
                        <p className="text-[11px] font-semibold uppercase tracking-wide sm:text-xs">
                          {nystagmusLive.active
                            ? "Nystagmus active"
                            : "Nystagmus quiet"}
                        </p>
                        <p className="mt-0.5">{nystagmusLive.label}</p>
                        {nystagmusLive.description ? (
                          <p className="mt-0.5 text-[11px] opacity-80 sm:text-xs">
                            {nystagmusLive.description}
                          </p>
                        ) : null}
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setManualControl(null);
                              setForceNystagmus(false);
                              setPlayingPathology(false);
                              setPlayingTreatment(false);
                              setPatientPose({
                                head: neutralHead,
                                body: neutralBody,
                              });
                            }}
                            className="cursor-pointer rounded-lg border border-teal-200 bg-white px-2 py-1 text-[11px] font-semibold text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:px-2.5 sm:py-1.5 sm:text-xs"
                          >
                            Neutral pose
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = provocativePoseFor(
                                diagnosis.canal!,
                                diagnosis.side,
                              );
                              setManualControl(null);
                              setForceNystagmus(false);
                              setPatientPose({
                                head: next.head,
                                body: next.body,
                              });
                              bumpNystagmusBout();
                            }}
                            className="cursor-pointer rounded-lg border border-rose-200 bg-white px-2 py-1 text-[11px] font-semibold text-rose-900 transition hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 sm:px-2.5 sm:py-1.5 sm:text-xs"
                          >
                            Provocative pose
                          </button>
                        </div>
                      </div>
                    )}
                </div>

                <div className="space-y-2 rounded-xl border border-teal-100 bg-white/80 p-2.5 sm:space-y-3 sm:rounded-2xl sm:p-3">
                  <div className="flex items-center gap-2">
                    <Hand className="h-4 w-4 text-teal-700" />
                    <h3 className="text-sm font-semibold text-teal-950">
                      Manual exploration
                    </h3>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setManualControl(
                          manualControl === "canal" ? null : "canal",
                        )
                      }
                      className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:px-3 sm:py-2 sm:text-sm ${
                        manualControl === "canal"
                          ? "bg-cyan-600 text-white"
                          : "border border-teal-200 bg-white text-teal-900 hover:bg-teal-50"
                      }`}
                      aria-pressed={manualControl === "canal"}
                    >
                      {manualControl === "canal"
                        ? "Resume gravity"
                        : "Scrub debris manually"}
                    </button>
                  </div>

                  <label className="block space-y-0.5">
                    <span className="text-[11px] font-medium text-teal-800 sm:text-xs">
                      Head pitch (nod)
                    </span>
                    <input
                      type="range"
                      min={-150}
                      max={40}
                      value={headPose.pitch}
                      onChange={(e) => {
                        setManualControl(null);
                        setBodyPose({ pitch: 0, yaw: 0, roll: 0 });
                        setHeadPose({ pitch: Number(e.target.value) });
                      }}
                      className="w-full cursor-pointer accent-teal-700"
                      aria-label="Head pitch"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <span className="text-[11px] font-medium text-teal-800 sm:text-xs">
                      Head yaw (turn)
                    </span>
                    <input
                      type="range"
                      min={-120}
                      max={120}
                      value={headPose.yaw}
                      onChange={(e) => {
                        setManualControl(null);
                        setBodyPose({ pitch: 0, yaw: 0, roll: 0 });
                        setHeadPose({ yaw: Number(e.target.value) });
                      }}
                      className="w-full cursor-pointer accent-teal-700"
                      aria-label="Head yaw"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <span className="text-[11px] font-medium text-teal-800 sm:text-xs">
                      Head roll (tilt)
                    </span>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={headPose.roll}
                      onChange={(e) => {
                        setManualControl(null);
                        setBodyPose({ pitch: 0, yaw: 0, roll: 0 });
                        setHeadPose({ roll: Number(e.target.value) });
                      }}
                      className="w-full cursor-pointer accent-teal-700"
                      aria-label="Head roll"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <Waves className="h-3.5 w-3.5 text-amber-600" />
                      <span className="text-[11px] font-medium text-teal-800 sm:text-xs">
                        Debris position along canal
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(canalParticleT * 100)}
                      onChange={(e) => {
                        const t = Number(e.target.value) / 100;
                        setManualControl("canal");
                        setCanalParticleT(t);
                        if (diagnosis.canal) {
                          setBodyPose({ pitch: 0, yaw: 0, roll: 0 });
                          setHeadPose(
                            poseFromDebris(diagnosis.canal, t, diagnosis.side),
                          );
                        }
                      }}
                      className="w-full cursor-pointer accent-amber-500"
                      aria-label="Canal debris position"
                    />
                  </label>
                </div>
              </>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 sm:rounded-2xl sm:p-4 sm:text-sm">
                This pathway does not use canalith repositioning. Review
                clinical next steps, then start a new assessment if needed.
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap gap-1.5 border-t border-teal-100/80 pt-2 sm:gap-2">
            {phase === "pathology" && (
              <button
                type="button"
                onClick={goBackAssessment}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs font-semibold text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:px-4 sm:py-2.5 sm:text-sm"
                aria-label="Back to assessment"
              >
                <ChevronLeft className="h-4 w-4" />
                Back to assessment
              </button>
            )}
            {phase === "pathology" && isBppv && (
              <button
                type="button"
                onClick={goToTreatment}
                className="cursor-pointer rounded-xl bg-green-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 sm:px-4 sm:py-2.5 sm:text-sm"
              >
                View treatment
              </button>
            )}
            {phase === "pathology" && !isBppv && (
              <button
                type="button"
                onClick={goToFollowup}
                className="cursor-pointer rounded-xl bg-green-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 sm:px-4 sm:py-2.5 sm:text-sm"
              >
                See follow-up guidance
              </button>
            )}
            {phase === "treatment" && (
              <>
                <button
                  type="button"
                  onClick={goToPathology}
                  className="cursor-pointer rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs font-semibold text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:px-4 sm:py-2.5 sm:text-sm"
                >
                  Back to pathology
                </button>
                <button
                  type="button"
                  onClick={goToFollowup}
                  className="cursor-pointer rounded-xl bg-green-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 sm:px-4 sm:py-2.5 sm:text-sm"
                >
                  Follow-up
                </button>
              </>
            )}
            <button
              type="button"
              onClick={resetAssessment}
              className="cursor-pointer rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs font-semibold text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:px-4 sm:py-2.5 sm:text-sm"
            >
              Start over
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
