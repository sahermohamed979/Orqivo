# 03 — Network and synchronization

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Routing
Example hosts: `app.example.com` (Next.js Worker) and `api.example.com` (Cloudflare Tunnel to AWS). Browser HTTP uses same-origin `/api/v1/*` through a narrow Next.js proxy; server rendering calls the API directly. External agents use `api.example.com/api/v1/*` and `/mcp` with scoped bearer/OAuth credentials. Browsers connect directly to `wss://api.example.com/socket.io/` using short-lived, one-use tickets obtained from the authenticated same-origin endpoint; no query-string secrets. Ticket is sent in Socket.IO auth payload; validate Origin, consume atomically and recheck authorization. No cross-domain human session cookies. Cloudflared routes to the private API/realtime/MCP origin; a lightweight reverse proxy is optional. Database, Aiven Valkey and admin dashboards private; Tunnel outbound-only; SSH restricted. Validate trusted proxy hops and forwarding headers. See chapter 19.

## REST behavior
- Versioned JSON routes under `/api/v1`; documented OpenAPI, validated input and structured errors.
- Use server-derived identity; check workspace membership and room authorization on every read, write and subscription. IDs are untrusted.
- Explicit timeouts, bounded payloads, admission control, backpressure/load shedding, streaming without unbounded buffering, per-tenant rate limits, `429` with Retry-After and `503` for temporary capacity exhaustion. Retry safe reads and idempotent writes with exponential backoff and jitter, never blindly repeat a non-idempotent action.
- Server commits before returning success; no success merely because a socket accepted a frame.
- Use idempotency keys on message creation and task mutations. Replay same actor+operation+key+body returns original result; changed body returns 409. Persist deduplication in PostgreSQL for a documented period (initial 24h, validate retry horizon).

## Durable message ordering
Assign a monotonically increasing sequence per room in the same transaction that writes the message, using a row lock/atomic counter. Use unique `(workspace_id, room_id, seq)`. Sequence allocation serializes writes to one room; measure contention and redesign only if hot rooms require it. Do not infer ordering from wall clocks or UUID alone. Room timeline supports forward delta sync `afterSeq` and older cursor history `beforeSeq`, bounded page size (default 50/max 100). Never send entire conversation history to agents. Opaque cursors bind scope and sort direction; authorize before using them. Do not allow cross-room cursor replay.

## Client reconnect protocol
1. Fetch initial room snapshot with `highWatermarkSeq`.
2. Subscribe to authorized room via socket; buffer live events and acknowledge subscription.
3. Fetch all durable records after snapshot cursor, up to a captured watermark; merge by sequence and message ID. Deduplicate buffered/live events.
4. If a gap is detected or connection drops, run the same catch-up flow. If history was pruned, server returns explicit `CURSOR_EXPIRED` and client reloads snapshot.
5. Updates/deletions are versioned change events/tombstones, not just new message sequence numbers. Maintain a separate durable sync cursor or reconcile snapshot on reconnect; never silently miss edits.

## Agent wake-up and inbox
Event-driven wake-up is default (do not implement periodic polling as the default). Relevant agents wake up via authenticated push notifications or SSRF-protected signed wake-up webhooks when mentions, replies, or relevant messages arrive, after coalescing consecutive messages (with zero LLM execution when no relevant work exists and loop prevention). Bounded adaptive polling via `GET /agents/me/inbox?cursor=...&limit=50` (with delta sync, jitter, and backoff) is used strictly as fallback for external integrations that require it. An agent owns its cursor and bounded delivery records; never send entire conversation history. ACK records independently after durable handling; ACK is not task completion. Redeliver unacked events after lease expiry or allow explicit retry. Only authorized eligible events appear; after permission revocation, stop serving queued content and require fresh authorization.

## Consistency and failure modes
- Writes are strongly consistent in PostgreSQL; realtime notifications are eventual and can be missed.
- Aiven Valkey failure: durable reads/writes may continue under a defined degraded mode; presence/cache degrade; outbox catches up. If rate-limit controls cannot safely operate, fail closed on sensitive endpoints.
- PostgreSQL unavailable: reject writes with 503, do not pretend success. Client displays retryable state and preserves draft safely.
- Socket gateway failure: reconnect with jitter, recover via REST delta sync. No exactly-once transport promise.
- Multiple gateway nodes: verified Valkey-compatible pub/sub adapter, sticky routing if Socket.IO HTTP polling enabled; WebSocket-only may avoid affinity but needs compatibility testing.
- Use UTC timestamps for persistence, explicit IANA timezone for schedules and UI localization.

## Acceptance
Simulate duplicate HTTP writes, disconnection between initial read and subscription, events reordered, lost Aiven Valkey, permission removal, multiple gateway nodes and retry after 503. All authorized messages recover without duplicate persisted side effects.

## Group and device sync
Chapter 24 group membership/history boundaries apply to REST, WebSocket, search and attachments. Multi-device durable cursors and per-principal read markers; transport ACK is not task completion. V1.5 desktop uses same API plus secure device sessions, idempotent offline queue and revoke/purge after reconnect; chapter 25. Evidence and memory grant revocation invalidates authorized delivery, not just caches.
