import { useEffect, useId, useState } from "react";
import { Github, Menu, X } from "lucide-react";
import { GITHUB_URL } from "../lib/site";

const NAV_LINKS = [
  { href: "/", label: "Assess" },
  { href: "/chart", label: "Chart" },
  { href: "/references", label: "References" },
  { href: "/about", label: "About" },
] as const;

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    if (!isMenuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsMenuOpen(false);
    }

    function handleResize() {
      if (window.matchMedia("(min-width: 640px)").matches) setIsMenuOpen(false);
    }

    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [isMenuOpen]);

  function handleToggleMenu() {
    setIsMenuOpen((open) => !open);
  }

  function handleCloseMenu() {
    setIsMenuOpen(false);
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 w-full border-b border-teal-100/80 bg-[#f0fdfa]/90 text-teal-950 shadow-sm backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <a
            href="/"
            className="inline-flex min-w-0 items-center gap-2 no-underline"
            aria-label="Treat Vertigo home"
            onClick={handleCloseMenu}
          >
            <img
              src="/assets/brand/favicon.svg"
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 shrink-0 rounded-lg"
              decoding="async"
            />
            <span className="whitespace-nowrap font-display text-lg font-semibold tracking-tight text-teal-950">
              Treat Vertigo
            </span>
          </a>

          <nav
            className="hidden items-center gap-1 sm:flex sm:gap-2"
            aria-label="Primary"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-teal-900 transition hover:bg-teal-100/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                {link.label}
              </a>
            ))}
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-1 inline-flex h-9 w-9 items-center justify-center rounded-lg text-teal-900 transition hover:bg-teal-100/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              aria-label="Treat Vertigo on GitHub"
            >
              <Github className="h-5 w-5" aria-hidden />
            </a>
          </nav>

          <div className="flex items-center gap-1 sm:hidden">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-teal-900 transition hover:bg-teal-100/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              aria-label="Treat Vertigo on GitHub"
            >
              <Github className="h-5 w-5" aria-hidden />
            </a>
            <button
              type="button"
              onClick={handleToggleMenu}
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-teal-900 transition hover:bg-teal-100/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
              aria-controls={menuId}
            >
              {isMenuOpen ? (
                <X className="h-5 w-5" aria-hidden />
              ) : (
                <Menu className="h-5 w-5" aria-hidden />
              )}
            </button>
          </div>
        </div>

        {isMenuOpen ? (
          <nav
            id={menuId}
            className="border-t border-teal-100/80 bg-[#f0fdfa]/95 px-4 py-2 sm:hidden"
            aria-label="Mobile primary"
          >
            <ul className="flex flex-col gap-0.5">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={handleCloseMenu}
                    className="block rounded-lg px-3 py-2.5 text-sm font-medium text-teal-900 transition hover:bg-teal-100/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </header>
      {/* Keeps the Webstorio header slot at h-14; fixed header is out of flow. */}
      <div className="h-14 w-full shrink-0" aria-hidden="true" />
    </>
  );
}
