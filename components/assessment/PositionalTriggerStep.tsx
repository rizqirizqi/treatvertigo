import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Target,
  X,
} from "lucide-react";
import {
  canalForObservedPattern,
  countAnswered,
  defaultPatternForCanal,
  findingKey,
  formatFinding,
  needsNystagmusDifferentiation,
  observedPatternOptions,
  pathologyForObservedPattern,
  shouldAskObservedPattern,
  type ObservedNystagmusPattern,
} from "../../lib/assessment";
import { canalLabels } from "../../lib/canals";
import { neutralBody, neutralHead } from "../../lib/maneuvers";
import { inferCanalFromPose, provocativePoseFor } from "../../lib/nystagmus";
import type { CanalType, Side, TriggerFinding } from "../../lib/types";
import { useAppStore } from "../../lib/store";
import { SimulationCanvas } from "../simulation/SimulationCanvas";

type ChartTestPhase = "dixHallpike" | "supineRoll";

interface Preset {
  id: string;
  label: string;
  shortLabel: string;
  hint: string;
  canal: CanalType;
  side: Side;
}

const DIX_HALLPIKE_PRESETS: Preset[] = [
  {
    id: "dh-right",
    label: "Dix-Hallpike right",
    shortLabel: "DH right",
    hint: "Turn 45° right + mild hang",
    canal: "posterior",
    side: "right",
  },
  {
    id: "dh-left",
    label: "Dix-Hallpike left",
    shortLabel: "DH left",
    hint: "Turn 45° left + mild hang",
    canal: "posterior",
    side: "left",
  },
];

const ANTERIOR_PRESETS: Preset[] = [
  {
    id: "hang-right",
    label: "Deep hang right",
    shortLabel: "Hang R",
    hint: "If DH downbeat — anterior",
    canal: "anterior",
    side: "right",
  },
  {
    id: "hang-left",
    label: "Deep hang left",
    shortLabel: "Hang L",
    hint: "If DH downbeat — anterior",
    canal: "anterior",
    side: "left",
  },
];

const SUPINE_ROLL_PRESETS: Preset[] = [
  {
    id: "roll-right",
    label: "Supine roll right",
    shortLabel: "Roll R",
    hint: "Flat, head turned right",
    canal: "lateral",
    side: "right",
  },
  {
    id: "roll-left",
    label: "Supine roll left",
    shortLabel: "Roll L",
    hint: "Flat, head turned left",
    canal: "lateral",
    side: "left",
  },
];

function confidenceLabel(score: number): string {
  if (score >= 0.72) return "Strong";
  if (score >= 0.55) return "Likely";
  if (score >= 0.42) return "Possible";
  return "Adjust";
}

function findingForPattern(
  findings: TriggerFinding[],
  pattern: ObservedNystagmusPattern,
  preferredSide: Side | null,
): TriggerFinding | null {
  const canal = canalForObservedPattern(pattern);
  if (preferredSide) {
    const sameSide = findings.find(
      (f) => f.canal === canal && f.side === preferredSide,
    );
    if (sameSide) return sameSide;
  }
  return findings.find((f) => f.canal === canal) ?? null;
}

function PresetRow({
  presets,
  findingKeys,
  onPreview,
  onToggle,
}: {
  presets: Preset[];
  findingKeys: Set<string>;
  onPreview: (preset: Preset) => void;
  onToggle: (preset: Preset, isAdded: boolean, key: string) => void;
}) {
  return (
    <div className="-mx-0.5 flex gap-1.5 overflow-x-auto pb-0.5 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-1.5 sm:overflow-visible sm:pb-0">
      {presets.map((preset) => {
        const key = findingKey({
          canal: preset.canal,
          side: preset.side,
        });
        const isAdded = findingKeys.has(key);
        return (
          <div
            key={preset.id}
            className={`flex min-h-10 shrink-0 items-stretch overflow-hidden rounded-lg border sm:min-h-0 sm:w-auto ${
              isAdded
                ? "border-teal-600 bg-teal-50"
                : "border-teal-100 bg-teal-50/50"
            }`}
          >
            <button
              type="button"
              onClick={() => onPreview(preset)}
              className="min-w-0 flex-1 cursor-pointer px-2.5 py-1.5 text-left transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 active:bg-teal-100 sm:px-2"
              aria-label={`Preview ${preset.label}`}
            >
              <span className="block text-xs font-semibold text-teal-950 sm:hidden">
                {preset.shortLabel}
              </span>
              <span className="hidden text-xs font-semibold text-teal-950 sm:block">
                {preset.label}
              </span>
              <span className="mt-0.5 hidden text-[10px] leading-snug text-teal-800/70 sm:block">
                {preset.hint}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onToggle(preset, isAdded, key)}
              className={`inline-flex w-9 shrink-0 cursor-pointer items-center justify-center border-l transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
                isAdded
                  ? "border-teal-600 bg-teal-700 text-white hover:bg-teal-800"
                  : "border-teal-100 bg-white text-teal-800 hover:bg-teal-100"
              }`}
              aria-label={
                isAdded
                  ? `Remove ${preset.label}`
                  : `Add ${preset.label} as a triggering position`
              }
              aria-pressed={isAdded}
            >
              {isAdded ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function PositionalTriggerStep() {
  const headPose = useAppStore((s) => s.headPose);
  const bodyPose = useAppStore((s) => s.bodyPose);
  const setHeadPose = useAppStore((s) => s.setHeadPose);
  const setBodyPose = useAppStore((s) => s.setBodyPose);
  const setPatientPose = useAppStore((s) => s.setPatientPose);
  const setManualControl = useAppStore((s) => s.setManualControl);
  const confirmTriggerPosition = useAppStore((s) => s.confirmTriggerPosition);
  const setNystagmusPreview = useAppStore((s) => s.setNystagmusPreview);
  const goBackAssessment = useAppStore((s) => s.goBackAssessment);
  const answers = useAppStore((s) => s.answers);
  const answerHistory = useAppStore((s) => s.answerHistory);
  const canGoBack = answerHistory.length > 0;
  const [showFineTune, setShowFineTune] = useState(false);
  const [findings, setFindings] = useState<TriggerFinding[]>([]);
  const [primaryKey, setPrimaryKey] = useState<string | null>(null);
  const [observedPattern, setObservedPattern] =
    useState<ObservedNystagmusPattern | null>(null);
  const [chartPhase, setChartPhase] = useState<ChartTestPhase>("dixHallpike");
  const [didInitPose, setDidInitPose] = useState(false);

  const inference = useMemo(
    () => inferCanalFromPose(bodyPose, headPose),
    [bodyPose, headPose],
  );

  const patternOptions = useMemo(
    () => observedPatternOptions(findings),
    [findings],
  );
  const askPattern = shouldAskObservedPattern(findings);
  const ambiguous = needsNystagmusDifferentiation(findings);
  const answeredCount = countAnswered(answers);
  const activePrimaryKey =
    primaryKey ?? (findings[0] ? findingKey(findings[0]) : null);
  const findingKeys = useMemo(
    () => new Set(findings.map((f) => findingKey(f))),
    [findings],
  );
  const primaryFinding =
    findings.find((f) => findingKey(f) === activePrimaryKey) ?? findings[0];
  const hasVerticalFinding = findings.some(
    (f) => f.canal === "posterior" || f.canal === "anterior",
  );
  const hasLateralFinding = findings.some((f) => f.canal === "lateral");

  const previewSource = useMemo(() => {
    if (observedPattern) {
      const matched = findingForPattern(
        findings,
        observedPattern,
        primaryFinding?.side ?? inference?.side ?? null,
      );
      if (matched) {
        return {
          canal: matched.canal,
          side: matched.side,
          pathology: pathologyForObservedPattern(observedPattern),
        };
      }
      return {
        canal: canalForObservedPattern(observedPattern),
        side: primaryFinding?.side ?? inference?.side ?? "right",
        pathology: pathologyForObservedPattern(observedPattern),
      };
    }
    if (inference) {
      return {
        canal: inference.canal,
        side: inference.side,
        pathology: pathologyForObservedPattern(
          defaultPatternForCanal(inference.canal),
        ),
      };
    }
    if (primaryFinding) {
      return {
        canal: primaryFinding.canal,
        side: primaryFinding.side,
        pathology: pathologyForObservedPattern(
          defaultPatternForCanal(primaryFinding.canal),
        ),
      };
    }
    return null;
  }, [observedPattern, findings, primaryFinding, inference]);

  const previewSide: Side = previewSource?.side ?? "right";
  const previewCanal: CanalType | null = previewSource?.canal ?? null;

  useEffect(() => {
    setNystagmusPreview(previewSource);
  }, [previewSource, setNystagmusPreview]);

  useEffect(() => {
    return () => setNystagmusPreview(null);
  }, [setNystagmusPreview]);

  useEffect(() => {
    if (!askPattern) {
      setObservedPattern(null);
      return;
    }
    const allowed = new Set(patternOptions.map((o) => o.value));
    setObservedPattern((current) =>
      current && allowed.has(current) ? current : null,
    );
  }, [askPattern, patternOptions]);

  useEffect(() => {
    if (didInitPose) return;
    const first = DIX_HALLPIKE_PRESETS[0];
    if (!first) return;
    const pose = provocativePoseFor(first.canal, first.side);
    setManualControl(null);
    setPatientPose({ head: pose.head, body: pose.body });
    setNystagmusPreview({
      canal: first.canal,
      side: first.side,
      pathology: pathologyForObservedPattern(
        defaultPatternForCanal(first.canal),
      ),
    });
    setDidInitPose(true);
  }, [didInitPose, setManualControl, setPatientPose, setNystagmusPreview]);

  function handlePresetPreview(preset: Preset) {
    const pose = provocativePoseFor(preset.canal, preset.side);
    setManualControl(null);
    setPatientPose({ head: pose.head, body: pose.body });
    if (!observedPattern) {
      setNystagmusPreview({
        canal: preset.canal,
        side: preset.side,
        pathology: pathologyForObservedPattern(
          defaultPatternForCanal(preset.canal),
        ),
      });
    }
  }

  function handleResetPose() {
    setManualControl(null);
    setPatientPose({ head: neutralHead, body: neutralBody });
  }

  function handleAddPreset(preset: Preset) {
    handlePresetPreview(preset);
    const next: TriggerFinding = { canal: preset.canal, side: preset.side };
    const key = findingKey(next);
    if (findingKeys.has(key)) return;
    setFindings((current) => [...current, next]);
    setPrimaryKey((current) => current ?? key);
  }

  function handleRemoveFinding(key: string) {
    setFindings((current) => {
      const next = current.filter((f) => findingKey(f) !== key);
      setPrimaryKey((primary) => {
        if (primary !== key) return primary;
        return next[0] ? findingKey(next[0]) : null;
      });
      return next;
    });
  }

  function handleTogglePreset(preset: Preset, isAdded: boolean, key: string) {
    if (isAdded) handleRemoveFinding(key);
    else handleAddPreset(preset);
  }

  function handleSelectPattern(pattern: ObservedNystagmusPattern) {
    setObservedPattern(pattern);
    const matched = findingForPattern(
      findings,
      pattern,
      primaryFinding?.side ?? null,
    );
    if (matched) {
      setPrimaryKey(findingKey(matched));
      const pose = provocativePoseFor(matched.canal, matched.side);
      setManualControl(null);
      setPatientPose({ head: pose.head, body: pose.body });
    }
  }

  function handleGoToSupineRoll() {
    setChartPhase("supineRoll");
    const first = SUPINE_ROLL_PRESETS[0];
    if (!first) return;
    handlePresetPreview(first);
  }

  function handleBackToDixHallpike() {
    setChartPhase("dixHallpike");
    const first = DIX_HALLPIKE_PRESETS[0];
    if (!first) return;
    handlePresetPreview(first);
  }

  function handleContinue() {
    if (findings.length === 0) return;
    if (askPattern && !observedPattern) return;

    const pattern = observedPattern;
    let primary =
      findings.find((f) => findingKey(f) === activePrimaryKey) ?? findings[0];

    if (pattern) {
      const matched = findingForPattern(findings, pattern, primary.side);
      if (matched) primary = matched;
    }

    confirmTriggerPosition(primary.canal, primary.side, findings, pattern);
  }

  const canContinue =
    findings.length > 0 && (!askPattern || observedPattern !== null);

  return (
    <section className="mx-auto flex h-[calc(100dvh-7rem)] max-h-[calc(100dvh-7rem)] w-full max-w-6xl flex-col overflow-hidden px-3 py-2 sm:h-[calc(100dvh-8.5rem)] sm:max-h-[calc(100dvh-8.5rem)] sm:px-4 sm:py-3">
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2 sm:mb-2 sm:gap-3">
        <button
          type="button"
          onClick={goBackAssessment}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 px-1 text-sm font-medium text-teal-800 transition hover:text-teal-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          aria-label={canGoBack ? "Back to previous step" : "Back to home"}
        >
          <ArrowLeft className="h-4 w-4" />
          {canGoBack ? "Back" : "Home"}
        </button>
        <div className="flex items-center gap-1.5">
          <Target className="h-3.5 w-3.5 text-teal-700" aria-hidden />
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-cyan-700 sm:text-xs sm:tracking-[0.16em]">
            Step {answeredCount + 1}
            <span className="hidden sm:inline"> · Trigger position</span>
          </p>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] gap-2 lg:grid-cols-[1.35fr_1fr] lg:grid-rows-none lg:gap-3">
        <div className="relative flex min-h-[38svh] flex-col sm:min-h-0 lg:min-h-0">
          <div className="min-h-0 flex-1 [&_>div]:h-full [&_>div]:min-h-0">
            <SimulationCanvas
              side={previewSide}
              activeCanal={previewCanal}
              pathology={null}
              fillHeight
              compact
            />
          </div>
        </div>

        <div className="flex min-h-0 flex-col gap-1.5 overflow-y-auto overflow-x-hidden sm:gap-2">
          <div className="shrink-0 rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50/80 px-2.5 py-2 sm:px-3 sm:py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold sm:text-[11px] ${
                  chartPhase === "dixHallpike"
                    ? "bg-teal-700 text-white"
                    : "bg-white text-teal-800"
                }`}
              >
                1 · Dix-Hallpike
              </span>
              <ArrowRight className="h-3 w-3 text-teal-600" aria-hidden />
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold sm:text-[11px] ${
                  chartPhase === "supineRoll"
                    ? "bg-teal-700 text-white"
                    : "bg-white text-teal-800"
                }`}
              >
                2 · Supine Roll
              </span>
              <a
                href="/chart"
                className="ml-auto text-[10px] font-semibold text-cyan-800 underline-offset-2 hover:underline sm:text-[11px]"
              >
                View chart
              </a>
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-teal-900/80 sm:text-xs">
              {chartPhase === "dixHallpike"
                ? "Chart order: perform Dix-Hallpike first. Mark + if vertical ± torsional nystagmus appears."
                : "Dix-Hallpike was negative or horizontal — now perform the Supine Roll for the lateral canal."}
            </p>
          </div>

          <div
            className={`shrink-0 rounded-xl border px-2.5 py-2 sm:px-3 sm:py-2.5 ${
              inference
                ? "border-rose-200 bg-rose-50/90"
                : "border-teal-100 bg-white/90"
            }`}
            role="status"
            aria-live="polite"
          >
            <p className="text-[10px] font-semibold uppercase tracking-wide text-teal-700 sm:text-[11px]">
              {inference ? "Current pose · nystagmus live" : "Waiting for pose"}
            </p>
            {inference ? (
              <>
                <p className="mt-0.5 truncate font-display text-base font-semibold leading-tight text-teal-950 sm:text-lg">
                  {inference.label}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  <span className="rounded-full bg-teal-100 px-1.5 py-0.5 text-[10px] font-medium text-teal-900 sm:px-2 sm:text-[11px]">
                    {canalLabels[inference.canal]}
                  </span>
                  <span className="rounded-full bg-cyan-100 px-1.5 py-0.5 text-[10px] font-medium text-cyan-900 sm:px-2 sm:text-[11px]">
                    {inference.side === "right" ? "Right" : "Left"}
                  </span>
                  <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-medium text-teal-800 sm:px-2 sm:text-[11px]">
                    {confidenceLabel(inference.score)}{" "}
                    {Math.round(inference.score * 100)}%
                  </span>
                </div>
              </>
            ) : (
              <p className="mt-0.5 text-[11px] leading-snug text-teal-900/75 sm:text-xs">
                Preview a preset, then press + if that pose triggers nystagmus.
              </p>
            )}
          </div>

          {findings.length > 0 && (
            <div className="shrink-0 rounded-xl border border-teal-100 bg-white/90 p-2 sm:p-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-teal-700 sm:text-[11px]">
                Triggering positions ({findings.length})
              </p>
              {findings.length > 1 && (
                <p className="mt-1 text-[11px] leading-snug text-teal-800/75">
                  Tap one to mark it primary (treat this canal first).
                </p>
              )}
              <ul className="mt-1.5 flex flex-col gap-1">
                {findings.map((finding) => {
                  const key = findingKey(finding);
                  const isPrimary = key === activePrimaryKey;
                  return (
                    <li key={key} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPrimaryKey(key)}
                        className={`min-h-9 flex-1 cursor-pointer rounded-lg border px-2 py-1.5 text-left text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
                          isPrimary
                            ? "border-teal-600 bg-teal-700 text-white"
                            : "border-teal-100 bg-teal-50/60 text-teal-950 hover:border-teal-300"
                        }`}
                        aria-pressed={isPrimary}
                        aria-label={`${formatFinding(finding)}${isPrimary ? " (primary)" : ""}`}
                      >
                        {formatFinding(finding)}
                        {isPrimary ? " · primary" : ""}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveFinding(key)}
                        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-teal-200 text-teal-800 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
                        aria-label={`Remove ${formatFinding(finding)}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>

              {askPattern && patternOptions.length > 0 && (
                <div className="mt-2 rounded-lg border border-rose-100 bg-rose-50/70 p-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-rose-800 sm:text-[11px]">
                    Observed nystagmus direction
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-rose-950/80">
                    {ambiguous
                      ? "Both Dix-Hallpike and supine roll can look positive — pick the beat you saw to choose the canal."
                      : "Horizontal beat type sets canalithiasis vs cupulolithiasis for the lateral canal."}
                  </p>
                  <div className="mt-1.5 grid gap-1 sm:grid-cols-2">
                    {patternOptions.map((option) => {
                      const selected = observedPattern === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => handleSelectPattern(option.value)}
                          className={`min-h-10 cursor-pointer rounded-lg border px-2 py-1.5 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 ${
                            selected
                              ? "border-rose-600 bg-rose-700 text-white"
                              : "border-rose-100 bg-white text-rose-950 hover:border-rose-300"
                          }`}
                          aria-pressed={selected}
                        >
                          <span className="block text-xs font-semibold">
                            {option.label}
                          </span>
                          <span
                            className={`mt-0.5 block text-[10px] leading-snug ${
                              selected ? "text-rose-100" : "text-rose-900/65"
                            }`}
                          >
                            {option.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleContinue}
                disabled={!canContinue}
                className="mt-2 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 active:bg-green-800 disabled:cursor-not-allowed disabled:bg-teal-200 disabled:text-teal-700 sm:min-h-0"
              >
                <Check className="h-4 w-4" />
                {askPattern && !observedPattern
                  ? "Select nystagmus direction"
                  : "Continue with primary"}
              </button>
            </div>
          )}

          <div className="shrink-0 rounded-xl border border-teal-100 bg-white/90 p-2 sm:p-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-teal-950">
                {chartPhase === "dixHallpike"
                  ? "1 · Dix-Hallpike"
                  : "2 · Supine Roll"}
              </h3>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowFineTune((v) => !v)}
                  className={`inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 lg:hidden ${
                    showFineTune
                      ? "bg-teal-700 text-white"
                      : "border border-teal-200 bg-white text-teal-900"
                  }`}
                  aria-pressed={showFineTune}
                  aria-label="Toggle fine-tune sliders"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  Tune
                </button>
                <button
                  type="button"
                  onClick={handleResetPose}
                  className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-teal-200 bg-white px-2 py-1 text-[11px] font-medium text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
                  aria-label="Reset body and head to neutral"
                >
                  <RotateCcw className="h-3 w-3" />
                  Neutral
                </button>
              </div>
            </div>

            {chartPhase === "dixHallpike" ? (
              <>
                <PresetRow
                  presets={DIX_HALLPIKE_PRESETS}
                  findingKeys={findingKeys}
                  onPreview={handlePresetPreview}
                  onToggle={handleTogglePreset}
                />
                <p className="mb-1 mt-2 text-[10px] font-semibold uppercase tracking-wide text-teal-700">
                  Optional · if DH shows vertical DOWN
                </p>
                <PresetRow
                  presets={ANTERIOR_PRESETS}
                  findingKeys={findingKeys}
                  onPreview={handlePresetPreview}
                  onToggle={handleTogglePreset}
                />
                <button
                  type="button"
                  onClick={handleGoToSupineRoll}
                  className="mt-2 inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-xs font-semibold text-cyan-950 transition hover:bg-cyan-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600"
                >
                  DH negative or horizontal
                  <ArrowRight className="h-3.5 w-3.5" />
                  Supine Roll
                </button>
                {hasVerticalFinding && !hasLateralFinding ? (
                  <p className="mt-1.5 text-[11px] leading-snug text-teal-800/70">
                    Vertical canal positive — you can continue, or still check
                    Supine Roll if multi-canal is suspected.
                  </p>
                ) : null}
              </>
            ) : (
              <>
                <PresetRow
                  presets={SUPINE_ROLL_PRESETS}
                  findingKeys={findingKeys}
                  onPreview={handlePresetPreview}
                  onToggle={handleTogglePreset}
                />
                <button
                  type="button"
                  onClick={handleBackToDixHallpike}
                  className="mt-2 inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-teal-200 bg-white px-3 py-2 text-xs font-semibold text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Dix-Hallpike
                </button>
              </>
            )}
          </div>

          <div
            className={`rounded-xl border border-teal-100 bg-white/90 p-2 sm:p-2.5 lg:block ${
              showFineTune ? "block" : "hidden"
            }`}
          >
            <h3 className="mb-1 text-xs font-semibold text-teal-950 sm:mb-1.5">
              Fine-tune
            </h3>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2">
              <label className="block space-y-0.5">
                <span className="text-[10px] font-medium text-teal-800">
                  Body pitch
                </span>
                <input
                  type="range"
                  min={-120}
                  max={20}
                  value={bodyPose.pitch}
                  onChange={(e) => {
                    setManualControl(null);
                    setBodyPose({ pitch: Number(e.target.value) });
                  }}
                  className="h-8 w-full cursor-pointer accent-teal-700 sm:h-auto"
                  aria-label="Body pitch"
                />
              </label>
              <label className="block space-y-0.5">
                <span className="text-[10px] font-medium text-teal-800">
                  Body roll
                </span>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={bodyPose.roll}
                  onChange={(e) => {
                    setManualControl(null);
                    setBodyPose({ roll: Number(e.target.value) });
                  }}
                  className="h-8 w-full cursor-pointer accent-teal-700 sm:h-auto"
                  aria-label="Body roll"
                />
              </label>
              <label className="block space-y-0.5">
                <span className="text-[10px] font-medium text-teal-800">
                  Head pitch
                </span>
                <input
                  type="range"
                  min={-80}
                  max={40}
                  value={headPose.pitch}
                  onChange={(e) => {
                    setManualControl(null);
                    setHeadPose({ pitch: Number(e.target.value) });
                  }}
                  className="h-8 w-full cursor-pointer accent-teal-700 sm:h-auto"
                  aria-label="Head pitch"
                />
              </label>
              <label className="block space-y-0.5">
                <span className="text-[10px] font-medium text-teal-800">
                  Head yaw
                </span>
                <input
                  type="range"
                  min={-90}
                  max={90}
                  value={headPose.yaw}
                  onChange={(e) => {
                    setManualControl(null);
                    setHeadPose({ yaw: Number(e.target.value) });
                  }}
                  className="h-8 w-full cursor-pointer accent-teal-700 sm:h-auto"
                  aria-label="Head yaw"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
