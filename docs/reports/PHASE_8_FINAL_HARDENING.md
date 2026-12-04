# Phase 8 final hardening — Gold Watch 2.1.1

4 December 2026 · Gold-watch-V2 · baseline 0a5ea80 · uncommitted review candidate

## Objective and result

A synthetic Dharun PM row with provisional=true and no status string previously received the PM fallback label “final”. Selection inferred status without checking the flag, while training and retail displays had their own filters. The same row now qualifies as a provisional current reference and is excluded from finalized training. A subsequent finalized PM can replace it on the same daily graph point. This change addresses a reproducible input combination. Live Dharun delivery of that combination has not been established.

## Metadata rules

1. Trim and lowercase recognized status strings (final, provisional, preliminary). Unknown strings and non-boolean supplied flags fail closed.
2. A true provisional flag or a provisional/preliminary status prevents finality. Final plus true and provisional/preliminary plus false are contradictions. Both remain provisional in effect.
3. A false flag alone is not evidence of final publication. Where Dharun supplies no status or positive provisional evidence, preserve the AM provisional / PM final session fallback and mark it inferred. Snapdata receives no inferred final status.
4. Apply date, usable price, carried-forward and trading-day guards. Within a date, prefer PM, then AM, then unspecified session; within the session prefer final, then Dharun on ties. Keep one daily reference per purity.
5. Finalized training also requires Dharun PM or a confirmed Snapdata trading day. A valid current Indian observation may postdate the international model cutoff. The projection algorithm, historical model and storage formats remain unchanged.

## Files and diff

Eight tracked files changed: js/intraday.mjs (shared assessment), js/app.js (selection consumers, training, displays and diagnostics), tests/intraday-checks.mjs and tests/test-intraday-browser.mjs (regressions), README.md, index.html, manifest.json and sw.js (version/cache). Git diff against the clean baseline showed 104 insertions and 28 deletions across these eight files. Three new documents are outside that tracked diff: CHANGELOG.md, docs/reports/GOLD_WATCH_3_BASELINE.md and this report. The baseline document preserves its historical text with a dated checkout clarification.

## Executed tests

| Command | Result |
|---|---|
| node tests/test-buying.mjs | Passed all 8 target checks. |
| node tests/test-intelligence.mjs | Passed classification, signal, macro, language, duplicate and topic regressions. |
| node tests/test-intraday.mjs | Passed all 28 named cases, including missing/false/true flags, explicit statuses, both contradictions, invalid metadata, finalized replacement and provider differences. |
| node tests/test.mjs tests/fixtures/GOLD_WATCH_2_1_DIAGNOSTIC.json | Exited successfully against the unchanged historical fixture. |
| node tests/test-intraday-browser.mjs | Isolated Chrome passed. All three purities exercised AM, flagged provisional PM, final PM, training eligibility, reference/date uniqueness, forecast cards, graph and buying outlook. The existing 14-series / 56-horizon digest matched. Included simulated provider failures, cache upgrade from the 2.1 shell, nested project path and offline reload. |
| git diff --check | Passed. Git reported working-copy line-ending notices. |

These were automated synthetic and browser regressions. Live publication timing, a physical Android device and production hosting were not tested.

## Diagnostics and manual verification

In Settings → Developer diagnostics, use **Export current results** for the cached snapshot or **Run tests and export JSON** for a refresh. Leave personal buying-plan export unchecked for ordinary inspection. Under intradayReferences for the selected purity, compare reference and recentProviderDecisions. Decisions describe the newest schema-normalized date per feed, including original status, flag, normalized status, reason, contradiction, eligibility and rejection reasons. Missing feed responses and schema-level failures remain in health. Observation date, last successful fetch, cache age and model cutoff are separate. Intraday regression outcomes appear in intradayChecks and testResults.

On desktop and Android, choose the same purity in Prediction and a benchmark-based Buying Plan. Export before and after AM publication, then after PM. Verify the original dates, one daily reference, corresponding chart/card/window values and an independently dated model cutoff. With an earlier close and a fresh domestic rate, the scenario should still render. After a failed refresh or offline reload, check the earlier successful fetch timestamp and source health. On Android, repeat after backgrounding and reopening. Do not label a missing publication as today's rate.

## Rollback and readiness

The starting tree was clean. To roll back, first preserve any later edits, then restore only the eight named tracked files from 0a5ea80 and remove only the three new documents if desired. No data migration or storage deletion is required. On a running local instance, allow the restored worker to activate and reopen the tab. Do not clear IndexedDB or the forecast ledger.

Ready for Phase 8 review and a separate Phase 9 approval decision. No cloud resources, publication or subsequent phase work were initiated.
