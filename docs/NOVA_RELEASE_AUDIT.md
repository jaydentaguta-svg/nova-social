# NOVA SOCIAL — Release audit and build plan

Audit date: 2026-12-23  
Repository: `jaydentaguta-svg/nova-social`  
Audited branch: `main`  
Working branch: `release/nova-v1-hardening`

## Current verified baseline

- React 19 + Vite 6 + Capacitor 7 Android shell; Supabase JS 2.89.
- Main UI and feature logic currently live in a single `src/App.jsx` (~63 KB) and a large global stylesheet (`src/style.css`).
- Implemented UI/data paths include auth, profiles, photo posts, likes, comments, saves, follows, Reels, Reel likes/comments/reposts/saves, private 1:1 messages, image attachments, 24-hour text statuses, communities/group messages, camera capture, and optional biometric lock.
- Android GitHub Actions run #50 completed successfully for commit `92bfd2471555999c020da90750f667b76e6c6e15`. A `nova-social-debug-apk` artifact exists (6,152,264 bytes, expires 2027-01-06). This verifies packaging only, not end-to-end app behaviour.
- Supabase project `NOVA SOCIALS` is active and uses Postgres 17. All inspected public tables have RLS enabled.
- Storage buckets: `nova-media` public, image-only, 10 MiB limit; `nova-reels` public, video-only, 100 MiB limit; `nova-chat` private, image-only, 10 MiB limit. Chat upload/read policies are scoped to sender/recipient folders.
- **Important privacy gap:** `posts` supports `followers` and `private` visibility, but post images are uploaded to the public `nova-media` bucket and saved as public URLs. Row-level security can hide the post row, but a copied public media URL remains directly accessible. This must be corrected before private-account/media privacy is advertised.
- Current Supabase advisors: leaked-password protection is disabled (warning); one unindexed FK exists on `post_saves.user_id`; multiple indexes are currently unused. Do not delete unused indexes until real query usage and workload justify it.
- The repository tree currently contains no checked-in Supabase migration history. The live database therefore needs a reproducible schema/migration baseline before future production changes.
- The app has no visible automated unit/component/E2E test suite in the repository. A successful Android build is not a functional test.

## Product direction

Keep NOVA's own visual identity and interaction model. Borrow proven patterns, not proprietary code or brand assets:

- Instagram: photo/carousel publishing, Stories, creator profiles, polished media composition.
- TikTok: full-screen vertical discovery, reliable playback, creator attribution, feedback signals.
- Facebook: groups/communities, events and local-interest spaces.
- X: fast text-first posts, threads, reposts, topic discovery and public conversation.
- WhatsApp: private conversations, groups, attachment handling, delivery/read state and clear privacy controls.

## Release blockers — fix before public launch

1. Security and trust
   - Enable leaked-password protection in Supabase Auth.
   - Review every RLS policy with positive and negative tests, especially private-account visibility, group membership, message access, notification access and profile fields.
   - Add report, block, mute, content removal, moderator workflow, rate limits and abuse/spam controls.
   - Add account deletion and data export; document retention and privacy behaviour.
   - Publish Terms, Privacy Policy, Community Guidelines, age requirements and contact/reporting routes.
   - Clearly disclose that current private messages are not end-to-end encrypted unless and until a real E2EE design is implemented and independently reviewed.

2. Reliability and core experience
   - Add deterministic tests for auth/session restore, Android back navigation, feed, media upload, comments, likes, follows, Reels, chat and permissions.
   - Add offline/slow-network states, retry handling, upload progress, cancellation, empty/error states and pagination.
   - Verify every media upload type/size against the bucket's MIME and size limits; add compression, thumbnails, metadata stripping and cleanup of orphaned objects.
   - Replace fixed first-page limits with cursor pagination and avoid fetching every related row for every feed item.
   - Implement a notification centre and real push notifications only after the event model and user controls are correct.
   - Validate camera and microphone permission flows on physical Android devices, including denial and retry paths.

3. Maintainability and delivery
   - Split the single App component into feature modules (auth, feed, composer, reels, messaging, profile, settings, moderation) without changing working UX unnecessarily.
   - Add typed data contracts or generated Supabase types, schema migrations, a lockfile and reproducible CI.
   - Add lint, unit, integration, browser and Android build gates. Keep debug APKs for testing; create signed release builds only with protected signing secrets.
   - Add crash/error monitoring, structured logs, backups/restore rehearsal, performance budgets and load tests before marketing a large launch.

## Features to add in priority order

### P0 — required for a trustworthy launch
- Settings & privacy centre: account visibility, blocked users, muted content, sessions, notification controls, data export/delete.
- Report/block/mute and moderation queue with audit trail.
- Notification inbox with unread state and user controls.
- Follow graph and feed rules that honour private accounts consistently.
- Reliable photo/video composer with progress, retry, compression, thumbnails and clear upload limits.
- Search for people, posts, hashtags/topics and communities.
- Chat delivery/read states, conversation controls and attachment expiry/cleanup.

### P1 — differentiating social features
- Story media (photo/video) with 24-hour expiry, viewer list and highlights.
- Multi-photo carousel posts.
- Text posts and threaded replies.
- Polls, bookmarks/collections and share links.
- Creator tools: profile insights, post analytics and pinned posts.
- Community discovery, roles, join requests and moderation.

### P2 — only after the foundation is stable
- Audio/video calling, live broadcasts, advanced video editor/effects, recommendations trained on meaningful signals, creator monetization and marketplace features.
- NOVA AI remains clearly labelled Coming Soon until a safe, real backend implementation exists.

## Design and performance rules

- Keep the existing dark premium NOVA identity and centered glass navigation; improve hierarchy, touch targets, accessibility, motion restraint and loading feedback.
- Do not inflate the APK just to hit a size target. A 300 MB download is not a quality signal. Keep the install lean and fetch media/features on demand.
- Use adaptive image sizes, lazy loading, short video previews, adaptive streaming/transcoding where available, CDN delivery, cache policies and cursor pagination.
- Do not add costly infrastructure or paid services without a clear need and an explicit budget decision.

## Definition of done

A feature is complete only when its UI, database/storage rules, error handling, privacy behaviour, automated tests and physical Android test are all verified. A green build alone is insufficient.

A public release is ready only after the release blockers are closed, a signed release build is produced, privacy/legal documents are published, a moderation contact path works, and backups/monitoring are confirmed.
