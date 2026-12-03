import { AUTHOR_NAME, AUTHOR_URL } from "../lib/site";

export default function AboutPage() {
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
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-700">
              Why this exists
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-teal-950 sm:text-5xl md:text-6xl">
              About
            </h1>
            <p className="mt-3 max-w-2xl text-lg font-medium leading-snug text-teal-900/85 sm:mt-4 sm:text-2xl">
              Built after a week of spinning rooms, and too many unanswered
              questions.
            </p>
            <p className="mt-4 text-sm text-teal-800/70 sm:text-base">
              By{" "}
              <a
                href={AUTHOR_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-teal-900 transition hover:text-teal-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                {AUTHOR_NAME}
              </a>
            </p>
          </div>
        </section>

        <div className="relative mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
          <article className="space-y-6 text-base leading-relaxed text-teal-900/85 sm:text-lg sm:leading-relaxed">
            <p>
              I experienced BPPV myself. On the first day, the spinning came
              with heavy nausea and vomiting. I could barely move without the
              room tipping. For about a week after that, every turn of the head
              or glance upward risked setting it off again. It was disorienting,
              exhausting, and hard to explain to anyone who had never felt it. I
              felt a little depressed too, like this might not go away anytime
              soon.
            </p>
            <p>
              The first doctor mainly gave me medicines: betahistine, vitamin B
              complex (B1, B6, B12), and dimenhydrinate. The second prescribed
              betahistine, flunarizine, and esomeprazole, and recommended
              Brandt-Daroff exercises. Neither visit included a Dix-Hallpike or
              Supine Roll test, and no one recommended an Epley. When I asked
              which canal my vertigo was coming from, I still didn&apos;t get a
              clear answer. That one detail matters: different canals need
              different tests and different maneuvers.
            </p>
            <p>
              During that vertigo week, I searched and watched many articles,
              journals, and videos from experts. The knowledge was real, but it
              was really scattered. One page talked about the Epley. Another
              about the Dix-Hallpike. Another about which canal might be
              involved. It felt like no one had built a clear guideline or
              flowchart I could follow while my head was still spinning.
            </p>
            <p>
              So I dug into the evidence myself (see{" "}
              <a
                href="/references"
                className="font-medium text-teal-800 underline-offset-2 transition hover:text-teal-950 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                References
              </a>
              ). For posterior canal BPPV, canalith repositioning like the Epley
              often clears a Dix-Hallpike in roughly 80% of people within a
              week, versus about 25% with a week of Brandt-Daroff exercises, and
              success can climb to about 90-98% with repeat maneuvers. For
              horizontal canal BPPV, barbecue roll and Gufoni both beat sham
              treatment in randomized trials (around 60-70% immediate conversion
              versus about 35% sham; some Gufoni trials report roughly 76-84%
              recovery within a day). Those numbers helped me see which
              maneuvers tend to excel in which cases.
            </p>
            <p>
              When I eventually tested myself against that pathway, my pattern
              looked more like a right-sided Dix-Hallpike positive case. Several
              Epley maneuvers over 1-2 weeks were what helped. I&apos;m free of
              vertigo now, though I&apos;m still not sure whether it will come
              back.
            </p>
            <p>
              That is why I built Treat Vertigo: the flowchart on the{" "}
              <a
                href="/chart"
                className="font-medium text-teal-800 underline-offset-2 transition hover:text-teal-950 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                Chart
              </a>{" "}
              page, plus this 3D app so I could walk through assessment,
              visualize what is happening in the canals when vertigo is
              triggered, and see how debris moves during treatment. I built what
              I needed most during those days: a clear map of tests, canals, and
              maneuvers while I was still dizzy and waiting for the spinning to
              stop. I also hope it can help more people understand what is
              happening if they experience vertigo for the first time, the way I
              did.
            </p>
            <p>
              This is educational only. It is not a medical device, and it is
              not a substitute for clinical care. If you are dizzy or unsteady,
              see a qualified clinician. I hope this makes the map a little
              clearer for the next person who needs it.
            </p>
          </article>

          <div className="mt-10 flex flex-col gap-2.5 sm:mt-12 sm:flex-row sm:flex-wrap sm:gap-3">
            <a
              href="/"
              className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-xl bg-teal-700 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-teal-700/20 transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              Start assessment
            </a>
            <a
              href="/chart"
              className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-teal-200/90 bg-white/70 px-6 py-3.5 text-base font-semibold text-teal-900 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              View chart
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
