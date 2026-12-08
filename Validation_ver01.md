# Validation v0.1.0 (2026-12-08)

- Instruction: 2026_1208_1830_codex.md.
- Node: v24.22.3; npm: 12.2.3 through existing Corepack.
- npm ci: passed with the generated package-lock.json (371 installed packages).
- Vitest: 14 tests passed across 3 files.
- TypeScript and Vite production build: passed.
- Playwright: 4 tests passed on installed Microsoft Edge, Chromium engine, 384 x 824 viewport.
- Verified: all five tabs, fictional sample, filter combinations, disabled decisions, decision/note persistence, new-report draft separation, complete command generation, clipboard success and manual fallback, current-table proposal links, offline shell restart, API response exclusion from Service Worker caches, masked token display and persisted deletion, no horizontal page overflow.
- Public source scan: passed before commit; only fictional report fixtures are present.
- npm audit: four moderate findings in development tooling; npm audit --omit=dev: zero findings.
- The production build emits a deprecation warning from vite-plugin-pwa's use of an upstream bundler option. Build succeeds.
- Not verified: physical Galaxy S22 Ultra, Android installation, Android Claude app handoff, actual private reports with a user-created token, update from a previously installed release.
- Actual report data and actual read tokens were not used.

Deployment verification is recorded in the final chat report and local Knowledge status.