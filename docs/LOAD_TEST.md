# Load-test ramp (Phase F)

**Honest scope:** this document + `scripts/load-smoke-phase-f.js` are the **measurement foundation**.  
They do **not** claim more supports 100,000 concurrent users until a gate at that tier passes.

## Concurrent user definition

Authenticated session with a project open **or** successful sync / WS activity in the last 60s  
(see `docs/ARCHITECTURE_100K.md` §17).

## Local smoke (runnable now)

```bash
npm run server
# optional for save scenario:
# more_AUTH_DISABLED=1 on the server

npm run test:load-smoke
# or:
LOAD_VUS=8 LOAD_SECONDS=15 node scripts/load-smoke-phase-f.js
```

Env:

| Var | Default | Meaning |
|-----|---------|---------|
| `LOAD_BASE_URL` | `http://127.0.0.1:3001` | Target |
| `LOAD_VUS` | `6` | Concurrent workers |
| `LOAD_SECONDS` | `12` | Duration |
| `LOAD_TOKEN` | — | JWT for saves |
| `LOAD_FILE_ID` | — | File to PUT |
| `LOAD_SKIP_SAVE` | — | `1` = health-only |

Smoke **pass** (local gate): health/ready errors = 0; save p95 &lt; 5s if exercised; overall error rate &lt; 5%.

## Ramp ladder (manual / staging)

| Gate | Target concurrent (approx) | Focus | Halt if |
|------|----------------------------|--------|---------|
| Smoke | ~10–50 | Script green | Smoke FAIL |
| G1 | 1,000 | Save + health | p95 save &gt; 2s or errors &gt; 0.1% |
| G2 | 10,000 | + assets, pool | pool wait / 5xx spike |
| G3 | 25,000 | + WS sticky / Redis bus | missed WS events |
| G4 | 50,000 | + workers | job queue depth unbounded |
| G5 | 75,000 | soak 30–60m | memory leak / restart loop |
| G6 | 100,000 | full mix | any silent data loss |

Record at each gate: `/ready` (saves p50/p95, jobs, ws), API error %, kill-one-API recovery.

Optional later: k6 scripts with arrival rates — not required for Phase F landing.

## Success checklist

- [x] Node load smoke harness exists
- [x] `/ready` exposes save percentiles + cost cap snapshot
- [ ] Staging G1 recorded (1k)
- [ ] … through G6 only when justified by product need
- [ ] **Never** market “100k concurrent” without G6 soak pass

## Related

- Cost / blast-radius caps: [`COST_CAPS.md`](COST_CAPS.md)
- Architecture capacity table: `ARCHITECTURE_100K.md` §19
