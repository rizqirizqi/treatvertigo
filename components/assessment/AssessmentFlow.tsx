import { useMemo } from "react";
import { ArrowLeft, Stethoscope } from "lucide-react";
import { countAnswered, getNextQuestion } from "../../lib/assessment";
import { useAppStore } from "../../lib/store";
import { PositionalTriggerStep } from "./PositionalTriggerStep";

/** Fits under sticky header + compact footer on phone and desktop. */
const STEP_SHELL =
  "mx-auto flex h-[calc(100dvh-7rem)] max-h-[calc(100dvh-7rem)] w-full flex-col overflow-hidden px-3 py-2 sm:h-[calc(100dvh-8.5rem)] sm:max-h-[calc(100dvh-8.5rem)] sm:px-4 sm:py-3";

export function AssessmentFlow() {
  const answers = useAppStore((s) => s.answers);
  const answerHistory = useAppStore((s) => s.answerHistory);
  const answerQuestion = useAppStore((s) => s.answerQuestion);
  const goBackAssessment = useAppStore((s) => s.goBackAssessment);
  const question = useMemo(() => getNextQuestion(answers), [answers]);

  const answeredCount = countAnswered(answers);
  const canGoBack = answerHistory.length > 0;

  if (!question) return null;

  if (question.interactive === "pose") {
    return <PositionalTriggerStep />;
  }

  return (
    <section className={`${STEP_SHELL} max-w-3xl`}>
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-3 sm:mb-2">
        <button
          type="button"
          onClick={goBackAssessment}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 px-1 text-sm font-medium text-teal-800 transition hover:text-teal-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          aria-label={canGoBack ? "Back to previous step" : "Back to home"}
        >
          <ArrowLeft className="h-4 w-4" />
          {canGoBack ? "Back" : "Home"}
        </button>
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-cyan-700 sm:text-xs sm:tracking-[0.16em]">
          Step {answeredCount + 1}
        </p>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-teal-100 bg-white/90 shadow-[0_20px_60px_-30px_rgba(13,148,136,0.45)]">
        <div className="shrink-0 border-b border-teal-50 bg-gradient-to-r from-teal-50 to-cyan-50 px-3 py-2.5 sm:px-5 sm:py-3">
          <div className="mb-1 inline-flex h-7 w-7 items-center justify-center rounded-full bg-teal-700 text-white sm:mb-1.5 sm:h-8 sm:w-8">
            <Stethoscope className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />
          </div>
          <h2 className="font-display text-lg font-semibold leading-tight text-teal-950 sm:text-2xl">
            {question.title}
          </h2>
          <p className="mt-1 text-xs leading-snug text-teal-900/75 sm:text-sm">
            {question.description}
          </p>
        </div>

        {question.guide && question.guide.length > 0 && (
          <div className="min-h-0 flex-1 overflow-hidden border-b border-teal-50 bg-white/70 px-3 py-2 md:px-5 md:py-3">
            {/* Mobile: swipe cards. Desktop: plain 3-column guide. */}
            <div className="-mx-3 flex snap-x snap-mandatory gap-2 overflow-x-auto px-3 pb-1 md:mx-0 md:grid md:h-full md:grid-cols-3 md:gap-5 md:overflow-hidden md:px-0 md:pb-0">
              {question.guide.map((section) => (
                <div
                  key={section.title}
                  className="w-[78%] shrink-0 snap-center space-y-1.5 rounded-xl border border-teal-100/80 bg-white p-2.5 shadow-sm md:w-auto md:rounded-none md:border-0 md:bg-transparent md:p-0 md:shadow-none"
                >
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-teal-800 md:text-xs">
                    {section.title}
                  </h3>
                  <p className="text-[11px] leading-snug text-teal-900/70 md:text-sm md:leading-relaxed">
                    {section.body}
                  </p>
                  {section.steps && section.steps.length > 0 && (
                    <ul className="space-y-1 md:space-y-1.5">
                      {section.steps.map((step, index) => (
                        <li
                          key={`${section.title}-${index}`}
                          className="flex gap-1.5 text-[11px] leading-snug text-teal-900/85 md:gap-2 md:text-sm md:leading-snug"
                        >
                          <span className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-teal-100 text-[9px] font-semibold text-teal-800 md:h-5 md:w-5 md:text-[11px]">
                            {index + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div
          className="flex shrink-0 flex-col gap-1.5 p-2.5 sm:gap-2 sm:p-4"
          role="group"
          aria-label={question.title}
        >
          {question.options.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => answerQuestion(question.id, option.value)}
              className="group min-h-12 cursor-pointer rounded-xl border border-teal-100 bg-teal-50/40 px-3 py-2.5 text-left transition hover:border-teal-300 hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 active:bg-teal-100 sm:min-h-0 sm:px-3.5 sm:py-3"
            >
              <span className="block text-sm font-semibold text-teal-950 group-hover:text-teal-800">
                {option.label}
              </span>
              {option.hint && (
                <span className="mt-0.5 block text-xs text-teal-800/70">
                  {option.hint}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-1.5 h-1 shrink-0 overflow-hidden rounded-full bg-teal-100 sm:mt-2">
        <div
          className="h-full rounded-full bg-teal-600 transition-all duration-300"
          style={{ width: `${Math.min(100, (answeredCount / 5) * 100)}%` }}
          role="progressbar"
          aria-valuenow={answeredCount}
          aria-valuemin={0}
          aria-valuemax={5}
          aria-label="Assessment progress"
        />
      </div>
    </section>
  );
}
