---
name: Verify
description: Check a change in the running Forito app (browser, not only tests) before saying it works
---

# Verify a change in the running app

Use this when a change affects user-visible behavior (pages, forms, auth, posts,
comments, notifications, likes/saves, footer). Unit tests are not enough: confirm
it in the browser.

1. Start the app from source if it is not already running.

   - Run `yarn start`; it serves http://localhost:3000 and proxies API requests
     using the local `.env.development` settings. Do not read or print `.env`
     files.
   - Wait for the terminal to show that the dev server compiled, or until
     http://localhost:3000 responds.

2. Exercise the affected flow in the browser.

   - End-to-end tests live in `tests/*.spec.js` (Playwright, base URL
     http://localhost:3000, projects chromium/firefox/webkit). Run the spec for
     the area you changed, for example:

     ```bash
     npx playwright test tests/features.spec.js --project=chromium
     ```

   - Open the affected page yourself when the behavior is not covered (for
     example the footer version, a new button, or empty/error states).

3. Try one case that must fail: invalid input, a logged-out user, another
   user's private post, a missing required field. Confirm it is rejected.

4. Show the evidence: paste the test/command output, or attach a screenshot.
   Do not claim the change works without concrete output.

5. If you cannot verify something (backend unavailable, credentials missing,
   no browser installed), say exactly what blocked you instead of skipping it
   silently.
