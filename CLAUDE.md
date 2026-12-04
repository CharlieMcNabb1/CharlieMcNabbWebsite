# Rules for agents

- Run `npm run check` (lint, then the Playwright suite) before you commit. Do not commit while it fails.
- Comments are banned in JS, CSS and HTML. ESLint, Stylelint and `tests/source.spec.js` enforce it. The only allowed comment is a bare `Source: https://...` attribution.
  - If you want a comment to justify something, fix the cause instead.
  - If it states a rule the code must keep, turn it into a lint rule or a test.
  - If it explains design intent, write it in DESIGN.md. Known shortcuts go in DESIGN.md under "Known limits".
- Never weaken the lint config, delete a test or loosen an assertion to get a change through. Inline `eslint-disable` and `stylelint-disable` comments are switched off.
- Every bug fix gets a test that fails without the fix.
- The fuzz test prints its seed. Replay a failure with `SEED=<n> npx playwright test -g fuzzed`.
- Smoke-test the live site after a deploy with `BASE_URL=https://charlie-mcnabb.vercel.app npx playwright test`.
