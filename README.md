# NOVA SOCIAL

A premium social platform built with React, Vite, Capacitor and Supabase.

## Current experience

- Home feed with photo posts, likes and comments.
- Full-screen vertical Reels with scroll snapping, automatic playback and off-screen pause.
- NOVA Camera Studio with an in-app preview, photo/video capture, camera switching and live visual filters.
- Chat with private real-time conversations, photo/video attachments, 24-hour text statuses, communities and group conversations.
- One-to-one WebRTC voice and video calls with incoming-call prompts, accept/decline, mute, camera toggle and hang-up.
- Realtime feed and Reels refreshes when new posts or videos are published.
- Profile editing, biography and private-account preference.
- Pearl-glass floating mobile navigation and responsive layouts.
- NOVA AI remains marked as Coming Soon.

## Calling and network configuration

NOVA uses WebRTC peer-to-peer calling with public STUN discovery. For dependable calls across mobile carriers, restrictive Wi-Fi and symmetric NAT, configure a TURN relay in the build environment using `VITE_TURN_URL`, `VITE_TURN_USERNAME`, and `VITE_TURN_CREDENTIAL`. Without TURN, some network combinations may fail to connect even when signalling works. Never commit private TURN credentials to the repository.

## Android build

The `Build NOVA SOCIAL Android APK` GitHub Actions workflow runs `npm run build`, packages the web app with Capacitor Android, and uploads `nova-social-debug-apk` as a workflow artifact.

## Camera note

NOVA Camera uses the browser camera stream API to render its own camera screen inside the app. It does not launch the phone's separate camera application. Camera access must be granted to NOVA on the device.

## Backend

Supabase provides authentication, profiles, posts, Reels, private messages, statuses, communities and group messages. Database tables use row-level security.

## Startup and security

- Animated NOVA SOCIALS logo splash while the app restores its Supabase session.
- Existing sessions continue into the app; signed-out users see sign-in or account creation.
- Optional native biometric app lock for Android installations, using the phone's enrolled biometric or secure device credential. The app does not store fingerprint data or device unlock credentials.
- Instagram-inspired dark feed styling with story rings and cleaner post presentation.
- Supabase foreign-key indexes added for social, Reels, notifications and group-chat relationships.
