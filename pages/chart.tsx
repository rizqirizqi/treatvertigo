import { BppvFlowchart } from "../components/chart/BppvFlowchart";

export default function ChartPage() {
  return (
    <div className="flex flex-1 flex-col bg-[#f0fdfa] text-[#134e4a] antialiased">
      <main className="relative flex-1">
        <section className="relative overflow-hidden border-b border-teal-100/80">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 70% 90% at 15% 10%, rgba(34,211,238,0.28), transparent 55%), radial-gradient(ellipse 55% 70% at 90% 0%, rgba(45,212,191,0.2), transparent 50%), linear-gradient(165deg, #f0fdfa 0%, #ecfeff 50%, #e0f2fe 100%)",
            }}
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.3]"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%130f766e' fill-opacity='0.06'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
            }}
          />

          <div className="relative mx-auto w-full max-w-6xl px-4 pb-10 pt-8 sm:px-6 sm:pb-14 sm:pt-12">
            <h1 className="font-display text-4xl font-semibold tracking-tight text-teal-950 sm:text-5xl md:text-6xl">
              BPPV assessment chart
            </h1>
            <p className="mt-3 max-w-2xl text-lg font-medium leading-snug text-teal-900/85 sm:mt-4 sm:text-2xl">
              Dix-Hallpike first, then Supine Roll if needed.
            </p>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-teal-800/75">
              Follow the same clinical pathway used in the interactive
              assessment: screen red flags, classify timing, test canals in
              chart order, then treat and reassess.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-3">
              <a
                href="#stage-dix"
                className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-xl bg-teal-700 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-teal-700/20 transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                Jump to Dix-Hallpike
              </a>
            </div>
          </div>
        </section>

        <div className="relative mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
          <BppvFlowchart />

          <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <p className="max-w-2xl text-sm leading-relaxed text-teal-800/60">
              Educational pathway only — not a diagnostic device or substitute for
              clinical judgment. Use local protocols for red-flag and stroke
              workup decisions.
            </p>
            <a
              href="/"
              className="inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-teal-700 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-teal-700/20 transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              Start assessment
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
