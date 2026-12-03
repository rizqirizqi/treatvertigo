import type { ReactNode } from "react";

function Stage({
  number,
  title,
  subtitle,
  children,
}: {
  number: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="relative scroll-mt-24">
      <div className="mb-4 flex items-start gap-3 sm:mb-5 sm:gap-4">
        <span
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-700 font-display text-lg font-semibold text-white sm:h-12 sm:w-12 sm:text-xl"
          aria-hidden
        >
          {number}
        </span>
        <div className="min-w-0 pt-0.5">
          <h2 className="font-display text-xl font-semibold tracking-tight text-teal-950 sm:text-2xl">
            {title}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-teal-800/75 sm:text-base">
            {subtitle}
          </p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Decision({
  question,
  yes,
  no,
}: {
  question: string;
  yes: { label: string; title: string; body: string; danger?: boolean };
  no: { label: string; title: string; body: string };
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-teal-200/80 bg-white shadow-sm">
      <div className="border-b border-amber-200/80 bg-amber-50 px-4 py-3 sm:px-5 sm:py-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-800">
          Decision
        </p>
        <p className="mt-1 font-display text-lg font-semibold text-amber-950 sm:text-xl">
          {question}
        </p>
      </div>
      <div className="grid sm:grid-cols-2">
        <div
          className={`border-b border-teal-100 px-4 py-4 sm:border-b-0 sm:border-r sm:px-5 ${
            yes.danger ? "bg-rose-50/70" : "bg-emerald-50/50"
          }`}
        >
          <p
            className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${
              yes.danger ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {yes.label}
          </p>
          <p className="mt-1.5 text-base font-semibold text-teal-950">
            {yes.title}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-teal-900/75">
            {yes.body}
          </p>
        </div>
        <div className="bg-cyan-50/40 px-4 py-4 sm:px-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-800">
            {no.label}
          </p>
          <p className="mt-1.5 text-base font-semibold text-teal-950">
            {no.title}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-teal-900/75">
            {no.body}
          </p>
        </div>
      </div>
    </div>
  );
}

function PathCard({
  accent,
  eyebrow,
  title,
  body,
  children,
}: {
  accent: "teal" | "cyan" | "emerald" | "rose" | "slate";
  eyebrow: string;
  title: string;
  body?: string;
  children?: ReactNode;
}) {
  const accents = {
    teal: "border-teal-200 bg-teal-50/60",
    cyan: "border-cyan-200 bg-cyan-50/50",
    emerald: "border-emerald-200 bg-emerald-50/60",
    rose: "border-rose-200 bg-rose-50/60",
    slate: "border-slate-200 bg-slate-50",
  };

  return (
    <div className={`rounded-2xl border p-4 sm:p-5 ${accents[accent]}`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-teal-700">
        {eyebrow}
      </p>
      <h3 className="mt-1 font-display text-lg font-semibold text-teal-950 sm:text-xl">
        {title}
      </h3>
      {body ? (
        <p className="mt-1.5 text-sm leading-relaxed text-teal-900/75">
          {body}
        </p>
      ) : null}
      {children ? <div className="mt-4 space-y-3">{children}</div> : null}
    </div>
  );
}

function Treatment({
  when,
  canal,
  maneuver,
}: {
  when: string;
  canal: string;
  maneuver: string;
}) {
  return (
    <div className="rounded-xl border border-white/80 bg-white/90 px-3.5 py-3 shadow-sm">
      <p className="text-sm font-semibold text-teal-950">{when}</p>
      <p className="mt-0.5 text-sm text-teal-800/75">{canal}</p>
      <p className="mt-2 inline-flex rounded-lg bg-teal-700 px-2.5 py-1 text-sm font-semibold text-white">
        {maneuver}
      </p>
    </div>
  );
}

function Connector({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center py-3" aria-hidden>
      <div className="h-6 w-px bg-teal-300" />
      {label ? (
        <span className="my-1 rounded-full border border-teal-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-teal-800">
          {label}
        </span>
      ) : null}
      <div className="h-0 w-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent border-t-teal-500" />
    </div>
  );
}

export function BppvFlowchart() {
  return (
    <div className="space-y-12 sm:space-y-16">
      <nav
        aria-label="Chart stages"
        className="sticky top-14 z-20 -mx-4 border-y border-teal-100/80 bg-[#f0fdfa]/95 px-4 py-2 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-3"
      >
        <ul className="flex gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:justify-center sm:gap-2 sm:overflow-visible sm:pb-0">
          {[
            { href: "#stage-screen", label: "1 · Screen" },
            { href: "#stage-dix", label: "2 · Dix-Hallpike" },
            { href: "#stage-roll", label: "3 · Supine Roll" },
            { href: "#stage-followup", label: "4 · Follow-up" },
          ].map((item) => (
            <li key={item.href} className="shrink-0">
              <a
                href={item.href}
                className="inline-flex min-h-9 items-center rounded-full border border-teal-200 bg-white px-3 py-1.5 text-sm font-medium text-teal-900 transition hover:border-teal-400 hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div
        className="flex flex-wrap items-center gap-2 text-sm"
        aria-label="Legend"
      >
        <span className="rounded-full bg-amber-100 px-2.5 py-1 font-medium text-amber-950">
          Decision
        </span>
        <span className="rounded-full bg-cyan-100 px-2.5 py-1 font-medium text-cyan-950">
          Test
        </span>
        <span className="rounded-full bg-emerald-100 px-2.5 py-1 font-medium text-emerald-950">
          Treatment
        </span>
        <span className="rounded-full bg-rose-100 px-2.5 py-1 font-medium text-rose-950">
          Stop / escalate
        </span>
      </div>

      <div id="stage-screen">
        <Stage
          number="1"
          title="Screen before testing"
          subtitle="Rule out danger and classify the dizziness pattern before any canalith repositioning."
        >
          <div className="rounded-2xl border border-teal-700 bg-teal-700 px-4 py-4 text-white sm:px-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-teal-100">
              Start
            </p>
            <p className="mt-1 font-display text-xl font-semibold sm:text-2xl">
              Patient with vertigo / dizziness
            </p>
          </div>

          <Connector />

          <Decision
            question="Red flags present?"
            yes={{
              label: "Yes",
              title: "HINTS + stroke workup",
              body: "Do not reposition. Check ABCs, glucose, neuro exam, and activate your local emergency pathway.",
              danger: true,
            }}
            no={{
              label: "No",
              title: "Continue assessment",
              body: "Clear for positional BPPV testing. Next: classify by timing and trigger.",
            }}
          />

          <Connector label="No red flags" />

          <Decision
            question="Timing & trigger?"
            yes={{
              label: "Continuous / spontaneous",
              title: "Not classic BPPV",
              body: "Evaluate vestibular neuritis, migraine, and other peripheral or central causes.",
              danger: true,
            }}
            no={{
              label: "Triggered positional",
              title: "Suspect BPPV",
              body: "Brief spinning with rolling in bed, looking up, or lying down — proceed to Dix-Hallpike.",
            }}
          />
        </Stage>
      </div>

      <div id="stage-dix">
        <Stage
          number="2"
          title="Dix-Hallpike first"
          subtitle="This is the first positional test on the chart for suspected BPPV."
        >
          <PathCard
            accent="cyan"
            eyebrow="Primary test"
            title="Perform Dix-Hallpike"
            body="Turn the head ~45° toward the tested ear, then lie back with mild extension. Watch for nystagmus."
          />

          <Connector label="Result" />

          <div className="grid gap-4 lg:grid-cols-2">
            <PathCard
              accent="emerald"
              eyebrow="Positive (+)"
              title="Vertical ± torsional nystagmus"
              body="Vertical canal BPPV — choose the canal by beat direction, then duration."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-teal-950">
                    Vertical UP + torsional
                  </p>
                  <p className="text-sm text-teal-800/75">Posterior canal</p>
                  <Treatment
                    when="t &lt; 60 sec"
                    canal="Canalithiasis"
                    maneuver="Epley"
                  />
                  <Treatment
                    when="t ≥ 60 sec"
                    canal="Cupulolithiasis"
                    maneuver="Semont"
                  />
                </div>
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-teal-950">
                    Vertical DOWN
                  </p>
                  <p className="text-sm text-teal-800/75">Anterior canal</p>
                  <Treatment
                    when="t &lt; 60 sec"
                    canal="Canalithiasis"
                    maneuver="Deep Head Hang"
                  />
                </div>
              </div>
            </PathCard>

            <PathCard
              accent="cyan"
              eyebrow="Negative (−) or horizontal"
              title="Go to Supine Roll"
              body="No clear vertical canal pattern — next chart step is the lateral canal test."
            >
              <a
                href="#stage-roll"
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                Continue to Supine Roll
              </a>
            </PathCard>
          </div>
        </Stage>
      </div>

      <div id="stage-roll">
        <Stage
          number="3"
          title="Supine Roll (lateral canal)"
          subtitle="Only after Dix-Hallpike is negative or shows horizontal nystagmus."
        >
          <PathCard
            accent="cyan"
            eyebrow="Secondary test"
            title="Perform Supine Roll"
            body="Patient lies flat. Turn the head ~90° to each side and compare horizontal nystagmus and symptom intensity."
          />

          <Connector label="Result" />

          <div className="grid gap-4 lg:grid-cols-2">
            <PathCard
              accent="slate"
              eyebrow="Negative (−)"
              title="BPPV not confirmed"
              body="Rule out BPPV for now, reassess later, and consider alternative diagnoses."
            />

            <PathCard
              accent="emerald"
              eyebrow="Positive (+)"
              title="Horizontal nystagmus type"
              body="Beat direction relative to the ground tells canalithiasis vs cupulolithiasis."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Treatment
                  when="Geotropic (toward ground)"
                  canal="Affected side worse · t &lt; 60 sec"
                  maneuver="BBQ / Gufoni"
                />
                <Treatment
                  when="Ageotropic (away from ground)"
                  canal="Affected side less severe · t ≥ 60 sec"
                  maneuver="Detach → modified Gufoni"
                />
              </div>
            </PathCard>
          </div>
        </Stage>
      </div>

      <div id="stage-followup">
        <Stage
          number="4"
          title="After any CRP"
          subtitle="Every treatment path returns here."
        >
          <PathCard
            accent="teal"
            eyebrow="Follow-up"
            title="Reassess · repeat CRP if needed"
            body="Recheck the provocative position. Follow up in about 1 week to 1 month. New nystagmus pattern may mean canal conversion — treat the new canal next."
          />
        </Stage>
      </div>
    </div>
  );
}
