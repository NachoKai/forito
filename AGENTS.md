# AGENTS.md

Guidance for AI coding agents working in this repository.

## Project

Forito — a single-page app built with Create React App, React + TypeScript,
Chakra UI, Zustand and React Query, backed by Firebase. Package manager: yarn.
Source lives in `src/`, tests in `src/tests/` and Playwright suites in `tests/`.

## Commands

- `yarn start` — run the dev server
- `yarn test` — run unit tests (`yarn test -- --watchAll=false` for a single run)
- `yarn lint` — ESLint over `src`
- `yarn format` — Prettier over `src`
- `yarn build` — production build (also used by Vercel)

A pre-push hook runs format, lint and tests. Make sure they pass before pushing.

## Versioning (required on every change)

The app version lives in the root `package.json` (`"version"` field) and is
shown in the footer (`src/components/Footer.tsx`, rendered as `v{version}`).
**Every change must bump this version** so the deployed footer reflects what is
running. Do not use git tags.

Choose the bump based on the size of the change:

- **patch** (`x.y.Z`) — bug fixes, small UI tweaks, copy/style changes,
  refactors, tests, docs, dependency or tooling updates, anything minor.
- **minor** (`x.Y.0`) — a new user-facing feature or notable backwards-compatible
  enhancement.
- **major** (`X.0.0`) — breaking changes, major redesigns, significant removals,
  or incompatible changes to the data model or API.

Bump the version in the same change (same commit/PR), for example:

```bash
npm version patch --no-git-tag-version
```

or edit `"version"` in `package.json` directly. Only one bump per change is
needed, even if the footer change itself is part of the same work.
