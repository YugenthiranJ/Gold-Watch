# Gold Watch 2.2.0 · Phase 10 review

The Conversion tab now shows estimated acquisition and landed prices alongside the selected Dharun or Snapdata observation. Expand Detailed analysis to choose fineness, override weight, adjust assumptions and inspect the components. Amounts retain floating-point precision until display.

## Calculations and limits

- Raw INR/g = USD per troy oz × INR per USD × fineness / 31.1034768. Fineness is 0.999, 0.916 or 0.750. Market parity adds illustrative duty on raw value and rupee-per-gram logistics and premium. Weight multiplies the result.
- Customs assessment in INR/g = matching-purity tariff in USD/10g × customs FX / 10. Commercial acquisition uses market conversion. The duty schedule separately specifies each percentage and its basis. Supported bases are assessable value and previously computed BCD. Both BCD and AIDC must be explicit. The pure engine supports verified effective-dated records, while the UI ships with an empty verified schedule. User-entered figures produce illustrative scenarios only. No import IGST or assumed tax credit enters landed cost.
- Benchmark difference = observed minus estimated, divided by estimated for the percentage. An indicative difference can include timing, valuation and tax effects. XAUS indicative FX lacks an observation time. Manual Chennai and shop observations share the entered metadata for their purity. Older records retain unknown bases. Comparing same-session, same-date, same-fineness domestic bullion with matching tax treatment permits a premium or discount label.
- Jewellery net metal = rate × grams, divided by (1 + GST/100) for inclusive inputs. Add net-metal percentage wastage and percentage, fixed or per-gram making charges. Apply illustrative GST once on the subtotal. A blank manual rate uses the tax-exclusive observed benchmark.
- Sensitivity recomputes the complete market scenario. Daily attribution uses two matched final PM dates from the same provider. Spot contribution uses previous FX, currency contribution uses previous gold and the interaction uses both changes. The residual equals the observed change less all modelled contributions. Daily close and FX reference times can differ from the PM publication. Without a verified historical schedule, modelled duty change is zero and the residual includes any unmodelled duty effects.
- The Phase 9 reported duty and example tariff remain research references. These checks use fixtures and do not establish a current statutory rate or validate today's live provider prices.

## Validation

All six Node suites exited successfully on the development checkout.

| Suite | Result |
| --- | --- |
| test-buying.mjs | 8 target tests passed |
| test-intelligence.mjs | News, macro and signal checks passed |
| test-intraday.mjs | 28 checks passed |
| test.mjs with the existing 2.1 diagnostic fixture | Forecast regression passed |
| test-intraday-browser.mjs | Browser, responsive layouts, diagnostic export, settings, backup migration, offline shell and digest passed |
| test-landed-cost.mjs | Calculation, customs boundaries, invalid inputs, tax, sensitivity, attribution, comparison and privacy fixtures passed |

The browser's 14-series, 56-horizon SHA-256 remained `e0439076f7f7bb64aacb61547cc3022ebe06915c10d0f5a7e15b792a493dd383`.

## Files

Application and release files are `js/landed-cost.mjs`, `js/formation-ui.mjs`, `js/app.js`, `css/style.css`, `index.html`, `manifest.json`, `sw.js`, `README.md` and `CHANGELOG.md`. Tests are `tests/test-landed-cost.mjs` and `tests/test-intraday-browser.mjs`. This report records acceptance and rollback.

## Manual acceptance

1. Open Conversion on a narrow screen. Expand details, select 750 and enter 2.75 grams. Refresh and verify both selections persist.
2. Open Customs. Verify the statutory result is unavailable. Select Illustrative, enter a classification, a date interval spanning today, matching tariff and customs FX. Inspect assessment and acquisition separately. Move the interval into the past and confirm rejection.
3. In Jewellery enter ₹103/g inclusive, 2 grams, ₹20 fixed making, 5% wastage and 3% GST. The estimate should be ₹236.90. Set a gold and FX move together and inspect the recalculated market sensitivity.
4. Save a manual rate and compare diagnostic exports with personal data unchecked and checked. Restore a prior backup and verify unknown tax/session fields. Test an offline reload after the updated worker has activated.

## Rollback

Before discarding changes, save any local edits and export the desired application backup. Review the diff against development baseline `a10cd39`. Restore only the Phase 10 tracked-file changes and remove only the three added module/test files and this report. If testing an installed copy locally, unregister its 2.2.0 worker and reload the restored shell online. Local settings and user observations can be retained.
