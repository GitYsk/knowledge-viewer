# Knowledge Viewer v0.3.0

A mobile Japanese PWA for reading private Knowledge maintenance reports. The public repository contains fictional fixtures only. Report generation and Knowledge modification belong to the separate Claude Code implementation.

## Use on Android

1. Open https://gitysk.github.io/knowledge-viewer/ in Chrome.
2. In Settings, create and paste a GitHub fine-grained personal access token restricted to the private reports repository, with Contents: Read-only. Save, run the connection test, then refresh.
3. Review Trends and the expandable category summaries in Current State. Open a proposal group, choose an action and mark proposals as reviewed to collapse their details. Review state does not change the command.
4. Review the generated command, copy it, and paste/send it in Claude Code. The optional Claude URL must use https://claude.ai/code/...
5. Use Chrome's Add to Home screen / Install app command.

With an empty token, Settings provides a fictional sample mode. Sample decisions are isolated from real report decisions.

"Rules" means applying the proposed correction and changing the causal instruction. Prefix the proposal note with the Japanese text displayed by the "Rules only" button to request the instruction change alone. The application only generates a command; it does not execute corrections or write to the reports repository.

## Local development

Requires Node >=24.15.0 and npm.

- npm ci
- npm test
- npm run build
- npm run test:e2e
- npm run verify:private
- npm run dev

Playwright uses Chromium by default. Run npx playwright install chromium first if needed. PWA_TEST_EDGE=1 selects installed Microsoft Edge on Windows. Tests use a 384px viewport, fictional credentials, and intercepted GitHub API requests.

## Persistence and security

The token, last successful report/history pair, and per-report decisions are stored in the dedicated knowledge-viewer-v1 IndexedDB database. Cache identities include owner, repository and branch. Group expansion and review state are saved per report. On upgrade to v0.2.0 the existing IndexedDB database is migrated in place, retaining credentials, reports, decisions and notes. A new report starts with its own defaults. The token input is a password field; saved values expose only the first four characters. Token deletion removes the persisted credential. No credential is written to URLs, logs, source, localStorage, error messages or the Service Worker cache.

The Service Worker precaches the app shell only and has no GitHub API caching route. HTTP API requests use no-store and reject redirects. A failed read retains the last complete report/history pair and displays its original acquisition time. Same-report refreshes do not request history again.

IndexedDB is browser storage, not an encrypted credential vault. JavaScript running under the same origin can access it. GitHub Pages projects under the same owner share an origin: compromise of another app on that origin could expose this token. Keep its scope restricted and revoke it if a device or origin is compromised. Browser data deletion removes local data even if persistent storage is granted.

An app update requires an explicit button tap and waits for pending draft saves. While a notes textarea has focus, the update is blocked. An unsupported report schema displays a warning and known fields when the basic report shape remains readable.

## Contract interpretations

- The explicit project path, Japanese interface and conventional framework filenames take precedence over generic output naming/English-only instructions.
- Filtering never changes saved actions. Commands include saved choices for hidden proposals; untouched proposals keep report defaults.
- Multiline notes are collapsed to one line using " / " to preserve the fixed command grammar and prevent extra command rows.
- A failed history request does not replace the saved report with a half-updated pair.
- A same-ID refresh updates the successful acquisition time while retaining the cached pair.
- R11 may be represented as recurrence on an underlying problem. Links match scope and the original problem code.
- Future schema versions can only be shown if the basic report ID/proposals shape remains readable.
- No report-generation scripts, scheduled tasks or actual report data are included here.

## Deployment

The Pages workflow runs clean installation, the public-source scan, unit tests, production build and browser tests before deployment. Repository Pages source must be GitHub Actions. Only this repository is public; never add actual reports or credentials.

## Dependency audit

The specified versions are retained. Initial npm audit reported four moderate findings along the development-only vite-plugin-pwa -> workbox-build -> glob -> minimatch chain. npm audit --omit=dev reported no production dependency findings at validation time. No forced dependency downgrade or automatic audit fix was applied. Check current audit output before future releases.

Primary references:
- https://docs.github.com/en/rest/repos/contents#get-repository-content
- https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist
- https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText
- https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API