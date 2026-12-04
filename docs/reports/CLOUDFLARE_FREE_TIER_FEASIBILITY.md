# Cloudflare Free feasibility · 4 December 2026

**Decision:** plausible for one account and a few devices under conservative caps. The figures below are a design budget, not a measured Worker benchmark or a promise of ₹0 operation. Provider licensing and the 10 ms CPU budget are more significant constraints than the number of scheduler invocations. No resources were created, no secrets supplied and no Worker or push delivery was executed.

| Resource | Documented Free allowance | Design consequence |
|---|---|---|
| Workers | 100,000 requests/day, 10 ms CPU per invocation, 128 MB, 50 external subrequests per invocation, 6 simultaneous outgoing connections, 5 Cron Triggers per account. Free Cron also has 10 ms CPU. | One UTC trigger every five minutes; gate locally by IST and source due time. The other four triggers remain available. Limit concurrency to two. Bound redirects, payload size and external requests. [Limits](https://developers.cloudflare.com/workers/platform/limits/) · [Cron](https://developers.cloudflare.com/workers/configuration/cron-triggers/) |
| Workers KV | 100k reads/day, 1k writes/day, max one write/second to one key, 1 GB/account. Deletes/lists also have free quotas. | Cache latest small snapshot; batch only changes. KV eventual consistency is unsuitable for a strict per-device uniqueness guarantee. [Limits](https://developers.cloudflare.com/kv/platform/limits/) · [Pricing](https://developers.cloudflare.com/kv/platform/pricing/) |
| D1 | 5M rows read/day, 100k rows written/day, 5 GB total. Index updates count toward writes. | Index observation keys, due subscriptions and dedup keys; enforce retention, never scan full history each tick. One small database would suffice. [Pricing](https://developers.cloudflare.com/d1/platform/pricing/) |
| Durable Objects | Free supports SQLite-backed objects; 100k requests/day and 13k GB-seconds/day. SQLite tier has row and storage limits; legacy KV-backed namespaces are not a Free option. | Optional if strict serialization needed; D1 uniqueness may suffice alone. Avoid long-lived active objects. [DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) |
| Secrets / Web Push | Secret bindings, HTTPS fetch and Web Crypto primitives support the design. VAPID ES256 signs the token; encrypted payloads additionally require ECDH, HKDF and AES-GCM. | Keep private VAPID key and subscription material backend-only; public application-server key may be distributed. Feature-detect HTTPS Service Worker/PushManager, require user gesture. Test Android permission, expiry and actual push-service compatibility later. [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/) · [Web Crypto](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/) · [VAPID](https://www.rfc-editor.org/rfc/rfc8292) · [Payload encryption](https://www.rfc-editor.org/rfc/rfc8291) |

## Worked one-account budget

Assume three devices. One scheduler wakes **288 times/day**, including idle gates. A normal weekday with 12 active hours at 15-minute intervals has 48 active market polls; overnight 12 hours at 30–60 minutes adds 12–24. A two-hour event window at five minutes replaces eight ordinary ticks with 24, adding 16. Total due market checks **76–88/day** on an event day. A 24-hour weekend polled every one to three hours needs **8–24** checks. These are monitoring windows, not a claim that any exchange is open or a provider publishes on that cadence.

| Source group | Example upper-bound event weekday requests |
|---|---:|
| One indicative spot source on all due ticks; backup only on failure, maximum 8 fallback attempts | 88 + 8 |
| Dharun per purity once per two hours across 12h; Snapdata Indian snapshot hourly in that window | 18 + 12 |
| Frankfurter daily after expected publication, one later check; Treasury nominal/real daily | 2 + 2 |
| Scheduled official event feed during 2h event window; Fed/RBI status otherwise every two hours in 12h | 24 + 12 |
| GDELT 3 topics every two hours during 12h, serialized across invocations or spaced; maximum 3 deferred retries | 18 + 3 |
| Daily XAU Daily snapshot twice; DXY hourly for 12h; history once; no MCX/Chennai fetch without rights | 2 + 12 + 1 |
| **Total before pushes** | **202** |

Maximum 8 relevant alerts/day × 3 devices = 24 deliveries; allow at most one deferred retry/device/alert = 48 external attempts. Total **≤250 external requests/day** under this illustrative mix. For a quiet weekend, use one spot call per due check, four combined feed checks, three topic checks and up to six push attempts: **21–37 external requests/day** under those assumptions. Incoming dashboard access is additional; at 3 devices × 20 opens/day, budget 60 small reads/day. Enforce **≤16 external calls per invocation**, including redirects/retries; spread coincident due jobs across ticks. The per-invocation cap matters even at low daily totals.

Budget three KV reads per wake plus 60 client reads = **924 reads/day**; at most one changed-summary write per wake = **288 writes/day**. If using D1 instead, illustrative 20 scanned rows/tick + 60 × 3 client rows ≈ **5,940 reads/day**. Budget four indexed observation writes per due tick × 88 × 2 row/index cost plus 48 delivery/status rows × 2 ≈ **800 rows/day**; actual query metadata must confirm. At 100 compact 1 KiB records/day, one year is about 36 MiB before indexing. Set finite retention for diagnostics and never persist entire multiyear history per poll.

**Feasibility gate:** measure parse, signature, encryption, filtering and SQL serialization CPU for worst-case payloads on the target runtime. HTTP wait time differs from CPU. Skip historical model retraining in Cron. On near-limit, defer work, keep last-known-good data labelled with age, and suppress stale alerts. Respect provider-specific Retry-After, expire 404/410 subscriptions, deduplicate in storage, bound history, and never log endpoint URLs/keys. Stop on free-tier exhaustion. No automatic upgrade or paid retry. The listed limits and eligibility must be rechecked before provisioning; other Workers on the account share quotas.
