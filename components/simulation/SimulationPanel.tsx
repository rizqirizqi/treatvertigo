import { Hand, Pause, Play, RotateCcw, Waves } from "lucide-react";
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
    return { pitch: -90, yaw: 0, roll: rollSign * (t * 180 - 90) };
  }
  if (canal === "anterior") {
    return { pitch: -40 - t * 110, yaw: 0, roll: 0 };
  }
  return { pitch: -20 - t * 100, yaw: yawSign * 45, roll: rollSign * t * 25 };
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
  const goToTreatment = useAppStore((s) => s.goToTreatment);
  const goToPathology = useAppStore((s) => s.goToPathology);
  const goToFollowup = useAppStore((s) => s.goToFollowup);
  const resetAssessment = useAppStore((s) => s.resetAssessment);
  const nystagmusLive = useAppStore((s) => s.nystagmusLive);
  const forceNystagmus = useAppStore((s) => s.forceNystagmus);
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
    <section className="mx-auto grid w-full max-w-6xl gap-4 px-3 py-4 sm:gap-6 sm:px-4 sm:py-6 lg:grid-cols-[1.35fr_1fr]">
      <div className="flex min-h-[280px] flex-col gap-2 sm:min-h-[420px] sm:gap-3">
        <SimulationCanvas
          side={diagnosis.side}
          activeCanal={diagnosis.canal}
          pathology={diagnosis.pathology}
          compact
        />
        <p className="text-xs text-teal-900/70 sm:text-sm">
          Drag a canal to move the head. During treatment, amber debris migrates
          ampulla → utricle with each CRP step.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-700">
            {phase === "treatment"
              ? "Treatment simulation"
              : "What's happening"}
          </p>
          <h2 className="font-display text-2xl font-semibold text-teal-950">
            {title}
          </h2>
          <p className="text-sm leading-relaxed text-teal-900/80">
            {diagnosis.summary}
          </p>
          {isBppv && diagnosis.canal && diagnosis.pathology && (
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-medium text-teal-900">
                {canalLabels[diagnosis.canal]}
              </span>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900">
                {diagnosis.pathology === "canalithiasis"
                  ? "Canalithiasis (free debris)"
                  : "Cupulolithiasis (adhered)"}
              </span>
              <span className="rounded-full bg-cyan-100 px-3 py-1 text-xs font-medium text-cyan-900">
                {diagnosis.side === "right" ? "Right" : "Left"} ear
              </span>
              {diagnosis.additionalFindings &&
                diagnosis.additionalFindings.length > 0 && (
                  <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-medium text-rose-900">
                    Also +{" "}
                    {diagnosis.additionalFindings.map(formatFinding).join(", ")}
                  </span>
                )}
            </div>
          )}
        </header>

        {isBppv ? (
          <>
            <div className="space-y-3 rounded-2xl border border-teal-100 bg-white/80 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-teal-950">
                  Playback
                </h3>
                <div className="flex gap-2">
                  {phase === "pathology" ? (
                    <button
                      type="button"
                      onClick={() => setPlayingPathology(!isPlayingPathology)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-sm font-medium text-white transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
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
                      onClick={() => setPlayingTreatment(!isPlayingTreatment)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-sm font-medium text-white transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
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
                  <button
                    type="button"
                    onClick={() => {
                      setPatientPose({
                        head: { pitch: 0, yaw: 0, roll: 0 },
                        body: { pitch: 0, yaw: 0, roll: 0 },
                      });
                      setCanalParticleT(
                        diagnosis.pathology === "cupulolithiasis" ? 0.08 : 0.15,
                      );
                      setManualControl(null);
                      setPlayingPathology(false);
                      setPlayingTreatment(false);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-3 py-2 text-sm font-medium text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
                    aria-label="Reset head and canal position"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reset
                  </button>
                </div>
              </div>

              {phase === "treatment" && currentStep && (
                <div className="space-y-2 rounded-xl bg-teal-50 px-3 py-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                    Step {maneuverStepIndex + 1} / {maneuverSteps.length}:{" "}
                    {currentStep.label}
                  </p>
                  <p className="text-sm text-teal-900">
                    {currentStep.narration}
                  </p>
                  <div className="rounded-lg border border-amber-200/80 bg-amber-50/90 px-2.5 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                        Debris migration
                      </p>
                      <p className="text-xs font-medium text-amber-900">
                        {debrisStageLabel(canalParticleT)}
                      </p>
                    </div>
                    <div
                      className="mt-1.5 h-2 overflow-hidden rounded-full bg-amber-200/70"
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
                    <p className="mt-1 text-[11px] text-amber-900/75">
                      Ampulla → canal → utricle · watch amber particles move
                      with each step
                    </p>
                  </div>
                </div>
              )}

              {phase === "pathology" && (
                <p className="text-sm text-teal-900/80">
                  Amber particles are free otoconia — they settle downhill with
                  gravity whenever the head moves. Cupulolithiasis stays adhered
                  until treatment.
                </p>
              )}

              {isBppv &&
                diagnosis.canal &&
                (phase === "pathology" || phase === "treatment") && (
                  <div
                    className={`rounded-xl px-3 py-2 text-sm ${
                      nystagmusLive.active
                        ? "bg-rose-50 text-rose-950"
                        : "bg-slate-50 text-slate-700"
                    }`}
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide">
                      {nystagmusLive.active
                        ? "Nystagmus active"
                        : "Nystagmus quiet"}
                    </p>
                    <p className="mt-1">{nystagmusLive.label}</p>
                    <p className="mt-1 text-xs opacity-80">
                      {nystagmusLive.description}
                    </p>
                    {phase === "treatment" && (
                      <p className="mt-1 text-xs opacity-80">
                        During CRP steps that load the canal, nystagmus
                        reappears with each provocative position.
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-2">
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
                        className="cursor-pointer rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
                      >
                        Move to neutral pose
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
                          setPatientPose({ head: next.head, body: next.body });
                          bumpNystagmusBout();
                        }}
                        className="cursor-pointer rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-900 transition hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
                      >
                        Move to provocative pose
                      </button>
                      <button
                        type="button"
                        onClick={() => setForceNystagmus(!forceNystagmus)}
                        className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 ${
                          forceNystagmus
                            ? "bg-rose-600 text-white hover:bg-rose-700"
                            : "border border-rose-200 bg-white text-rose-900 hover:bg-rose-50"
                        }`}
                        aria-pressed={forceNystagmus}
                      >
                        {forceNystagmus ? "Stop nystagmus" : "Force nystagmus"}
                      </button>
                    </div>
                  </div>
                )}
            </div>

            <div className="space-y-4 rounded-2xl border border-teal-100 bg-white/80 p-4">
              <div className="flex items-center gap-2">
                <Hand className="h-4 w-4 text-teal-700" />
                <h3 className="text-sm font-semibold text-teal-950">
                  Manual exploration
                </h3>
              </div>

              <p className="text-xs text-teal-800/75">
                Tip: select a canal in the 3D view and drag to rotate the head.
                Sliders below do the same.
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setManualControl(manualControl === "canal" ? null : "canal")
                  }
                  className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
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

              <label className="block space-y-1">
                <span className="text-xs font-medium text-teal-800">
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
              <label className="block space-y-1">
                <span className="text-xs font-medium text-teal-800">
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
              <label className="block space-y-1">
                <span className="text-xs font-medium text-teal-800">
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
              <label className="block space-y-1">
                <div className="flex items-center gap-1.5">
                  <Waves className="h-3.5 w-3.5 text-amber-600" />
                  <span className="text-xs font-medium text-teal-800">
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
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            This pathway does not use canalith repositioning. Review clinical
            next steps, then start a new assessment if needed.
          </div>
        )}

        <div className="mt-auto flex flex-wrap gap-2 pt-2">
          {phase === "pathology" && isBppv && (
            <button
              type="button"
              onClick={goToTreatment}
              className="cursor-pointer rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600"
            >
              View treatment animation
            </button>
          )}
          {phase === "pathology" && !isBppv && (
            <button
              type="button"
              onClick={goToFollowup}
              className="cursor-pointer rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600"
            >
              See follow-up guidance
            </button>
          )}
          {phase === "treatment" && (
            <>
              <button
                type="button"
                onClick={goToPathology}
                className="cursor-pointer rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-sm font-semibold text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                Back to pathology
              </button>
              <button
                type="button"
                onClick={goToFollowup}
                className="cursor-pointer rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600"
              >
                Follow-up
              </button>
            </>
          )}
          <button
            type="button"
            onClick={resetAssessment}
            className="cursor-pointer rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-sm font-semibold text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            Start over
          </button>
        </div>
      </div>
    </section>
  );
}
