# Treat Vertigo

Interactive BPPV assessment and 3D canalith-repositioning simulation.

**Live site:** [treatvertigo.webstor.io](https://treatvertigo.webstor.io)  
**Source:** [github.com/rizqirizqi/treatvertigo](https://github.com/rizqirizqi/treatvertigo)

> **Educational use only.** This is not a medical device and is not a substitute for clinical judgment, diagnosis, or treatment by a qualified clinician.

## Features

- Guided BPPV assessment pathway
- Interactive flowchart of common canalith-repositioning maneuvers
- 3D vestibular labyrinth simulation with otolith particles and nystagmus cues
- Curated clinical references

## Tech stack

- React + TypeScript
- Tailwind CSS
- Three.js / React Three Fiber
- [Webstorio](https://webstorio.com) for publishing

## Local development

Requirements: Node.js 24+

```bash
npm install
npm run dev
```

Other scripts:

```bash
npm run lint
npm run typecheck
npm run lint:fix
```

## Deploy

```bash
npx webstorio login
npm run deploy
```

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) for setup, conventions, and PR expectations. Please also read the [Code of Conduct](./CODE_OF_CONDUCT.md) and [Security Policy](./SECURITY.md).

## License

Released under the [MIT License](./LICENSE).
