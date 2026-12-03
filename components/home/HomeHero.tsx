import { Activity, Ear, Move3d } from "lucide-react";
import { useAppStore } from "../../lib/store";

export function HomeHero() {
  const startAssessment = useAppStore((s) => s.startAssessment);

  return (
    <section className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 70% 20%, rgba(34,211,238,0.28), transparent 55%), radial-gradient(ellipse 60% 50% at 15% 80%, rgba(45,212,191,0.22), transparent 50%), linear-gradient(165deg, #f0fdfa 0%, #ecfeff 45%, #e0f2fe 100%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%130f766e' fill-opacity='0.06'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
        }}
      />

      <div className="relative mx-auto flex min-h-[calc(100svh-7rem)] w-full max-w-6xl flex-col justify-center px-4 py-10 sm:min-h-[100svh] sm:py-16">
        <p className="font-display text-4xl font-semibold tracking-tight text-teal-950 sm:text-6xl md:text-7xl">
          Treat Vertigo
        </p>
        <h1 className="mt-3 max-w-2xl text-lg font-medium leading-snug text-teal-900/85 sm:mt-5 sm:text-2xl">
          Answer clinical prompts from the BPPV pathway, then watch a 3D head
          and vestibular canal show the pathology and repositioning treatment.
        </h1>
        <p className="mt-3 max-w-xl text-sm text-teal-800/75 sm:mt-4 sm:text-base">
          Move the head to see debris shift in the canal — or slide the otoconia
          yourself and observe how gravity relates to head orientation.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-3">
          <button
            type="button"
            onClick={startAssessment}
            className="min-h-12 cursor-pointer rounded-xl bg-teal-700 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-teal-700/20 transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 active:bg-teal-900"
          >
            Start assessment
          </button>
          <a
            href="/chart"
            className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-teal-200 bg-white/70 px-6 py-3.5 text-base font-semibold text-teal-900 backdrop-blur transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            View chart
          </a>
          <a
            href="#how-it-works"
            className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-teal-200 bg-white/70 px-6 py-3.5 text-base font-semibold text-teal-900 backdrop-blur transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            How it works
          </a>
        </div>

        <div id="how-it-works" className="mt-10 grid gap-5 sm:mt-16 sm:grid-cols-3 sm:gap-6">
          {[
            {
              icon: Activity,
              title: "Chart-guided questions",
              body: "Red flags → timing → Dix-Hallpike first, then Supine Roll if needed → canal & duration — matching the clinical flowchart.",
            },
            {
              icon: Ear,
              title: "3D canal pathology",
              body: "See canalithiasis or cupulolithiasis in the posterior, anterior, or lateral canal of the affected ear.",
            },
            {
              icon: Move3d,
              title: "Treatment + manual play",
              body: "Play Epley, Semont, BBQ, Gufoni, and more — or scrub head pose and debris position yourself.",
            },
          ].map((item) => (
            <div key={item.title} className="space-y-2">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-teal-700/10 text-teal-800">
                <item.icon className="h-5 w-5" aria-hidden />
              </div>
              <h2 className="font-display text-lg font-semibold text-teal-950">
                {item.title}
              </h2>
              <p className="text-sm leading-relaxed text-teal-900/70">
                {item.body}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-12 max-w-2xl text-xs leading-relaxed text-teal-800/55">
          Educational simulation only — not a diagnostic device or substitute
          for clinical judgment. Maneuver animations are stylized for teaching
          canalith motion, not procedural certification.
        </p>
      </div>
    </section>
  );
}
