# Cost caps & blast-radius guardrails (Phase F)

Product quotas that limit spend amplification. **Not** a full FinOps / cloud-budget system.

## Already enforced

| Guardrail | Soft/hard | Where |
|-----------|-----------|--------|
| Free file count (per kind) | Hard | `planLimits.js` |
| Storage quota by plan | Hard | `userStorage.js` |
| Deploy rate (free/pro/team per 24h) | Hard | `deployLimits.js` |
| Feature gates (AI, external deploy, …) | Hard | `planFeatures.js` |
| Magic-link / community / admin rate limits | Soft | `rateLimitStore` + routes |
| **AI requests / user / window** | Soft | `AI_RATE_MAX` (default 60/hour) on `/ai/messages` |
| Job queue isolation | Soft | Phase D workers (PDF/deploy off API loop) |

Snapshot on `GET /ready` → `cost_caps`.

## Env knobs

```
AI_RATE_MAX=60
AI_RATE_WINDOW_MS=3600000
MAGIC_RATE_LIMIT_MAX=5
MAGIC_RATE_LIMIT_WINDOW_MS=900000
# deploy_limits via platform settings / deployLimits defaults
```

## Explicitly not capped yet

| Gap | Risk | Suggested later |
|-----|------|-----------------|
| AI $/token budget | Provider bill spike | Meter Anthropic usage + daily $ soft stop |
| Object storage $ / egress | Upload abuse | CDN + per-plan bandwidth |
| Worker CPU-hours | PDF/deploy flood | Per-user job concurrency + queue priority |
| Global org spend ceiling | Account-level runaway | Billing alerts / Stripe meters |

## Principle

Raise caps only with **load-test evidence** (`docs/LOAD_TEST.md`). Prefer soft 429s over silent spend.
