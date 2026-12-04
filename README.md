Gold Watch 2.2.0

Open this directory with a local static web server, then open index.html through localhost. The application runs entirely in the browser. HTTPS or localhost enables the service worker. The same files can be hosted under a GitHub Pages project path. No build, credentials or paid API is required.

Overview displays dated Indian benchmark observations for three purities. Prediction applies the historical model to the available reference and shows four future observation horizons. Estimated weekday dates can include holidays. Historical percentage errors and ranges are experimental. Buying Plan retains its own purity and budget. Prediction and Indian Rates share analysis purity; Gold Prices and Indian Rates share weight.

Settings controls theme, analysis detail, tab visibility/order, refresh and source health. Backup v1 supports previous exports. Current exports include cached market responses, display units, layout, retail observations, plan and notes. The outcome ledger, theme and refresh preference stay in local storage. Use the personal-plan checkbox only when deliberately including that information in developer diagnostics.

For release verification see docs/RELEASE-TESTING.txt. The diagnostic JSON and screenshots named in docs/reports/GOLD_WATCH_2_1_IMPLEMENTATION_REPORT.md contain synthetic market observations.

Earlier release notes follow.

Gold Watch 2.0 — Phase 1
Extract into a separate folder. Open folder in VS Code and use Live Server on index.html, or run python -m http.server 5501 in the folder and open http://localhost:5501.
No npm, keys or backend required. Existing app and storage are not modified. IndexedDB stores last successful API payloads. Offline cached data is available if the page is already loaded; offline cold-start is not implemented yet. Manual refresh bypasses refresh intervals. Automatic polling only while visible. No background alerts. Provider timestamps are not proof of market trading. Historical instrument and FX methodology remain unverified. No retail forecasts, buying advice, service worker, news, MCX or economic calendar yet. Backup is local JSON, not cloud sync.

PHASE 2: Run via Live Server or python -m http.server 5501. Separate Dharun AM/PM and Snapdata history, accumulated cached observations, manual retail anchors and scenario calculator. No verified Chennai feed, no validated prediction. Historical premium is diagnostic only. Backup includes manual observations. Test all features locally.

PHASE 3: Select a forecast series. Forecasts use observation steps, not calendar days. Technical ensemble weights are trained on earlier rolling-origin errors; later holdout errors select ensemble or no-change. This selection is not independent validation. Residual ranges are descriptive, not calibrated confidence intervals. Indian forecasts may be withheld due to limited history. Fundamental inputs remain context only. Next AM/PM prediction, persistent forecast outcome tracking and calibrated retail predictions are deferred. No new API dependencies.

Phase 3.2: default benchmark-anchored scenario uses the latest Dharun PM rate only if its date matches the latest raw conversion observation. Historical chart is a scaled proxy, not IBJA history. Model weights, selection and final evaluation use separate chronological blocks with horizon gaps. Residual ranges are empirical, not calibrated. Gold and FX charts and PNG export added. Fundamental weighting, official market calendar, and persistent outcome tracking remain pending.

Phase 3.3: expanded statistical candidates, separate validation/test comparison, minimum 1% relative validation improvement over baseline, local outcome ledger for non-anchored series, weekday-only approximate targets, opaque forecast PNG with title and legend. FX forecast excludes weekend rows. DXY candidate requires complete eligible backtest coverage and prior-day alignment; likely unavailable with current short DXY history. Treasury/inflation/news remain context or pending. Anchored history is a proxy; no actual retail outcome tracking. Ledger is localStorage only, not included in normal backup (diagnostic export includes it). Graph dates are approximate, not holiday-aware. Browser testing pending. Run node tests/test.mjs path/to/diagnostic.json for offline model checks. The offline test uses exported series, not newly normalized browser series.

Phase 4: monthly plan, manual shop or Dharun PM reference, in-page alerts, scenario quantities and benchmark forecast windows. Default deadline month end (verify scheme). No purchase tracking. Backup includes plan; diagnostics include synthetic checks only. Browser testing pending.

Phase 4.1: target modes, 25th percentile of last 30 calendar days (minimum 10 distinct Dharun PM dates). Automatic shop targets unavailable. Existing plans migrate to manual. Optional personal diagnostics checkbox includes plan, quote and rendered output. Backup plan check is serialization only, not a full restore test. Run node tests/test-buying.mjs.

Phase 5.0: market intelligence. Two previously browser-tested endpoints added: XAU Daily macro and GDELT news. Macro values and event dates are provider-reported; calendar incomplete. News filter accepts English gold headlines only, may return zero. No sentiment score or forecast adjustment; notes are local and included in backup, excluded from diagnostics. Signals are directional heuristics with four-calendar-day observation freshness guard. News timeout 25 seconds. Run node tests/test-intelligence.mjs for eight checks. Export diagnostics after refresh; inspect intelligence, intelligenceChecks and sourceHealth. Desktop and GitHub Pages/mobile browser validation pending.

Phase 5.1: English-filtered GDELT query, topic selector, independent news refresh, simple headline direction, raw/accepted counts and language diagnostics. Live query and mobile layout require browser validation.

Phase 5.2: separate sequential GDELT queries, overlapping topics, 60-second cooldown, cached data and per-topic diagnostics. Live API compatibility pending. No independent provider fallback or automatic retry; use refresh after cooldown.

Phase 6.0: Customize opens dashboard settings. Toggle eight sections, reorder with arrows, select Simple or Detailed mode, or reset. Layout is saved locally when changed and included in backups. Developer diagnostics remain outside the customizable dashboard. News requests are sequential (as in 5.2), now with six-second spacing and one delayed retry per failed topic; headline normalization removes identical titles with punctuation differences. These changes do not guarantee GDELT availability. Desktop/mobile browser validation pending. Diagnostic JSON includes layout state, visibility, viewport and seven layout checks. Hidden sections may intentionally fail earlier visibility checks. No prediction or buying algorithm changes.

Phase 6.2: Prediction is the third default tab. Existing Phase 6.1 default order migrates automatically; other custom orders are retained. Internal forecast identifiers remain unchanged.

Phase 7.1: Au branding, favicon, relative-scope web manifest and 192/512 PNG icons. Deploy all application assets. Existing service worker cache version updated; close old tabs and reopen after deployment. Mobile icon and offline behavior require HTTPS testing.

Phase 8 uses the latest eligible Indian observation for the selected purity. Within a date it prefers a reported PM session, then AM, then unspecified session. Within a session it prefers final values, then Dharun on ties. A Dharun session without provider status gets a session-based label. Snapdata carried-forward values are excluded. On missing market days the previous observation keeps its date.

The anchored scenario applies the aligned historical gold/FX model's percentage change and residual bounds to the Indian benchmark. The latest aligned model date cannot exceed the benchmark date. Historical accuracy measures refer to the model series. The chart uses a scaled proxy followed by the observed benchmark. Forecast dates count weekdays and can include holidays. Visible tabs with auto refresh enabled check domestic feeds at ten-minute intervals from 09:00 through 20:59 IST on weekdays and six-hour intervals otherwise.
