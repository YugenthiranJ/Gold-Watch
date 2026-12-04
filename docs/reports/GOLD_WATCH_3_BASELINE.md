# Gold Watch 3.0 preparation — baseline and proposed Phase 8 acceptance plan

**4 December 2026 · Repository inspection and baseline validation only**

## Decision

Start from the reorganized **Gold Watch 2.1 working tree** on feature/phase-8-intraday. HEAD (085169e) predates substantial uncommitted work. A branch created from HEAD alone would omit the current application. Preserve or checkpoint the reviewed working tree with the owner's approval before isolating implementation on a separate phase branch. This inspection added only this report. No application version, configuration, storage or branch history changed.

## Architecture, sources and existing behavior

- index.html, manifest.json, css/style.css and assets/ provide the static eight-tab application, Au identity, themes and mobile layout. js/layout.mjs manages tab order, visibility and analysis mode.
- js/app.js orchestrates browser requests, schema validation, raw snapshots in IndexedDB, rendering, chart inspection/export, forecast ledger, local settings and v1 backup import/export. js/buying.mjs computes the independent monthly plan, targets, quantity, alerts and deadline. Chennai and shop observations are manually entered per purity. The supported weights are 1, 8 and 10 grams.
- **Configured market inputs** (js/app.js lines 8–16, 194): XAUS for gold spot, historical XAUUSD, indicative FX and DXY; Gold API for fallback spot; Frankfurter for USD/INR references; Dharun for gold 999/916/750 AM/PM observations; Snapdata for Indian latest/history and US Treasury readings; XAUDaily for economic readings; GDELT for news. js/intelligence.mjs normalizes macro/news and applies rules. This is an inventory of code dependencies. Instrument verification, licensing, publication schedules, live CORS, Worker compatibility and free-tier research belong to the provider-validation phase.
- **Intraday selection** (js/intraday.mjs lines 1–37; js/app.js lines 101–131): use Asia/Kolkata dates, reject future, weekend, carried-forward and explicitly non-trading rows, select one daily reference per purity, rank sessions/status/provider, retain provider dates and discrepancies. An absent Dharun status is inferred from session. The anchored series uses the latest eligible domestic reference; provider-specific series use their own reference.
- **Prediction methodology:** gold and FX join on observation date. The anchored scenario uses aligned model history up to the Indian reference date. It applies the domestic/reference ratio to the model point and both empirical residual bounds. js/prediction.js uses rolling origins, separate chronological training, validation and holdout blocks, horizon gaps and no-change comparisons. Horizons count 1, 3, 7 and 30 future observations. The ledger tracks direct-series outcomes; changing-anchor proxy outcomes are excluded. The buying outlook uses the same projection with the saved plan purity.
- **Freshness:** visible-page automatic refresh checks provider TTLs. Domestic feeds use ten minutes on weekdays 09:00–20:59 IST and six hours otherwise; automatic failed-attempt cooldown is ten minutes. Manual refresh can bypass TTL. Valid domestic responses merge into stored history and invalidate derived contexts. Failure retains the last successful snapshot and its fetch time. Other feeds have separate intervals and news retry handling (js/app.js lines 8–12, 37–49).
- **Offline:** sw.js caches the relative shell under gold-watch-shell-2.1-layout. Same-origin shell GETs use network-first fallback; external market data comes from IndexedDB offline. Background polling with the browser closed, Web Push and cloud backup are future phases.
- **Diagnostics:** Settings → Developer diagnostics → Export current results produces raw cache, provider timing/health, reference selection by purity, session/status, model cutoff, projections, chart points, test statuses, ledger and runtime errors. Keep the personal-plan opt-in unchecked unless personal details are intentionally needed. Run tests and export JSON also attempts a refresh. The fixture export in tests/fixtures is explicitly synthetic.

## Why the earlier reference lagged

In the Phase 7.1 snapshot (14ab235, app.js, forecastRows and anchorInfo), Dharun forecast history admitted only PM, Snapdata admitted only final trading observations, and the anchored scenario required the latest Dharun date to equal the latest aligned gold/FX date. Today's AM therefore could not replace yesterday's PM. After today's PM, a lagging international close could suppress the anchored scenario altogether. Cache TTL could extend the delay before a new response arrived; clearing cache could not correct the selection rule.

The reviewed 2.1 code separates the current observation from training rows. For example, the stored deterministic 22K fixture selects the 2 December 2026 Dharun PM reference with international model history through 1 December. These are fixture dates and values, not a current price quote. No evidence from this inspection establishes which revision or feed response a deployed user sees.

## Executed baseline

| Command or probe | Actual result |
|---|---|
| node tests/test-buying.mjs | 8 target tests passed. |
| node tests/test-intelligence.mjs | Existing classification, macro, signal, duplicate/language and topic regressions passed. |
| node tests/test-intraday.mjs | All 16 named checks passed, including AM only, PM replacement, date mismatch, failures/cooldown, weekends and all purities. |
| node tests/test.mjs tests/fixtures/GOLD_WATCH_2_1_DIAGNOSTIC.json | Exited successfully on the stored fixture. |
| node tests/test-intraday-browser.mjs | Isolated Chrome passed its browser integration and diagnostic regression for 14 series, including the Phase 8 forecast digest, nested project path and offline lifecycle checks. Market responses are controlled by the harness. |
| Additional read-only edge probe | A synthetic Dharun PM row with provisional=true and no status string produced status=final, inferredStatus=true. This is a reproducible labelling issue. Whether the live provider sends that combination remains unknown. |

No live API, hosted-site, physical Android or manual publication-timing test was performed.

## Proposed Phase 8 work after approval

| Step | Proposed change or verification | Acceptance criterion |
|---|---|---|
| 1. Establish deployment evidence | Compare the served version/cache with the reviewed source. Use a sanitized before/after diagnostic around an actual Indian publication and compare it with the raw provider responses. | Identify whether a reported delay originates before ingestion, in caching, selection or rendering. A feed without today's eligible row keeps the true earlier date. |
| 2. Harden status handling | Reconcile explicit provisional flags, status strings and inferred session status in reference selection. Document precedence for contradictory metadata; reuse finalized-only eligibility for training. | A provisional PM may update the observed reference, is labelled provisional and cannot become a finalized training sample. Fixture evidence covers absent status and conflicting metadata. |
| 3. Verify daily selection and refresh through the public UI | Exercise cold load and retained cache with AM only, subsequent PM, conflicting providers, missing international close, failed requests and resumed visibility. | One observed point per Indian date and purity. Within the next eligible successful fetch, AM replaces the prior-day reference and PM replaces AM. Observation date, fetch time and model cutoff remain independently visible. No holiday rate is invented. |
| 4. Protect model and plan parity | Compare all four graph/card horizons and the buying outlook at the same purity against pre-change fixtures. Check the ledger and date cutoffs. | Estimates, range endpoints and target dates agree across surfaces. Existing 14-series numerical digest stays stable for unaffected inputs. No later or provisional rows enter training and saved outcomes remain intact. |
| 5. Close the phase | Extend individual diagnostics for status provenance/rejection, rerun all suites and record one manual desktop/Android publication check or explicitly leave it outstanding. | Reproducible JSON and test results identify provider, purity, date, session, status, cache age, model cutoff and selected graph reference. No paid or cloud resource is needed for this phase. |

**Manual validation:** choose the same purity in Prediction and a benchmark-based Buying Plan. Export cached diagnostics, refresh after an AM observation, repeat after PM and compare the raw row, card, graph origin, model cutoff and plan horizons. Record device time in IST and whether the page had been hidden. Do not substitute a fetch timestamp for the observation date.

**Rollback and readiness:** this inspection requires no runtime rollback. For later implementation, retain the approved working-tree baseline and local backup, isolate the change on its own branch and revert only that phase's changes if acceptance fails. The current baseline is ready for a focused Phase 8 hardening decision. Provider research, retail modelling, cloud infrastructure and notification work remain separate approval milestones.

## Development checkout clarification — 4 December 2026

The inspection above describes the historical Downloads workspace. The actual development repository is C:/Users/yuge/Documents/Git/Gold-Watch, branch Gold-watch-V2, baseline 0a5ea80. Its working tree was clean before hardening. All 27 common files matched byte-for-byte; only this report was absent.
