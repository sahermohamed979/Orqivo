# 04 — Private files and attachments

> V2.2 scope: `10-implementation-plan.md`, `31-active-architecture-contract.md` and `rules/19-version-and-byoa.md` override older milestones or provider defaults. Only the explicitly promoted C4 subscription lifecycle and sandbox billing are active; other Close Version features remain locked. Chapters 31, 10 and 33–44 define current scope.


## Design
Attachments are private by default. Define a `StoragePort` (`createUpload`, `stat`, `createDownload`, `delete`) and provider adapter. Use private Cloudflare R2 Standard with S3-compatible adapter; local emulator only for development. Optional independent backup provider after cost gate. Verify R2 allowance, API features, CORS, operation pricing and presigned URL behavior. No permanent data in app container filesystems. Local volume adapter acceptable for development only .

## Upload lifecycle
1. Authenticated principal requests upload intent (workspace/room, name, declared media type, size, optional checksum).
2. API checks membership, quota and allowed type, creates attachment row `PENDING` and unpredictable server-selected key `tenant/<id>/attachments/<uuid>`; issues short-lived upload authorization (proposed 5 min) for direct private R2 upload, or streams through bounded API without unbounded buffering if fallback delivery is required.
3. Client uploads directly; do not expose permanent credentials. Enforce size in signed policy where supported, and verify actual size server-side regardless.
4. Complete intent idempotently; server checks key, metadata, actual size, content type/signature and checksum where supported. Queue malware/content scan; state `QUARANTINED` until pass.
5. `READY` only after verification; attach to authorized message/task. Reject unsafe files, clean abandoned uploads and release quotas.
6. Download route verifies current tenant/room membership, issues short-lived signed GET or streams authorized bytes without unbounded buffering; use safe filename, attachment disposition and `nosniff`. Signed URLs are bearer capabilities and may remain valid until expiry; use proxy streaming if immediate revocation is needed.

## Starting limits (proposals)
10 MiB per document; 2 MiB per image before upload (target 150–300 KiB optimized); 3 attachments/message; Free workspace storage quota 50 MiB; other plan limits per chapter 33; global R2 cap 8 GB including reservations and backup headroom; allowed PDF, PNG/JPEG/WebP, text and common office files after scanning. Do not allow executable files, active HTML or unsanitized SVG inline. Reject archive bombs; no recursive extraction by default. Avoid server-side fetch of arbitrary attachment URLs (SSRF). Preview services must run with low privilege and bounded resources. If scanning unavailable on Free tier, restrict uploads to a safe subset and keep unverified files unavailable; do not claim malware-free status.

## Data lifecycle
Attachment record includes id, workspace, room, uploader, object key, original filename, size, digest, media type, state, created/deleted timestamps. No public ACL. Track references; deleting one message must not remove objects still referenced elsewhere. Mark tombstone and enqueue deletion; reconcile storage with DB and expire orphan objects. Retention/deletion and backup expiry documented in product privacy policy. Encrypted transit and storage; keys managed outside repo.

## Acceptance
Cross-tenant URL request fails; unauthorized complete fails; content-type spoof rejected; oversized object removed; signed URL expires; duplicate completion harmless; deleted room cannot create fresh download; scan failure blocks access. Restore sample objects plus metadata and verify checksum.

## Memory evidence and desktop downloads
Knowledge source revisions and citations respect recipient grants; no private evidence leaked via signed URL or preview. Desktop downloads user-authorized only, safe filenames and type validation; local copies outside cache cannot be remotely erased. Installer/update artifacts separate public release bucket or GitHub Releases, verified signatures; private R2 data stays private. No automatic voice transcription without consent and approved provider.
