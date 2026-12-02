# Gold Watch 2.0 — Application design and UI/UX review

**2 December 2026 · Phase 8 · Review only**

## 1. Executive summary

Retain the eight destinations. People checking an observed Indian rate, comparing prices for a weight, and estimating a future rate need different units, dates and evidence. Combining those screens would make their distinctions harder to see. The strongest improvement is to put the relevant controls and reference observation beside each result.

The tab conversion is structurally sound. A source tag-stack check found balanced wrappers. In headless Chrome every navigation button showed exactly its own panel; Settings hid all eight. The important defects are subtler: Prediction takes its purity from another tab, Indian Rates takes its weight from another tab, and an image exported in Settings can reflect a hidden chart’s fallback dimensions. Market News also leads with economic analysis while Indicators contains only two readings.

**Decision requested before implementation:** retain navigation keys and saved layouts, give each task visible controls, and move chart export and economic context to their points of use. No P0 failure was established.

### Evidence and scope

Reviewed the current working files on feature/phase-8-intraday, including existing uncommitted changes, rather than substituting the earlier commit. References below use those files’ line numbers. Inspected HTML ownership, JS render targets and handlers, CSS cascade, model and storage code. Used a temporary in-memory adaptation of the repository’s Chrome fixture with external fetches deliberately failing and isolated browser storage. Findings marked **observed** come from the running app; **confirmed** also includes deterministic source behavior. Design judgments and unmeasured risks are identified separately.

| Browser check | Desktop | Narrow layout |
|---|---:|---:|
| Actual viewport width in CSS pixels | 1258 | 512 |
| Tab strip visible / scrollable width | 1152 / 1152 | 497 / 686 |
| Tabs showing exactly the matching panel | 8/8 | 8/8 |
| Duplicate IDs after layout initialization | 0 | 0 |
| Dashboard panels visible in Settings | 0 | 0 |
| Hidden forecast canvas CSS / bitmap width (DPR 1) | 0 / 300 | 0 / 300 |

Both settings containers were visible together. Chrome constrained the requested small window to 512 CSS pixels. The 350px and 400px breakpoints were inspected in source only. These checks exercise ownership and offline/error presentation, not live gold prices.

## 2. Current architecture

A static HTML document loads native JavaScript modules. No framework router, server-side rendering, account or build service is required. CSS and the manifest use local assets; explicit relative module and worker URLs support a GitHub Pages project subpath. Each destination is a persistent DOM subtree. Switching tabs toggles visibility and calls the global render function. It does not navigate to a separate document.

| File | Responsibility |
|---|---|
| index.html | Shell, eight section wrappers, forms, chart canvases, settings and diagnostics. |
| style.css | Theme tokens, typography, card grids, chart and cursor dimensions, responsive layout, tab-strip placement and hidden rules. |
| app.js | Provider URLs, normalization, cache I/O, UI handlers, renderers, chart painting, ledger, downloads, settings and navigation. |
| intraday.mjs | Kolkata date and polling interval, daily reference ranking, reference/model date alignment and proportional forecast projection. |
| prediction.js | Technical indicators, candidate forecasts, chronological model selection, baseline comparison, residual ranges and memoization. |
| buying.mjs | Plan defaults and validation, target percentile, deadline, observed-rate freshness, quantity, dip and outlook eligibility. |
| intelligence.mjs | Macro/news normalization, filtering, headline interpretation, market-pressure rules and synthetic checks. |
| layout.mjs | Eight stable section keys and labels, order migration, hidden set, mode, fallback selection and layout checks. |
| sw.js | Versioned offline shell; network-first same-origin shell reads with cached fallback. |
| manifest.webmanifest | Standalone display, relative app scope/start URL, launch colours and installed icons. |
| icon.svg; icon-192.png; icon-512.png | Au identity in the header/favicon and raster launcher/install assets. |
| intraday-checks.mjs; test-intraday.mjs | Reusable intraday fixture results for diagnostic JSON and command-line assertions. |
| test-intraday-browser.mjs | Isolated Chrome integration with deterministic clock/data, all purities, forecast/buying agreement and a diagnostic export. |
| test.mjs; test-buying.mjs; test-intelligence.mjs | Exported-series model regression, buying-plan cases, and intelligence filtering/signals respectively. |
| README.txt; RELEASE-TESTING.txt | Historical phase notes, local startup, deployment context and regression instructions. |

**Data path.** On startup, localStorage supplies settings and a separate forecast ledger. IndexedDB supplies the last successful raw market snapshot. The app renders available data, schedules visible-page polling and checks per-feed TTLs. Forced refresh bypasses ordinary TTLs. Successful, validated payloads update the cache; failures retain earlier responses and feed-specific health. UI reads normalize the cached raw data again. XAUS supplies spot, history and DXY; Gold API supplies fallback spot; Frankfurter supplies FX; Dharun and Snapdata supply Indian benchmark data; Snapdata also supplies yields, XAUDaily macro readings and GDELT news. See app.js:8–36, 39–43, 115 and 122–127.

**Prediction to plan.** Eligible daily Indian observations are sorted by date and ranked within date. PM, AM and unspecified sessions are distinguished; status and provider break ties. A missing Dharun status gets an expressly inferred session-based label. Aligned historical gold and FX through the benchmark date train the anchored scenario. The benchmark/model ratio scales the point forecast and both range endpoints. The graph marks the observed reference, and the buying outlook uses the same context for its independently selected purity. A manual shop quote can drive metal quantity while the outlook remains benchmark-based. Model selection uses earlier chronological blocks and a separate holdout with horizon gaps. The conditional scenario’s proxy errors are not observed retail accuracy. See intraday.mjs:11–37, prediction.js:7–10, app.js:51–82, 87–95 and 107, buying.mjs:3–4.

**Storage and offline scope.** The service worker precaches local shell assets and excludes external market API responses (sw.js:1–5). IndexedDB supplies saved data offline after successful caching. localStorage holds theme, auto refresh, layout, notes, retail observations and plan; the ledger has its own key. Backup v1 includes market cache, retail, plan, notes and layout. Theme, auto-refresh and the prediction ledger are outside that backup payload. Import validates recognized feed schemas and fetch times and merges cache entries. A settings redesign should describe these boundaries explicitly (app.js:17–20, 42–43, 52–53, 111–115).

## 3. Current inventory and component mapping

Each row represents the actual DOM parent. IDs without a hash are literal element IDs. Named cards inside a grid are generated children and have no individual IDs. “Keep” means the current owner is appropriate. Proposed ownership is a design recommendation.

| Component | Element ID | Current Tab | Recommended Tab | Issue | Reason |
|---|---|---|---|---|---|
| Au header, theme/settings buttons, manual/auto refresh, global status, navigation | theme, customize, refresh, auto, status, dashboardNav | Global | Global | Partial failures are easy to miss | Completion and feed success are distinct; keep one refresh action. index.html:14–27; app.js:39–42 |
| Spot, USD/INR, historical close, provider difference | quotes | Overview | Overview | Indian decision context missing; comparison secondary | Four equal cards favour international data. Feature the selected Indian reference and keep comparison details available. index.html:38–40; app.js:39 |
| Budget, purity, deadline, target mode/value, dip threshold, quote source, alert toggle, save/status | buying, buyBudget, buyPurity, buyDeadline, buyMode, buyTarget, buyDip, buySource, buyAlerts, buySave, buyStatus | Buying Plan | Keep | Long editor precedes the saved result | Make setup primary for a new plan and collapsible thereafter. index.html:41–66; app.js:104–110 |
| Selected rate, quantity, deadline, change, suggested/active target and notices | buyCards, buyTargetInfo, buyNotices | Buying Plan | Keep | Status appears below inputs | Lead with what the budget buys and the next deadline; show quote basis alongside. index.html:66–69; app.js:107 |
| Seven price scenarios and four forecast windows | buyScenarios, buyWindows | Buying Plan | Keep | Model notes repeat across windows | Use a compact scenario list and one shared provenance note; maintain horizon, range and deadline eligibility per row. index.html:69–75; app.js:107 |
| Series selector, benchmark/method note and four horizon cards | forecastSource, forecastNote, forecastCards | Prediction | Prediction plus local purity control | Selected purity lives in Indian Rates | Users can change the series but cannot change karat here. index.html:99–105,131–142; app.js:49,54 |
| History length, horizon jumps, plot, cursor, previous/next, inspected price and legend | forecastRange, forecastGraph, chartCursor, chartPrev, graphHover, chartNext, graphNote; four data-horizon buttons | Prediction | Keep; add chart export here | Graph follows lengthy cards; export lives elsewhere | Give the chart and its accessible point reader one toolbar. index.html:142–160,225; app.js:86–98 |
| Gold and FX mini charts | goldMini, fxMini | Prediction | History; link from Prediction | Separate large plots repeat historical context | Group date exploration with History; preserve chart diagnostics and accessible descriptions. index.html:161–164; app.js:54,84–85 |
| Technical indicators, candidate comparisons, outcome ledger | technical, modelDetails, ledgerStatus, ledgerRows | Prediction | Keep under model evidence | Partial simple-mode hiding | Keep aggregate results and an explicit way to inspect evidence. index.html:164–175; style.css:426–432; app.js:53–54 |
| Retail transmission and macro context | retailForecast, macroContext | Prediction | Keep conditional retail; link to Indicators for full macro context | Market values repeat | Explain conditional impact beside the prediction. Use one macro summary and link. index.html:175–181; app.js:54,127 |
| Weight selector and 24K/22K/18K converted-price cards, Indian comparison and exclusions | weight, prices | Gold Prices | Keep; expose weight in Indian Rates | Weight has an invisible second scope | Conversion uses spot × FX, weight and purity; comparison currently uses Snapdata. Label provider, unit and date on both sides. index.html:78–86; app.js:39,45,47 |
| Historical close range, period summary, chart | range, historyInfo, chart | History | Keep; add contextual gold/FX views | Single canvas and text summary limit point inspection | XAUS closing history supports four periods; make dates and units accessible as data. index.html:88–97; app.js:40 |
| Purity, Dharun AM/PM, Snapdata, manual Chennai/shop cards and provider comparison | purity, retail, comparisonNote | Indian Rates | Keep | A provider comparison can be mistaken for the selected prediction reference | Show the selected benchmark first, then compare same-date observations without averaging. index.html:99–108; app.js:45,55–76 |
| Indian history, sample counts and historical premium | indiaChart, indiaInfo, premium | Indian Rates | Keep | Historical gap competes with current rates | Keep provider-specific history and matched-date gold/FX analysis in supporting detail. index.html:108–111; app.js:45–46 |
| Manual Chennai, shop and date entry, save/feedback | city, shop, observed, saveRetail, retailSaved | Indian Rates | Keep; link from Buying Plan | Shop-source plan depends on entry elsewhere | Supply a direct path to edit the applicable purity’s dated quote. index.html:112–118; app.js:48–49,107 |
| Gold/FX movement, making charge, GST and metal/total scenario outputs | goldMove, fxMove, making, gst, scenario | Indian Rates | Keep in expandable simulator | Hypothetical total can look comparable to observed rate | Keep assumptions and base source visible together, including weight. index.html:119–128; app.js:47 |
| Intelligence status, market pressure, economic readings, upcoming releases | intelStatus, marketSignals, macroCards, eventCards | Market News | Indicators for signals, readings and releases | News is below three analytical blocks | XAUS DXY, Treasury yields, FX and macro metadata explain indicators. Keep release uncertainty with events. index.html:184–197; app.js:127 |
| News refresh, topic, personal notes/save/status, source status, headlines | refreshNews, newsFilter, marketNotes, saveMarketNotes, notesStatus, newsRefreshStatus, newsSources, newsCards | Market News | Keep | Notes and source metadata precede headlines | Group refresh/filter first, show matching GDELT headlines, then notes and feed detail. index.html:198–214; app.js:111–112,122–127 |
| Dollar index and US 10-year yield | indicators | Indicators | Keep and contextualize | Two readings are separated from their explanations | Join level, date, change and existing pressure interpretation without creating a composite forecast. index.html:216–219; app.js:39,127 |
| Analysis mode, show/hide and order controls, reset, back, status | layoutSettings, analysisMode, layoutControls, resetLayout, closeLayout, layoutStatus | Settings | Keep | All tabs may be hidden | Offer recovery before returning to an empty dashboard. index.html:28–36; layout.mjs:2–5; app.js:130–138 |
| Diagnostic opt-in, test/export, cached export, PNG, test status | settingsTools, developerPanel, includePlan, testReport, cachedReport, chartExport, testStatus | Settings | Keep diagnostics; move PNG to Prediction | Developer panel opens by default; PNG depends on chart size | Separate routine chart sharing from developer testing. index.html:221–231; app.js:85–86,99–103 |
| Feed health, export and import | health, export, import | Settings | Keep | Source health and backup follow developer tools | Put user recovery and health ahead of opt-in diagnostics. index.html:232–236; app.js:39,43 |

## 4. Section separation and navigation findings

- **Observed — correct ownership.** The eight direct wrappers start at index.html:38,41,78,88,99,131,184,216. The dashboard closes before settingsTools at index.html:220–221. Settings controls above and below the dashboard are deliberate shell siblings. Neither the tag-stack scan nor the running DOM indicated a misplaced closing tag, duplicate ID, accidental panel nesting or a second visible destination.
- **Confirmed — customization moves whole panels.** applyLayout appends each existing wrapper to the dashboard, assigns panel/tab relationships, then calls updateTabs (app.js:130,137). The CSS hidden rule wins over grid/flex display (style.css:422–424). Default navigation puts Prediction third although its source wrapper is sixth (layout.mjs:1–3). Moving a tab should not reparent its individual cards. An explicitly all-hidden layout yields no selection; the global settings gear remains the recovery route.
- **Confirmed — controls cross tab boundaries.** Prediction reads Indian Rates’ purity; Indian Rates and its simulator read Gold Prices’ weight. Hiding those source tabs removes normal access to their controls even while dependent panels remain enabled (app.js:45,47,54,130). Buying Plan’s independent purity is intentional. Synchronize shared presentation state through a model or an explicit local control; preserve the plan’s separate saved preference.
- **Observed — hidden chart geometry.** In Settings after visiting other tabs the forecast canvas had zero layout width and a 300-pixel bitmap. drawForecast and drawMini fall back to 300 when hidden; chartExport serializes the existing canvas. On tab selection the visible chart is repainted by render, so the evidence supports an export/diagnostic defect, not a permanently broken visible chart (app.js:39,84–91,98,138). Dimensions and painted pixels alone cannot certify useful resolution (app.js:85,99).
- **Confirmed — resizing is asymmetric.** Window resize redraws the international history chart and forecast charts; the Indian chart is painted by renderRetail and lacks a corresponding resize handler (app.js:40,42,45–46,98). A stretched bitmap after rotation is plausible; a physical-device artifact was not verified.
- **Confirmed — initialization can expose the dashboard before tab setup.** Source panel wrappers have no initial hidden attribute. applyLayout runs after the module loads (index.html:37–219,240; app.js:114). Delayed/failed script loading could briefly expose multiple sections or leave a long inert dashboard. Duration and frequency were not measured.
- **Confirmed — layout order migration is ambiguous.** layout.mjs:2 promotes Prediction whenever the order exactly matches the legacy sequence. A user deliberately restoring that same sequence can have it rewritten. A versioned one-time migration would distinguish a preference from legacy data.

## 5. UI/UX audit

| Area | Evidence and consequence | Design direction |
|---|---|---|
| Hierarchy, cards, spacing | The 1200px main column, auto-fit cards, nested panels and bold tabular values make short quotes scannable. In four forecast cards each value competes with training counts, error metrics and explanatory sentences. app.js:38,54; style.css:96–131,329–355 | Place the observed rate, date and primary estimate first. Put comparable estimates in rows with aligned units; disclose model evidence beneath. |
| Typography and colour | System type, 12px secondary copy, muted metadata and gold values create a consistent identity. Theme tokens are defined in successive blocks. Canvas rendering mixes CSS tokens and hard-coded gold/blue. style.css:1–33,117–130,310–327; app.js:40,46,84,91 | Preserve Au, tabular numerals and restrained gold accents. Define chart tokens for both themes. Verify normal text, small metadata, focus and chart contrast against their actual backgrounds. |
| Wayfinding and touch | Inline SVGs accompany labels; selected tabs change weight and border. Keyboard arrows/Home/End and roving tab indices exist. Fixed bottom navigation at ≤600px includes safe-area padding. At 512px only 497 of 686 strip pixels were visible. style.css:360–372,520–545,552–575; app.js:130,135–139 | Keep labels and keyboard behavior. Reveal the active item after restore/reorder and indicate more destinations offscreen. Measure at 320–430px and with the software keyboard. |
| Chart comprehension | Prediction has jump buttons, keys, previous/next controls, a live readout, dashed line and shading. Other canvases offer much less accessible detail; mini plots lack individual accessible names. index.html:96,108,147–164; app.js:84,91,95–97 | Give each plot a name, units and textual summary. Offer a compact data view for nonvisual inspection. Keep observed versus proxy values distinct in both legend and readout. |
| Loading, errors and freshness | Refresh disables its button and writes a status; per-feed failures retain cache. “Refresh finished” and numeric cards can coexist with failures. The intraday reference already exposes observed date, session/status, model date and fetched time. app.js:22–41,66–76,125–127 | Surface a short partial-failure summary and source/date next to the affected value. Keep successful fetch time separate from observation time and from historical model cutoff. Preserve early cached display. |
| Forms, feedback and focus | Labels wrap controls; status live regions, accessible arrow-button names and visible button/select focus styles exist. Reordering recreates controls; closing Settings hides the focused Back control without explicit focus restoration. index.html:28–35,44–65; app.js:130–132,137; style.css:403–420 | Restore focus to the equivalent reorder control or settings toggle. Keep input errors next to fields. Prefer a named “Month end” choice to requiring knowledge of the zero sentinel. Screen-reader impact needs testing. |
| Simple/detailed modes | Detailed is the default. Simple hides forecast details and ledger rows, but forecast cards still contain validation and error text, while outcome heading and ledger status remain. layout.mjs:2; style.css:426–432; index.html:165–175; app.js:53–54 | Simple should foreground price, range, date and provenance. Detailed should reveal candidate scores, indicator values and ledger evidence. Preserve access to uncertainty and the model basis in both. |
| Small-screen density | At ≤600px forecast cards, news and buying windows become single-column; most fields/cards remain two-column until ≤350px. Values wrap and buttons/selects have minimum height. style.css:403–413,453–507 | Make multi-sentence and long-form controls span a row; keep short comparable amounts paired. Test local currency formatting, long headlines, large type and bottom-bar overlap. |
| Redraw and interaction | selectTab triggers global render, which rebuilds hidden panels and recalculates contexts. Chart repaint resets inspection. Forecast memoization uses array identity while series builders create fresh arrays. app.js:39,54,82,87–94,138; prediction.js:8–9 | Redraw the visible canvas on activation/resize; compute shared forecast state by data revision, purity and series. Latency and battery impact are hypotheses pending profiling. |

## 6. Recommended structure and layout

Keep the eight stable keys, customizable order, theme switch and Settings entry. Market News and Indicators regain distinct purposes by moving the economic evidence. Keep History for exploration and retain provider-specific domestic history in Indian Rates. If a linked destination has been hidden, expose the essential information locally or offer a deliberate way to reveal it.

| Tab | User question | Recommended order and desktop layout | Mobile layout |
|---|---|---|---|
| Overview | What changed, and how current is it? | Selected Indian reference and freshness → spot/FX pair → latest international close → expandable source difference; link to Indian Rates/Prediction. | Reference full width, two compact market tiles, details last. |
| Buying Plan | What does my budget buy before the deadline? | Saved plan summary + Edit → quote, grams and deadline → alerts/target → forecast windows → hypothetical quantity table. For first setup, lead with editor. | One decision summary, due date and alerts first; stacked editor and windows. Keep save adjacent to inputs. |
| Prediction | What is the conditional outlook for my chosen series? | Series + applicable purity → Indian observation and model dates → chart, inspection and export → four-horizon table → conditional retail effect → model evidence and outcomes. | One reference block, full-width chart and reader, then four horizon rows. Keep ranges visible in Simple. |
| Gold Prices | What does the selected weight cost across purities? | Weight → three-row purity comparison with raw conversion, domestic comparator, source/date and units → calculation assumptions. | One purity per short card; repeat the selected weight in headers. |
| History | How did gold and FX move over time? | Series and range → full-width chart → start/end/sample summary → inspectable rows. Reuse the supporting historical series now shown in Prediction. | One series per plot, stacked controls; no dual axis required. |
| Indian Rates | Which Indian rate was actually observed? | Purity/weight → selected reference → date/session/provider comparison → manual shop/city rates and editor → domestic history and premium → simulator. | Stack the reference and provider rows first. Collapse history and simulator separately; retain manual entry access from the plan. |
| Market News | Which headlines match my topic? | Filter + refresh/status → headlines with source and seen time → personal notes → feed detail. Move macro blocks to Indicators. | Full-width filter and results; note editor follows results. |
| Indicators | Which factors accompany gold and FX moves? | DXY, yield and FX with as-of dates → associated pressure interpretations → economic readings → upcoming releases. | Stack value/change pairs, then release list; keep estimated dates labelled. |
| Settings (utility) | How do I configure or recover the app? | Appearance/mode and layout → source health → backup/restore → collapsed diagnostics and privacy option. | Short sections, persistent way back, accessible reorder buttons; preserve focus on save. |

### 7. Wireframes

Desktop example, Prediction selected. The shell and navigation persist across the eight layouts above.

~~~text
Au  Gold Watch 2.0                      Refresh   Auto refresh   Theme   Settings
Market data status / partial failures
Overview | Buying Plan | Prediction | Gold Prices | History | Indian Rates | Market News | Indicators
Prediction                 [Series                          ] [Purity]
Observed benchmark  ₹…/g   Provider · observation date · AM/PM · status
Last successful fetch … IST                  Historical model through …
┌─ History and conditional forecast ──────────────────┐  ┌─ Outlook ─────────────┐
│ [Range]             observed point | dashed future  │  │ Horizon  Value  Range │
│ chart + units + uncertainty legend                  │  │ +1  +3  +7  +30       │
│ Previous / inspected point / Next     Export PNG    │  │ Estimated weekdays    │
└─────────────────────────────────────────────────────┘  └───────────────────────┘
Conditional retail impact     Model evidence ▸     Outcome history ▸
~~~

Mobile example, same task. The horizon list scrolls with the document.

~~~text
Au Gold Watch                 Theme  Settings
Refresh  Auto                 Last fetch …
Prediction
[Series                                ▾]
[Purity ▾]  ₹…/g     Provider · AM/PM
Observed … · status …     Model through …
[Range ▾]                 [Export chart]
┌───────────────────────────────────────┐
│ historical proxy • reference ┊ outlook│
│                              ░ range  │
└───────────────────────────────────────┘
[+1] [+3] [+7] [+30]      [‹] point [›]
Horizon     Estimate       Range
+1          ₹…             ₹…–₹…
…           …              …
Method / tested errors ▸
─────────────────────────────────────────
Overview  Buying Plan  Prediction  More →
~~~

“More →” illustrates an overflow affordance; all enabled destinations still belong to the same ordered tablist.

## 8. Prioritized implementation roadmap

Complexity is relative to this app. Work in dependency order within each priority. Exact evidence for each action is in the cited source or component map above.

| Priority | Action and benefit | Complexity / affected files | Regression risk |
|---|---|---|---|
| P0 | No critical cross-tab leakage, broken wrapper or lost calculation established by this review. | No implementation proposed. | Treat any future change in benchmark selection or forecast outputs as a release blocker. |
| P1 | Localize purity and weight controls; link the plan to its shop quote. Users can reproduce a result even with other tabs hidden. app.js:45–54,107 | Medium · index.html, app.js | Duplicate IDs, loops, accidental overwrite of independent plan purity or units. |
| P1 | Move PNG next to its graph, export at explicit dimensions, size visible plots on activation and orientation change. app.js:42,46,84–98,138 | Medium · app.js, index.html, style.css | Pixel ratio, cursor coordinates, axis text, settings diagnostics, stale bitmap. |
| P1 | Move economic readings, signals and events to Indicators; make headlines and filters the first News content. index.html:184–219; app.js:127–128 | Medium · index.html, app.js, style.css | Changing render targets may break news diagnostics, empty states or hidden-tab updates. |
| P1 | Add an all-hidden recovery state and version the order migration. layout.mjs:2–5; app.js:130–138 | Small–medium · layout.mjs, app.js, index.html | Existing backups and custom order must restore consistently. |
| P2 | Reorder each tab as in §6; consolidate model copy, distinguish current provider comparisons from forecasts, and make Simple mode meaningful. index.html:41–181; app.js:39,45,54,107; style.css:426–432 | Medium · app.js, index.html, style.css | Date, status, range and disclosure disappearing in condensed views. |
| P2 | Put cached/partial-failure states by affected values, health before diagnostic tools, and document actual backup scope. app.js:22–43,66–76; index.html:221–236 | Small–medium · app.js, index.html | Confusing observation freshness with successful polling; personal-plan export opt-in. |
| P2 | Preserve focus through settings changes, name all plots, offer text/data inspection, and expose overflow on narrow navigation. app.js:84,95–98,130–139; style.css:520–575 | Medium · index.html, app.js, style.css | Lost arrow navigation, competing live announcements, clipped controls at zoom. |
| P2 | Give startup an explicit initial panel/loading state; supply intelligible module-failure messaging. index.html:37–41,240; app.js:114–115 | Small · index.html, app.js, style.css | Wrong restored tab briefly announced; cached startup appearing stalled. |
| P3 | Consolidate repeated card/theme styles and chart palette; review smaller metadata and long control labels. style.css:1–33,96–131,310–355,453–507; app.js:91 | Small–medium · style.css, app.js | Theme contrast and mobile wrapping; retain Au assets. |
| P3 | Profile global redraw, then cache derived contexts or paint visible views selectively if measurements warrant it. app.js:39,54,87–94,138; prediction.js:8–9 | Medium–high · app.js, prediction.js only if profiling warrants | Stale projections after AM→PM, graph/plan divergence or changed ledger timing. |

## 9. Functional safeguards and acceptance tests

1. **DOM and navigation.** Automate all eight transitions, both modes and both themes, Settings open/close, hiding the active tab, all-hidden recovery, reorder, reset, reload and imported legacy order. Assert one visible matching panel, unique IDs, valid visible tab/panel references, correct focus, and no settings leakage. Compare DOM ownership after moving components; include hidden linked destinations.
2. **Intraday correctness.** Retain the fixtures in intraday-checks.mjs and test-intraday-browser.mjs. Cover all purities with AM only, later PM, explicit provisional PM, missing/future/carried rows, holiday/weekend, provider disagreement and API failure. Assert original observed dates, rankings, one daily graph reference and last-success time across all affected displays.
3. **Forecast fidelity.** Compare identical normalized inputs before/after redesign for four horizons, model, point values, bounds, proxy dates and projected weekday dates. Keep provisional rows outside finalized model training and exclude international observations later than the reference. Preserve chronological split, baseline, horizon gaps, independent test metrics and existing ledger semantics. Run test.mjs on exported diagnostics.
4. **Buying and units.** Run test-buying.mjs plus UI tests for shop/benchmark, targets and monthly deadline. For the same benchmark purity compare graph and plan windows exactly. Switch display weight and purity without changing the saved plan. Verify missing, stale and manual quotes remain distinguishable and ₹/g, total ₹, grams, USD/oz and INR/USD retain correct labels.
5. **Caches and networking.** Use fake time around IST midnight, 09:00 and 21:00. Count requests on visible/hidden transitions, forced refresh and retry; verify failed responses retain last success and previous-day observations keep their date. Switching UI tabs alone should not issue market requests. Run test-intraday.mjs and test-intelligence.mjs.
6. **Charts and accessibility.** Measure CSS box and bitmap at DPR 1/2 after tab switch, resize, rotation, theme and Settings. Export PNG after each path; inspect axes, dates, band, reference and contrast. Check cursor mapping, touch/keyboard jump controls and textual equivalents. Test keyboard-only, screen reader, 200% zoom, 320/350/390/600px, safe-area and software keyboard with long news titles.
7. **Persistence and offline release.** Round-trip real-shaped backup v1 and invalid payloads; verify timestamps, hidden/order/mode, notes, plan and retail entries, and document exclusions. Verify private plan opt-in in diagnostic exports. Test first online load, offline relaunch and worker upgrade under a nested HTTPS project path. Update shell cache version and asset list if UI assets change. Preserve eight tabs and static browser-only hosting.

## 10. Limitations and unresolved questions

The browser probe covered the running default layout and Settings at two viewport sizes. It did not benchmark render cost, measure colour contrast, test a physical handset or screen reader, establish whether users discover horizontal scrolling, or verify a service worker update across browser sessions. Source inspection supports the proposed tests; it cannot establish their outcomes. This audit did not rerun the numerical regression suite, access live providers, or validate forecast accuracy. The provider publication schedule, actual holiday calendar and financial usefulness of a conditional projection remain outside the design evidence.

The product choice still requiring approval is whether shared display preferences should follow users between analysis tabs or be independent per tab. Either design must expose the effective unit and purity locally and preserve the saved buying plan. The roadmap is proposed work only.
