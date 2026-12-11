# Round 3 verification evidence and package validation

## Recorded final verification (2026-12-12)

These results belong to the final-verification execution immediately preceding audit packaging. They are not claimed as new browser runs during packaging. Exact commands, failures, corrections, timings and limits are in [the M5 report](docs/development/NOVA_MAP_EDITOR_M5_REPORT.md#round-3-final-verification-2026-12-12). Retained command outputs are under `reports/`.

| Check | Observed final-verification result |
| --- | --- |
| First rerun of the two corrected storage tests | 2 passed, 0 failed/cancelled/skipped; `reports/01-storage-targeted.log` |
| Full world suite | 78 passed, 0 failed/cancelled/skipped; `reports/02-world-full.log` |
| Separate Round 3 suite | 15 passed, 0 failed/cancelled/skipped; `reports/03-round3.log` |
| Typecheck | Exit 0; `reports/05-typecheck.log` |
| Production build | Exit 0, 39 modules; JS 642.64 kB / 164.72 kB gzip, CSS 10.11 kB / 2.67 kB gzip; existing >500 kB warning; `reports/06-production-build.log` |
| Browser viewport suite | All checks passed at 390x844, 844x390, 768x1024 and 1280x800 |
| Real namespaced browser storage QA | Reload/recovery/retention and injected snapshot/backup/manifest quota cases passed; app localStorage unchanged |
| Round 3 browser suite | history, construction, publication, multiple, metadata and renderer modes all passed, including rerun of the complete related browser suite |
| Fresh production preview | Actual form/button creation of a 500x400 map, edge permissions, history reset and zero workshops passed; no console warnings/errors; localStorage unchanged |
| Git | Original branch/HEAD/index and staged tree preserved; syntax and both whitespace checks passed; retained integrity outputs are included |

Actual browser execution initially exposed test-harness errors involving foreign-realm JSON prototypes and Three.js typed arrays. Only iframe data transfer/allocation in the browser test was corrected; the failing suite and all related browser suites then passed. Application validation was not relaxed. The final development execution had no error-level/uncaught browser entries; deliberate diagnostic warnings were expected. All QA iframes/temporary keys were removed.

Browser environment was desktop Windows/Chromium 152, WebGL2 via ANGLE Intel graphics, DPR 1. Sample-ceiling JSON tests used memory-backed storage. Interruption tests restarted from captured storage bytes rather than killing the browser process.

## Packaging checks

The audit snapshot was validated in an isolated temporary worktree with its own installed dependencies. No checks were run against or wrote into the primary M5 checkout during packaging.

| Fresh package-only check | Observed result |
| --- | --- |
| `git apply --check --whitespace=nowarn audit/m5-round3/diff/current-vs-head.patch` from the clean audit worktree root | Exit 0: combined tracked and untracked patch applies to the recorded source HEAD |
| `npm.cmd ci --ignore-scripts` from this directory | Exit 0, 25 packages installed; local npm configuration emitted an existing plaintext-registry notice; no configuration was changed and no dependencies are published |
| `npm.cmd run test:world` | 78 passed, 0 failed/cancelled/skipped, 33,116.1039 ms; `reports/package-world.log` |
| `npm.cmd run typecheck` | Exit 0; `reports/package-typecheck.log` |
| `npm.cmd run build` | Exit 0, 39 modules, 2.09 s; JS 642.64 kB / 164.72 kB gzip, CSS 10.11 kB / 2.67 kB gzip; same asset names and existing >500 kB warning; `reports/package-build.log` |

All source/test copies match the recorded source bytes. Historical PowerShell UTF-16 evidence logs were decoded to UTF-8 and terminal color sequences were removed in the publication copies. No browser suite was rerun during packaging; its completed prior execution is distinguished above. Dependency and generated build directories are excluded from the commit.

Payload privacy scanning, exact staged-byte/checksum review, package-only commit scope and repeated primary branch/index/file fingerprint checks precede push. The main index SHA-256 reference is `013D2CBCA82AA77386109C9775F9B7EC132B7C5F589BBEA3C805C975CE27D19F`, and its staged tree is `c18dd8b3f57e4be500aa5844774030ca2c28541c`.

The unqualified audit-package `git diff --cached --check` reports preserved source CRLF bytes and literal patch context/deletion whitespace. Those evidence bytes were retained. A separate check of runtime source/tests, reproduction configuration and generated package metadata passed with `core.whitespace=blank-at-eol,blank-at-eof,space-before-tab,cr-at-eol`, excluding the verbatim patch/document/log evidence. This packaging distinction does not change the original M5 checkout's successful whitespace checks. Exact staged-byte, SHA-256 and provenance validation passed for every publication file.

## Remaining unverified limits

Physical-device finger input, Safari/Android gesture behavior, maximum-map rendering, sustained memory/thermal/frame-time behavior, real quota exhaustion, GPU exhaustion/context loss, cross-tab save races, actual process termination/power-loss durability and complete exceptional shutdown remain unverified. No UI exists for browsing/exporting unconfirmed recovery snapshots. A failing status callback can prevent on-screen diagnostic publication even when diagnostic data is retained.
