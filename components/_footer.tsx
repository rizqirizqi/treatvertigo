import { Github } from "lucide-react";
import { GITHUB_URL } from "../lib/site";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-auto border-t border-teal-100 bg-teal-50/80 text-teal-900/75">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-4 py-3 text-center text-[11px] leading-snug sm:px-6 sm:py-6 sm:text-sm">
        <nav
          className="flex flex-wrap items-center justify-center gap-3"
          aria-label="Footer"
        >
          <a
            href="/"
            className="font-medium text-teal-800 transition hover:text-teal-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            Assess
          </a>
          <a
            href="/chart"
            className="font-medium text-teal-800 transition hover:text-teal-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            Chart
          </a>
          <a
            href="/references"
            className="font-medium text-teal-800 transition hover:text-teal-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            References
          </a>
          <a
            href="/about"
            className="font-medium text-teal-800 transition hover:text-teal-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            About
          </a>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-teal-800 transition hover:text-teal-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            aria-label="Treat Vertigo on GitHub"
          >
            <Github className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />
            GitHub
          </a>
        </nav>
        <p>
          &copy; {year} Treat Vertigo. Educational simulation — not a substitute
          for clinical care. Open source under the{" "}
          <a
            href={`${GITHUB_URL}/blob/main/LICENSE`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-teal-800 underline-offset-2 transition hover:text-teal-950 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            MIT License
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
