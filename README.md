# Media Leader Prayer Calendar

Use Node 22.22 or a compatible Node 24 release. Run `npm ci`, `npm run typecheck`, `npm test`, then `npm start`. The app entry is `index.js`. A native development build can be started with `npm run android`.

The app uses Firebase Authentication and the MLPC API. A verified ID token is required for calendar access. Existing users can keep their accounts. New accounts require only email and password. Use `EXPO_PUBLIC_MLPC_API` and `EXPO_PUBLIC_MLPC_SITE` for alternate API and account-page origins. Client configuration defaults to production. Use a separate Firebase configuration or the emulator for testing.

## Android

The managed Expo project generates Android from app.json. Check the previous Play app ID, upload certificate and version code against the original Expo project before a production build. The production EAS profile creates an Android App Bundle and uses remote version increments. Never generate a replacement signing identity for an existing listing without reconciling it first.

Verify the login, reset, verification, date rollover, offline retry, logout and deletion flows on a physical device. Do not publish a local validation build. The new API and account pages must be deployed before rolling out the app.

## Build dependencies

The small local packages in tools adapt the archive and image utilities expected by Expo 54 and Metro to patched dependency versions. Verify template extraction and production bundling when upgrading. Remove these adapters once the upstream CLI and bundler support the new APIs directly.
