export default function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-teal-100/80 bg-[#f0fdfa]/90 text-teal-950 shadow-sm backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a
          href="/"
          className="font-display text-lg font-semibold tracking-tight text-teal-950 no-underline"
          aria-label="Treat Vertigo home"
        >
          Treat Vertigo
        </a>
        <p className="hidden text-xs font-medium uppercase tracking-[0.16em] text-cyan-700 sm:block">
          BPPV assessment &amp; 3D treatment
        </p>
      </div>
    </header>
  );
}
