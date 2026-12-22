# Review guidelines

Read by `/code-review` in OpenCode and by other reviewers.

## What failure means here (always report as Important)

- User-visible behavior is wrong or regresses: auth and sessions, posts and
  comments, likes/saves, notifications, search, the footer/version display, or
  private posts visible to anyone other than their creator.
- Data loss, silently swallowed errors, wrong state updates, or requests that
  mutate the wrong record.
- A secret or local env value (`.env`, `.env.development`) is read, printed, or
  committed.
- A change changes what ships without bumping `package.json` version as
  `AGENTS.md` requires (patch, minor or major).
- The CRA app breaks at build or runtime: wrong hook order, missing import,
  stale import, type error.

## Evidence

- Every finding needs a file and a line (for example
  `src/components/Footer.tsx:52`) and the scenario that fails.
- Do not report something you have not confirmed by reading the code. Say when
  a concern is a guess.
- Reviews are read-only: report findings, do not edit files in the review.

## Skip

- Formatting, lint warnings, type errors and failing tests that `yarn check`
  covers. The OpenCode Stop hook and the pre-push hook handle those.
- Style preferences with no behavioral impact, and praise or summaries of the
  diff.

## Nits

- At most five Nits per review, each short and marked `Nit`, and never a
  blocker. Do not start another review round to fix Nits.
