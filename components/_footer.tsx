export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-auto border-t border-teal-100 bg-teal-50/80 text-teal-900/75">
      <div className="mx-auto max-w-6xl px-4 py-3 text-center text-[11px] leading-snug sm:px-6 sm:py-6 sm:text-sm">
        <p>
          &copy; {year} Treat Vertigo. Educational simulation — not a substitute
          for clinical care.
        </p>
      </div>
    </footer>
  );
}
