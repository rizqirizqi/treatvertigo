import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
} from "lucide-react";
import { getFollowupChecks } from "../../lib/followup";
import { treatmentLabels } from "../../lib/maneuvers";
import { useAppStore } from "../../lib/store";

export function FollowupPanel() {
  const diagnosis = useAppStore((s) => s.diagnosis);
  const goToTreatment = useAppStore((s) => s.goToTreatment);
  const goToPathology = useAppStore((s) => s.goToPathology);
  const resetAssessment = useAppStore((s) => s.resetAssessment);

  if (!diagnosis) return null;

  const checks = getFollowupChecks(diagnosis);

  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-12">
      <div className="rounded-3xl border border-teal-100 bg-white/90 p-5 shadow-[0_20px_60px_-30px_rgba(13,148,136,0.45)] sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-700">
          Step 8 · Chart follow-up
        </p>
        <div className="mt-3 mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-green-100 text-green-700 sm:h-12 sm:w-12">
          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden />
        </div>
        <h2 className="font-display text-2xl font-semibold text-teal-950 sm:text-3xl">
          Reassess after CRP
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-teal-900/80">
          Reassess; repeat CRP if needed; follow up at about{" "}
          <strong className="font-semibold">1 week–1 month</strong>.
        </p>

        <div className="mt-5 space-y-2 rounded-2xl bg-teal-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
            Your pathway
          </p>
          <p className="font-medium text-teal-950">{diagnosis.title}</p>
          <p className="text-sm text-teal-900/75">
            {treatmentLabels[diagnosis.treatment]}
          </p>
        </div>

        <div className="mt-6">
          <div className="mb-3 flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-teal-700" aria-hidden />
            <h3 className="text-sm font-semibold text-teal-950">
              What to check
            </h3>
          </div>
          <ol className="space-y-3">
            {checks.map((check, index) => (
              <li
                key={check.title}
                className="flex gap-3 rounded-xl border border-teal-100 bg-teal-50/40 px-3 py-3"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-700 text-[11px] font-semibold text-white">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-teal-950">
                    {check.title}
                  </p>
                  <p className="mt-0.5 text-sm leading-snug text-teal-900/75">
                    {check.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-5 flex gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-950">
          <CalendarDays
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden
          />
          <p>
            Cleared today → home precautions + return if positional spinning
            comes back. Not cleared after repeated CRP → rethink canal, side, or
            non-BPPV causes.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {diagnosis.kind === "bppv" && (
            <>
              <button
                type="button"
                onClick={goToPathology}
                className="cursor-pointer rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-sm font-semibold text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                Replay pathology
              </button>
              <button
                type="button"
                onClick={goToTreatment}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-sm font-semibold text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Replay treatment
              </button>
            </>
          )}
          <button
            type="button"
            onClick={resetAssessment}
            className="cursor-pointer rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            New assessment
          </button>
        </div>
      </div>
    </section>
  );
}
