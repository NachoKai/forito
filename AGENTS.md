# AGENTS.md

Notes for coding agents in this repository. Rules that a hook, lint rule or
permission can enforce live there instead of here.

## Checks before finishing

- Run `yarn check` (or `yarn check:changed` to run only the Jest tests related
  to uncommitted files) before saying a change is done. It runs ESLint without
  `--fix`, `tsc --noEmit` and Jest, and exits 1 if any of them fails.
- Why: a pre-push hook runs the same checks, but by then the agent has already
  reported the work as finished.
- Format files you edit with Prettier before finishing (the config lives in
  `package.json`, under `prettier`). OpenCode formats each file automatically
  after an edit; other agents must run `yarn prettier --write <file>` on the
  files they changed. Do not run `yarn format` over the whole repo when
  unrelated changes are in progress, because it rewrites every file in `src/`.
- In OpenCode, when a turn ends with changed source files, the plugin in
  `.opencode/plugins/agent-checks/` runs `scripts/check.mjs --changed` and sends
  failures back to the agent (up to three retries). Tools without that Stop hook
  (for example the Freebuff CLI) must run `yarn check` themselves.

## Versioning

The app version lives in the root `package.json` (`version`). The footer reads
it and displays `v{version}`, so every change that ships must bump it in the
same change or pull request; otherwise users see a stale version. No git tags
are needed.

- patch (`x.y.Z`): bug fixes, small UI tweaks, copy/style changes, refactors,
  tests, docs, dependency or tooling updates.
- minor (`x.Y.0`): a new user-facing feature or notable backwards-compatible
  enhancement.
- major (`X.0.0`): breaking changes, major redesigns, significant removals, or
  incompatible changes to the data model or API.

Use `npm version patch --no-git-tag-version` (or edit `package.json` directly)
once per change. Do not bump again for follow-up commits in the same change.

## Safety rules

- Do not read or edit `.env` or `.env.*` files (`.env.example` is fine). They
  hold local configuration and are not meant to be shared. OpenCode deny rules
  block this; other agents must follow it themselves.
- Do not run git commands that throw away uncommitted work (`reset --hard`,
  `clean`, `restore`, `checkout --`, `checkout .`, `stash drop`, `stash clear`,
  force push). Ask the user first if you think one is needed.
- Do not run publish, release, hotfix, tag, docker or migration-undo commands.
- Do not edit `.opencode/plugins/*`, `.opencode/opencode.json` or
  `scripts/check.mjs`. They enforce these checks; if a check is wrong, say so
  instead of weakening it.

## Verifying changes

When a change affects user-visible behavior, use the `verify` skill
(`.opencode/skills/verify/SKILL.md`) to check it in the running app, not only in
unit tests. For code review, follow `REVIEW.md` (OpenCode command
`/code-review`).
