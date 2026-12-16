# Synvora · Performance baseline

Updated 16 December 2026 · Development database and local HTTP measurements. **Production capacity remains unproven.**

## YugabyteDB Aeon · development

The project owner supplied these live database results. This documentation review did not rerun the workload. [Database compatibility](DATABASE-COMPATIBILITY.md) passed, including pool saturation, timeout and recovery.

| Profile | Measured database throughput | Pool |
| --- | ---: | --- |
| Sustained | 12.77 QPS | Test setting unspecified |
| Short burst peak | 23.87 QPS | 5 |

The runtime pool defaults to 3. The aggregate application ceiling remains 5 across API processes, workers and other application clients. The burst setting consumed that entire budget. Query mix, sustained duration, client count and latency percentiles were not supplied. QPS cannot establish authenticated user capacity or be added to the HTTP rates below.

## Live application acceptance · pending

- Sustain at least **100 authenticated active concurrent users for 30 minutes** on a representative mix of reads, writes, chat, realtime delivery and event-driven agent orchestration. Exclude guests, demo visitors, idle sockets and agents from the human count.
- Run a **separate spike of 100 simultaneous requests**. Record successes, intentional 429/503 responses, retry hints, unexpected failures and recovery separately. Keep existing admission limits.
- Require ordinary API p95 **below 500 ms**, unexpected errors **below 1%**, zero data loss and zero tenant isolation violations. Verify the Free tenant cap of two agents total across BYOA, BYOK and all workspaces under concurrent registrations.
- **250 users** is a growth target. Follow [chapter 37](../stack/37-load-and-chaos-testing.md) before considering any increase.

The following Windows and Docker results are historical local measurements from 15 December 2026 without a live database.

## Docker Desktop · AMD64

**VERIFIED** for the plans route on loopback under the checked-in 1.5 CPU, 600 MiB API cap. Run `node server/scripts/check-container.mjs amd64 synvora-verify:p011-amd64-v2 load` after the [image build](PHASE-01.1-HARDENING.md). The built production image ran in test mode without database work. Logs were enabled. The generator sends five parallel GETs to `/api/v1/plans` on each tick and reads the response body. Results include Docker Desktop port forwarding and client scheduling.

| Requested rate | Responses | Seconds | Actual/s | p50 ms | p95 ms | p99 ms | Mean CPU (% of 1.5) | Peak MiB |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 25 | 1,500 × 200 | 60.00 | 25.00 | 4.97 | 9.07 | 12.01 | 3.87 | 156.89 |
| 50 | 3,000 × 200 | 60.01 | 49.99 | 4.12 | 6.52 | 8.45 | 4.83 | 160.47 |

There were zero unexpected errors. The cgroup peak was 26.75% of the API limit. End samples were 131.83 and 135.79 MiB. CPU is the change in cgroup v2 usage divided by elapsed time and 1.5 CPUs. Samples include the short Node measurement helper and health probes. The memory peak is cumulative for the container. Neither a two-minute measurement nor a cacheable in-memory catalog represents a mixed chat, model, worker or database workload. Local scans also ran during testing.

After refill, four consecutive waves of 20 requests produced 53 successes and 27 HTTP 429 responses. Every rejection included a positive Retry-After. The token bucket refills during the burst, so more than 50 successes across the whole burst is possible. Liveness remained available. A subsequent plans request returned 200 after 1.25 seconds. Shutdown exited 0 without OOM or restart.

The first paced run delivered 24.67/s and 46.03/s with p95 of 10.28 and 8.48 ms. Repeated per-batch timer rounding accumulated on Windows. The final run above used a monotonic schedule with bounded drift and no queued catch-up batches. No server limit changed. A separate Windows rerun of the minute test below produced 1,200 responses in 61.23 s, p95 5.09 ms, with zero remaining permits in use. Post-GC heap moved from 35.66 to 36.04 MiB.

## Windows process baseline

Build the server, run `pnpm -C server run test:e2e`, then run `pnpm -C server exec node --expose-gc scripts/check-load.mjs --minute`. The script binds an ephemeral loopback port, disables telemetry and database configuration, warms up the plans endpoint and sends five parallel requests every 250 ms for 240 batches. It does not replay missed intervals. Measurements include reading each HTTP response body. Client and server share the Node process. Explicit GC precedes the five memory snapshots.

| Local run | Responses | Time | Throughput | p50 | p95 | p99 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Short run with concurrent tooling | 200 | 10.01 s | 19.99/s | 3.61 ms | 5.55 ms | 578.59 ms |
| Separate short run | 200 | 10.00 s | 19.99/s | 3.72 ms | 5.25 ms | 8.35 ms |
| Sustained run | 1,200 | 61.31 s | 19.57/s | 3.02 ms | 4.66 ms | 6.98 ms |

All measured requests returned 200. The intentionally rejected overload request and warm-up are separate. The short-run outlier coincided with other local work. Its cause is unconfirmed. The minute run used the revised schedule that avoids catch-up bursts.

```text
PASS: 25 held essential permits, excess HTTP 503, all released
{"requests":1200,"seconds":61.31,"rps":19.57,"p50Ms":3.02,"p95Ms":4.66,"p99Ms":6.98,"inFlight":0,"activeRateLimitKeys":26,"samples":[{"heapMiB":35.68,"rssMiB":131.43},{"heapMiB":36.93,"rssMiB":155.29},{"heapMiB":37.25,"rssMiB":103.46},{"heapMiB":37.35,"rssMiB":117.31},{"heapMiB":36.05,"rssMiB":130.34}]}
```

Post-GC heap increased 0.37 MiB between the first and last sample. Peak sampled RSS was 155.29 MiB. The process returned to zero in-flight requests. The 26 limiter keys are the 25 synthetic clients and loopback. A minute of sampling cannot rule out a long-term leak. Idle key expiry, maximum key count and rejection on saturation are separately unit tested.

## Enforcement evidence

| Requirement | Status | Evidence |
| --- | --- | --- |
| 50 HTTP requests/s | VERIFIED | Shared bucket capacity 50 with a refill rate of 50 tokens/s, plus a per-address bucket. At a fixed clock the first 50 sequential requests from distinct IPs passed. Request 51 got HTTP 429 and a one-second Retry-After. After advancing one second, the request succeeded. The bucket permits an initial burst and then refills continuously. |
| 25 in-flight HTTP | VERIFIED | Held 25 essential permits in the real service, observed 503 for the next HTTP request and released all 25. This directly tests the semaphore. Actual simultaneous HTTP requests were also tested with an intentionally smaller one-slot budget. Pressure can shed standard requests earlier. |
| Termination paths | VERIFIED | A successful POST, malformed request, thrown error, real TCP client abort and a one-second test deadline all released capacity. The cancellable handler recorded exactly one abort per canceled request. A deadline returned 503 with a retry hint. A subsequent request succeeded. |
| Health checks | VERIFIED | Separate two-token budgets per probe with two tokens/s refill and a dedicated socket-loopback liveness bucket. Liveness stayed available with a saturated API and during drain. Draining readiness returned 503 without starting a probe. A stalled database probe shared one underlying query across 32 callers. |
| Background execution ceiling | VERIFIED | For 100 concurrent reservation attempts across workspaces, two were accepted and 98 rejected. Failed settlement, duplicate refund and release paths preserve the shared cap. Free, Pro and Business catalog versions remain unchanged. No executing job worker exists yet. |
| Body, time and pool bounds | VERIFIED | Defaults are 1 MiB, 15 seconds, and a 3-connection API pool capped at 5. A separate Fastify injection accepted 1,048,576 bytes with HTTP 200 and rejected 1,048,577 bytes with 413. The regular test suite also uses a reduced limit. Pool behavior was checked against driver configuration and doubles. |

All future handlers must pass the request abort signal to cooperative I/O. Unsubscribing cannot stop arbitrary synchronous CPU work or cancel a database operation by itself. Database statement and query timeouts bound that independent work. No capacity was raised.

## Remaining gates

- **BLOCKED** · Measure the real EC2 host and provider budgets, TLS, pool wait time, mixed chat, sockets, outbox, worker load, memory plateau and recovery against approved staging resources.
- **DEFERRED** · Multi-hour soak, representative tenant contention and sustained production SLOs require real workloads. No estimate of concurrent users, cost or high availability is justified by this endpoint.
