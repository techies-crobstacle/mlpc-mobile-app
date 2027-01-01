# Media Leader Prayer Calendar

Use Node 22.22 or a compatible Node 24 release. Run `npm ci`, `npm run typecheck`, `npm test`, then `npm start`. The app entry is `index.js`. A native development build can be started with `npm run android`.

The app uses Firebase Authentication and the MLPC API. A verified ID token is required for calendar access. Existing users can keep their accounts. Members can use Google or a verified email and password. Name and country are optional. Use `EXPO_PUBLIC_MLPC_API` and `EXPO_PUBLIC_MLPC_SITE` for alternate API and account-page origins. Client configuration defaults to production. Use a separate Firebase configuration or the emulator for testing.

## Android

Expo generates the Android project from app.config.js and app.json. Supply the production Firebase Android config as the EAS file variable `GOOGLE_SERVICES_JSON` or an untracked `google-services.json` at the project root. Use the config for `com.mlpc.app`. The public web OAuth client belongs to the same Firebase project. Register the Android signing certificate in Firebase for each distributor. Recheck Play app signing after any rotation. Use a native build to test Google sign-in and notifications.

Daily prayer is scheduled on the device. A separate opt-in registers the FCM device token with the authenticated API for announcements. Verify permissions, registration, cancellation, token cleanup and sign-out before release. Test sends belong in an isolated environment with consenting test devices. The server switch for real announcement dispatch is `MLPC_ENABLE_ANNOUNCEMENTS`.

Leave `EXPO_PUBLIC_MLPC_GIVING_PREVIEW` unset for store builds. Setting it to `true` shows a review tab. Only the local demo server running with both Firebase emulators can simulate gifts. This code has no production payment processor.

## Daily use and local data

A first-use guide explains Today, Journal and Reminders. Open Profile to replay it or change the reading size. Android text scaling remains available. Giving appears under Profile only when the preview flag is set.

The authenticated calendar saves this local date’s entries in account-scoped storage. It downloads photos to the app cache for offline use. The operating system can reclaim photos. The app checks for fresh entries on opening Today, skips previous dates, honours successful empty responses and discards the copy on access denial or sign-out. There is no guest route.

Journal notes and favourite profiles use Android SecureStore with an account-scoped index. Signing out retains the journal for the same account. In-app deletion removes local data on that device. Entries are not synced to a server or included in shared prayers. The web test adapter keeps notes only in memory. Never log notes, device tokens or signed photo URLs.

Daily, weekday and weekend triggers use local device time. Android can batch inexact alarms. Verify a background reminder and a push targeted at an opted-in test phone, then remove the registration and restore permissions. Check alarm cancellation and opt-out separately. Never test by broadcasting to the subscriber list.

## Release checks

Check the previous Play app ID, upload certificate and version code against the original Expo project before a production build. The production EAS profile creates an Android App Bundle and uses remote version increments. Never generate a replacement signing identity for an existing listing without reconciling it first.

Verify the login, reset, verification, date rollover, offline retry, logout and deletion flows on a physical device. Do not publish a local validation build. The new API and account pages must be deployed before rolling out the app.

## Build dependencies

The small local packages in tools adapt the archive and image utilities expected by Expo 54 and Metro to patched dependency versions. Verify template extraction and production bundling when upgrading. Remove these adapters once the upstream CLI and bundler support the new APIs directly.
