# Synvora · Database compatibility

16 December 2026 · **COMPLETE for the tested YugabyteDB Aeon development configuration.** Better Auth and Identity System is pending. Live launch and production capacity remain unverified.

The project owner supplied the live results below. This review independently checked the repository, both migration files, offline Prisma configuration, backend tests and package audits. It did not reconnect to Aeon, run SQL or apply migrations. This decision supersedes the database blocker in the historical Phase 01.1 report.

## Live evidence supplied by the owner

| Check | Verified result |
| --- | --- |
| Connectivity and roles | Aeon connectivity passed. Runtime and migration roles are separate. |
| Runtime TLS negatives | Untrusted CA rejected. Wrong hostname rejected with `ERR_TLS_CERT_ALTNAME_INVALID`. |
| Migration TLS negatives | Untrusted CA rejected. Wrong hostname rejected with Prisma `P1011` and certificate CN mismatch. |
| Relational operations | CRUD, foreign keys, unique constraints and transaction rollback passed. |
| Quotas | Atomic quota checks passed on the test fixture. Production enforcement across tenants and workspaces still needs implementation and race tests. |
| Pool | Saturation, timeout and recovery passed. Runtime default 3, aggregate application maximum 5. |
| Throughput | 12.77 QPS sustained and 23.87 QPS peak in a short burst with pool 5. See [measurement scope](PERFORMANCE-BASELINE.md). |
| Extension | pgvector 0.8.7 available. Installation, vector indexing, authorization and RAG performance are separate checks. |
| Migration history and cleanup | Two Prisma migrations applied. Temporary training tables removed. The only table left in `public` is `_prisma_migrations`. |

## Connection profiles

| Setting | Runtime API / worker | Prisma migration CLI |
| --- | --- | --- |
| Variable and role | `DATABASE_URL` · `synvora_app` | `DIRECT_URL` · `synvora_migrator` |
| Verified URL options | `sslmode=verify-full` | `sslmode=require&sslaccept=strict&sslcert=<encoded_CA_path>` |
| Trust configuration | Set `NODE_EXTRA_CA_CERTS` to the absolute CA path before Node starts. The pg adapter sets `rejectUnauthorized=true` and the DNS server name. | Provide the CA file to the migration process via `sslcert`. Use the actual cluster DNS name. |
| Scope | Least privilege for application data. Keep migration credentials out of the runtime. | Dedicated direct endpoint credentials only for reviewed migrations. No fallback to `DATABASE_URL`. |

Use secret injection and read-only CA files. Never log a connection string. See the [example](../server/.env.example), [Node trust settings](https://nodejs.org/docs/latest-v24.x/api/cli.html#node_extra_ca_certsfile) and [Prisma PostgreSQL settings](https://www.prisma.io/docs/orm/overview/databases/postgresql).

## Independent review of configuration and tests

- [Prisma config](../server/prisma.config.ts) reads only `DIRECT_URL`. It permits offline schema validation when absent. PostgreSQL URLs for remote targets and staging/production loopback require exactly one `sslmode=require`, one `sslaccept=strict` and one nonempty `sslcert`. It rejects `sslrootcert`, `ssl` and `host` overrides on that path. Non-production, non-staging loopback has a local exception. The parser cannot verify role grants, CA contents or the remote handshake.
- [Runtime validation](../server/src/config/env.schema.ts) accepts `require` or omitted mode as well as the documented `verify-full`. [PrismaService](../server/src/infrastructure/database/prisma.service.ts) constructs explicit pg options with strict certificate verification for remote connections. Use the tested profile above. Default connect, idle and SQL timeouts are 5, 10 and 10 seconds. The client query deadline is 10.25 seconds. The process-level pool setting cannot independently enforce a cross-process aggregate.
- [Environment tests](../server/src/config/env.schema.spec.ts) cover invalid URLs, production requirements and pool bounds. [Service tests](../server/src/infrastructure/database/prisma.service.spec.ts) check TLS options, pool lifecycle, transaction deadlines, rollback propagation and shared probe recovery with doubles. They do not exercise the real migration engine or live certificates.
- A separate **19/19** offline import matrix exercised the actual config with synthetic URLs. It accepted the strict profile, missing direct URL with no runtime fallback, and local development. It rejected malformed and non-Postgres inputs, missing/wrong/duplicate mode, missing/loose/duplicate acceptance, missing/empty/duplicate certificate, three conflicting overrides and staging/production loopback without TLS. This was an ad hoc verification. A permanent migration-config regression suite remains a follow-up.

| Local command in the repository root | Result |
| --- | --- |
| `pnpm -C server exec prisma validate` | Valid offline and with a synthetic strict direct URL |
| `pnpm -C server run test` | 52 passed in 8 files |
| `pnpm -C server run test:e2e` | 18 passed in 2 files |
| `pnpm -C server run build` and `pnpm -C server run typecheck` | Both exited 0 |
| `pnpm -C server run lint` | Exit 0, zero warnings and errors |
| `pnpm audit` and `pnpm audit --prod` | Both reported no known vulnerabilities |

## Applied migration files

The local SQL first creates the unique-key probe and then removes it. These SHA-256 digests identify the reviewed local files. Remote checksums were not queried.

| Migration | SHA-256 |
| --- | --- |
| `20261216000100_database_compatibility` | `331FF743C022D05DAA2D33BA6EBFD63D85846FB002370E68E09670C2B5498D3D` |
| `20261216000200_remove_compatibility_probe` | `E885F0D84A0398A504BA0FD3BA277DF28F9768EE94E37524D871B7985B4779E0` |

Preserve both files unchanged. The current schema has no identity models. Review new forward-only migrations for the next phase. Production isolation, retry behavior, cancellation under load, backup restore and [launch acceptance](../stack/37-load-and-chaos-testing.md) require separate evidence.
