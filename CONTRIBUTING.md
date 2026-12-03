# Contributing to Treat Vertigo

Thanks for helping improve this educational BPPV simulation. Contributions of all kinds are welcome — bug reports, docs, UX polish, and clinical-accuracy fixes.

## Before you start

- This project is **educational only** and not a substitute for clinical care. Keep that disclaimer intact in UI copy and docs.
- Prefer small, focused pull requests over large mixed changes.
- Open an issue first for bigger feature or clinical-content changes so we can align on approach.

## Development setup

```bash
npm install
npm run dev
```

Useful checks before opening a PR:

```bash
npm run lint
npm run typecheck
```

## Project conventions

- **Stack:** React, TypeScript, Tailwind CSS, Three.js / React Three Fiber, published with Webstorio
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/) (enforced by commitlint)
- **Style:** Match existing patterns; run `npm run lint:fix` if needed
- **Accessibility:** Prefer keyboard-friendly controls and meaningful `aria-label`s on interactive elements

## Pull request checklist

- [ ] Describe the problem and the change clearly
- [ ] Keep the medical/educational disclaimer accurate
- [ ] `npm run lint` and `npm run typecheck` pass
- [ ] UI still works on mobile and desktop where relevant

## Reporting bugs

Use [GitHub Issues](https://github.com/rizqirizqi/treatvertigo/issues) and include:

1. What you expected
2. What happened
3. Steps to reproduce
4. Browser / OS if UI-related

## Security

Please do not open public issues for vulnerabilities. See [SECURITY.md](./SECURITY.md).

## Code of conduct

By participating, you agree to follow our [Code of Conduct](./CODE_OF_CONDUCT.md).
