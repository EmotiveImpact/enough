# Bugs and fixes

Bugs found while running the app in Expo Go from the dev server (`npx expo start --lan`, log in `.tmp/expo.log`) and in the CI screenshots.

## 1. Bundle failed: cannot resolve `@/components/Menu`

- **Error:** `Unable to resolve module @/components/Menu from src/app/_layout.tsx: @/components/Menu could not be found within the project`. It appeared six times, then the bundle built again.
- **Cause:** the phone asked for a bundle while the C3 port was half done. `Menu.tsx` had already been renamed to `You.tsx`, but `_layout.tsx` still imported `MenuProvider` from it.
- **Fix:** `_layout.tsx` no longer uses the side menu. It renders the Stack and the new `TabBar`. No file imports `@/components/Menu` now (checked with grep). `tsc --noEmit` is clean, and the iOS bundle builds (HTTP 200, 1479 modules).
- **Commit:** ce7c04a

## 2. Expo Go: `Cannot find native module 'ExpoAsset'`, then `"main" has not been registered`

- **Error:**
  - `Unhandled JS Exception: [runtime not ready]: Error: Cannot find native module 'ExpoAsset'`
  - `No native ExponentConstants module found, are you sure the expo-constants's module is linked properly?`
  - `Invariant Violation: "main" has not been registered`
  - `AppRegistryBinding::stopSurface failed`
- **Cause:** the native modules inside the Expo Go app on the phone do not match the SDK 58 JavaScript (`expo` 58.1.x). The JS bundle loaded, but the native `ExpoAsset` and `ExponentConstants` modules it calls were missing. "main has not been registered" follows from that, because the entry file stopped at the first missing module. The project itself is fine:
  - `npx expo install --check` reports that dependencies are up to date.
  - `npx expo-doctor` passes 18 of 18 checks.
  - The manifest is served as `type: expo-go, sdkVersion: 58.0.0`.

  Expo's version API (`api.expo.dev/v2/versions/latest`) says SDK 58 needs **Expo Go 58.0.7 on iOS** or **58.0.6 on Android**. An older Expo Go build gives exactly these errors.
- **Fix:** no code change. Update Expo Go on the phone from the App Store or Play Store, then fully close it and scan the QR again. Expo Go's Settings tab should show SDK 58. The SDK was not downgraded.
- **Commit:** none (phone-side).

## 3. Start sheet hidden behind the bottom bar

- **Error:** none was logged. In the CI screenshot `light-30-start-sheet.png`, the bottom bar sat on top of the "I've got…" row of the Start something sheet.
- **Cause:** the bar has `zIndex: 30`, but the sheet's wrapper had none, so the bar was drawn above it.
- **Fix:** the sheet wrapper gets `zIndex: 40` (and `elevation: 20` for Android), so it covers the bar while open.
- **Commit:** 71d7298

## Notes, not bugs

- `expo start` rewrote `tsconfig.json`: it dropped `.expo/types` from `include`. The change was reverted and never committed.
- Expo CLI warns that the Mac's Node v22.12.0 is below the >=22.13.0 it wants. The dev server still works. CI uses the latest Node 22.
