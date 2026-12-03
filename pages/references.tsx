import { ExternalLink, FileText } from "lucide-react";
import { REFERENCE_SECTIONS, type ReferenceItem } from "../lib/references";

function kindLabel(kind: ReferenceItem["kind"]) {
  switch (kind) {
    case "guideline":
      return "Guideline";
    case "trial":
      return "Trial";
    case "review":
      return "Review";
    case "video":
      return "Video";
    case "article":
      return "Article";
    case "pdf":
      return "PDF";
  }
}

function ReferenceBody({ item }: { item: ReferenceItem }) {
  return (
    <span className="min-w-0 flex-1 space-y-1">
      <span className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-700">
          {kindLabel(item.kind)}
        </span>
        {item.source ? (
          <span className="text-xs text-teal-800/55">{item.source}</span>
        ) : null}
      </span>
      <span className="block text-base font-medium leading-snug text-teal-950 group-hover:text-teal-800">
        {item.title}
      </span>
      {item.citation ? (
        <span className="block text-sm leading-relaxed text-teal-800/70">
          {item.citation}
        </span>
      ) : null}
    </span>
  );
}

function ReferenceLink({ item }: { item: ReferenceItem }) {
  const isPdf = item.kind === "pdf" || Boolean(item.url?.endsWith(".pdf"));
  const Icon = isPdf ? FileText : ExternalLink;
  const className =
    "group flex gap-3 py-4 no-underline transition hover:bg-teal-50/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:gap-4 sm:px-1";

  return (
    <li className="border-b border-teal-100/80 last:border-b-0">
      {item.url ? (
        <a
          href={item.url}
          {...(item.external
            ? { target: "_blank", rel: "noopener noreferrer" }
            : {})}
          className={className}
          aria-label={`${item.title}${item.external ? " (opens in new tab)" : ""}`}
        >
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700/10 text-teal-800 transition group-hover:bg-teal-700/15">
            <Icon className="h-4 w-4" aria-hidden />
          </span>
          <ReferenceBody item={item} />
        </a>
      ) : (
        <div className="flex gap-3 py-4 sm:gap-4 sm:px-1">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700/10 text-teal-800">
            <FileText className="h-4 w-4" aria-hidden />
          </span>
          <ReferenceBody item={item} />
        </div>
      )}
    </li>
  );
}

export default function ReferencesPage() {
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
            <p className="font-display text-4xl font-semibold tracking-tight text-teal-950 sm:text-5xl md:text-6xl">
              Treat Vertigo
            </p>
            <h1 className="mt-3 max-w-2xl text-lg font-medium leading-snug text-teal-900/85 sm:mt-4 sm:text-2xl">
              References behind the assessment pathway and maneuvers.
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-teal-800/75">
              Guidelines, randomized trials, reviews, videos, and source PDFs
              that inform the BPPV flowchart, canal testing, and repositioning
              content on this site.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-3">
              <a
                href="#guidelines"
                className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-xl bg-teal-700 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-teal-700/20 transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                Browse references
              </a>
              <a
                href="/chart"
                className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-teal-200 bg-white/70 px-6 py-3.5 text-base font-semibold text-teal-900 backdrop-blur transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                View chart
              </a>
            </div>
          </div>
        </section>

        <div className="relative mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
          <nav
            className="mb-10 flex flex-wrap gap-x-4 gap-y-2 border-b border-teal-100/80 pb-4 text-sm"
            aria-label="Reference sections"
          >
            {REFERENCE_SECTIONS.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="font-medium text-teal-800/80 transition hover:text-teal-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                {section.title}
              </a>
            ))}
          </nav>

          <div className="space-y-12 sm:space-y-14">
            {REFERENCE_SECTIONS.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-20"
                aria-labelledby={`${section.id}-heading`}
              >
                <h2
                  id={`${section.id}-heading`}
                  className="font-display text-2xl font-semibold tracking-tight text-teal-950 sm:text-3xl"
                >
                  {section.title}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-teal-800/70 sm:text-base">
                  {section.description}
                </p>
                <ul className="mt-5 list-none p-0">
                  {section.items.map((item) => (
                    <ReferenceLink key={item.id} item={item} />
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <p className="mt-12 max-w-2xl text-sm leading-relaxed text-teal-800/60">
            Educational bibliography only — not a diagnostic device or substitute
            for clinical judgment. Prefer primary sources and local protocols when
            making care decisions.
          </p>
        </div>
      </main>
    </div>
  );
}
