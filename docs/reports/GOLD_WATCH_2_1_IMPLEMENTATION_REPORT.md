# Gold Watch 2.1 implementation and release verification

**Disposition: ready for workspace review.** The eight-tab browser application now puts the Indian benchmark first, presents a decision-focused buying plan and separates price history, news and economic indicators. The finished Chrome fixture reproduced the Phase 8 forecast outputs exactly. No publication or Git operation that changes branch history was performed.

## Deliverables and files

| Files | Changes in this upgrade |
|---|---|
| index.html, css/style.css | Reorganized all eight sections and Settings, retained the Au identity, updated the version, introduced local controls, revised card hierarchy, mobile navigation, typography and chart presentation. |
| js/app.js | Shared analysis preferences, per-tab rendering, current/prior daily observations, explicit chart export, range inspection, cached historical contexts, source timing, diagnostics, settings and focus handling. |
| js/layout.mjs | Versioned layout normalization and migration; Simple default for new installations. |
| js/intelligence.mjs | Optional separately identified headline PCE reading. Existing core PCE interpretation and macro calculations continue; unavailable readings have an explicit empty state. |
| manifest.json, sw.js | Gold Watch 2.1 installed identity, relative project scope and versioned shell cache. |
| tests/test-intraday-browser.mjs, **new** tests/test-release-ui.mjs | Deterministic comparison with the original snapshot, UI tests, Chrome viewport emulation, release/worker lifecycle and screenshot capture. |
| README.md, docs/RELEASE-TESTING.txt | Updated startup, data ownership, backup scope, test commands and artifact reproduction. |
| **New artifacts** | This report, tests/fixtures/GOLD_WATCH_2_1_DIAGNOSTIC.json, docs/screenshots/gold-watch-1280.png and docs/screenshots/gold-watch-390.png. |

Work began against the existing working files, including their uncommitted changes. docs/reports/APPLICATION_DESIGN_REVIEW.md and the pre-existing tests/test-intelligence.mjs edits were retained. The financial model in js/prediction.js, benchmark selection in js/intraday.mjs and calculations in js/buying.mjs were used as supplied.

## Final component map

| Destination | Primary components and interactions |
|---|---|
| Overview | Observed 24K, 22K and 18K Indian rates per gram; previous available date, rupee and percentage movement; provider, session, status, observation date and fetch time; shortcuts; spot, FX, previous international close and provider comparison. |
| Buying Plan | Saved budget/purity/source, selected rate, estimated grams, deadline, target and alerts; dated benchmark outlook and price scenarios; expandable plan editor and direct manual-rate editing. Its saved purity is independent of analysis controls. |
| Prediction | Series and local purity, observed reference and historical cutoff, interactive graph and horizon controls, PNG export, four estimates with changes, dates and ranges, conditional retail impact, technical details, model comparison and outcome ledger. |
| Gold Prices | International spot and FX basis, selectable 1/8/10g, three purities, raw conversion, dated domestic comparator, absolute difference and calculation/exclusion notes. |
| History | International gold and USD/INR charts, period selector, observed start/end and change, counts, and an accessible date slider. The date readout includes only series with an observation on that day. |
| Indian Rates | Local purity/weight, selected benchmark and previous-date movement, separate AM/PM and Snapdata observations, manual Chennai/shop rates and editor, domestic chart, indicative historical gap, expandable charge/tax simulator. |
| Market News | Refresh, topic counts, seen times, matching headlines and rule-based classifications, local notes and expandable feed status. |
| Indicators | DXY, Treasury yield, USD/INR movement, pressure interpretations, economic readings and scheduled/estimated releases. CPI, PPI, PCE categories, Fed and employment values depend on provider coverage. |
| Settings | Appearance/mode, dashboard visibility and order, reset and all-hidden recovery, auto refresh, feed health, v1 backup import/export and collapsed developer diagnostics with personal-plan opt-in. |

## UI, mobile and accessibility

The dashboard stays hidden until tab ownership is established. The selected tab scrolls into view. Mobile navigation retains its bottom placement, safe-area padding and overflow cue; desktop navigation remains above the content. Shortcuts follow dashboard visibility. The plan editor offers an explicit action to show Indian Rates when its shop editor is hidden.

Colour and typography distinguish primary amounts, source metadata and supporting calculations. Changes use words and signed percentages. Forecasts retain empirical ranges and historical-error context in Simple mode; Detailed exposes comparison statistics and evidence. History plots have individual accessible names and a shared textual inspection control. Prediction supports keyboard, pointer, touch-pointer and horizon inspection, plus an independent 1600 × 460 PNG rendering. Settings returns focus to the initiating gear and restores focus after tab reorder. Browser zoom and reduced-motion preferences are supported by responsive CSS; the physical-device caveats below apply.

## Performance and numerical regression

Five repeated Prediction tab renders took **180.5 ms** on the pre-upgrade fixture and **22.5 ms** on the recorded final run. This is one local, warm Chrome comparison. Device speed, available history and browser scheduling affect timings.

Normal navigation paints the active view’s canvases. Resize/orientation work is coalesced through requestAnimationFrame. Derived forecast contexts are reused by analysis date, source and purity, and invalidated when relevant market responses or backups change. PNG export paints a separate canvas, preserving live inspection. Background market refresh can still update the direct-series outcome ledger. A tab switch made zero external fetch attempts in the fixture.

Using identical gold, FX and Indian rate observations, all **14 series × 4 horizons** matched the pre-upgrade forecast objects exactly, including estimates, low/high bounds, candidate scores, selected models, sample counts and baseline errors. The regression run compares a SHA-256 digest of the serialized outputs against the captured Phase 8 baseline:

~~~text
e0439076f7f7bb64aacb61547cc3022ebe06915c10d0f5a7e15b792a493dd383
~~~

The dates displayed for horizons are estimated weekdays. The underlying model predicts future observations and excludes provisional training rows. Neither the performance timings nor this numerical comparison measures out-of-sample accuracy on future live trades.

## Verification results

| Executed check | Result |
|---|---|
| JavaScript/module syntax and HTML opening/closing tag balance | Passed. |
| node tests/test-intraday.mjs | All 16 cases passed, including AM/PM precedence, mismatched dates, missing/holiday/weekend observations, provisional selection, disagreements, stale cache, failure cooldown and all purities. |
| node tests/test-buying.mjs | All 8 target tests passed. |
| node tests/test-intelligence.mjs | Passed headline, topic, duplicate/language, schema, interpretation and market-signal cases. |
| node tests/test-intraday-browser.mjs and its tests/test.mjs subprocess | Passed browser integration, all 14 diagnostic series, numerical baseline and simulated provider failure retention. |
| Responsive matrix | All 11 requested widths from 320 through 1920px, both themes and both modes. All eight panels exercised in each combination. Assertions covered page overflow, selected-panel accessibility, active-tab visibility and visible canvas bitmap width at DPR 1/2. Long headline fixture included. |
| Charts and navigation | Keyboard and synthetic touch-pointer selection, horizon jumping, isolated PNG dimensions, hidden chart stability, portrait/landscape emulation and 200% visual-viewport zoom passed. |
| Settings and persistence | Shared units across all nine purity/weight combinations, plan independence, hidden-tab controls, settings isolation, focus restoration, migration, recovery, backup round-trip, legacy backup and invalid version rejection passed. |
| Offline and release | Chrome upgraded the Phase 8 worker cache under a nested /project/ scope. Verified every required shell asset, manifest and icon dimensions. Disconnected the fixture server for that scope and restored the dashboard and benchmark from the cached shell and IndexedDB. |
| Runtime | Zero captured runtime exceptions in the final diagnostic. |

The fixture export records **154 passing status entries and one not-tested entry**. These are overlapping checks, including the viewport matrix and app-level synthetic checks. The count does not represent distinct market observations.

## Diagnostics and screenshots

Open Settings → Developer diagnostics. **Export current results** downloads the current snapshot. **Run tests and export JSON** refreshes the feeds and runs checks before exporting. Personal plan details require the opt-in. Production exports describe the current browser; cross-viewport and disconnected-release results are produced by the external test harness. The fixture artifact identifies its synthetic data and includes the recorded statuses and numerical digest. Use the commands in docs/RELEASE-TESTING.txt to regenerate it.

Desktop Prediction, 1280 CSS pixels, light theme:

![Desktop Prediction with a dated Indian reference and international historical cutoff](../screenshots/gold-watch-1280.png)

Mobile Overview, 390 CSS pixels, dark theme, DPR 2:

![Mobile Indian benchmark overview and bottom navigation](../screenshots/gold-watch-390.png)

## Known limitations and remaining release decisions

- **Live providers.** Tests used deterministic fixtures and intentionally failed requests. Production provider uptime, current readings, CORS behavior and the timing of actual AM/PM publication were not verified. Headline PCE remains unavailable unless separately supplied; core PCE is displayed under its existing label.
- **Device testing.** No physical Android handset, software keyboard, TalkBack session, OS-level large text, hardware touch gesture or installed-PWA launch was tested. Chrome viewport emulation and synthetic pointer events cover a subset of those interactions. The 200% check exercised visual-viewport scaling, not a complete desktop browser-zoom accessibility audit.
- **Financial interpretation.** The model’s proxy residual bands and historical performance do not establish a probability or buying instruction. Provider statuses can be inferred when absent; dates and labels retain that distinction. Weekday target dates do not use an official holiday calendar.
- **Release environment.** Nested-path hosting and offline upgrade were exercised on loopback. A real GitHub Pages deployment and upgrade of an existing user’s installed app remain untested. Existing browser storage keys and backup version were retained.

**Assessment.** The implementation and recorded deterministic regressions are ready for review. Live-provider and physical-device smoke tests remain the outstanding release checks before publication.
