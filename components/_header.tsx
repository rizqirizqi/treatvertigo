export default function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-teal-100/80 bg-[#f0fdfa]/90 text-teal-950 shadow-sm backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <a
          href="/"
          className="inline-flex items-center gap-2 no-underline"
          aria-label="Treat Vertigo home"
        >
          <img
            src="/assets/brand/favicon.svg"
            alt=""
            width={32}
            height={32}
            className="h-8 w-8 shrink-0 rounded-lg"
            decoding="async"
          />
          <span className="font-display text-lg font-semibold tracking-tight text-teal-950">
            Treat Vertigo
          </span>
        </a>
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Primary">
          <a
            href="/"
            className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-teal-900 transition hover:bg-teal-100/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            Assess
          </a>
          <a
            href="/chart"
            className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-teal-900 transition hover:bg-teal-100/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            Chart
          </a>
          <a
            href="/references"
            className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-teal-900 transition hover:bg-teal-100/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            References
          </a>
          <p className="ml-1 hidden text-xs font-medium uppercase tracking-[0.16em] text-cyan-700 md:block">
            BPPV pathway
          </p>
        </nav>
      </div>
    </header>
  );
}
