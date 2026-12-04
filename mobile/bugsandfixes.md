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

## 4. Screenshots: `locator('[data-testid="give-free"]')` timed out (open plans, PR #7)

- **Error:** `STEP FAILED builder want locator.click: Timeout 30000ms exceeded. waiting for locator('[data-testid="give-free"]')` in CI run 47388749085, light and dark.
- **Cause:** the screenshot script tapped "Free help" while the builder was still on "Where?". It missed one "Next" before "What changes hands?". The app was fine.
- **Fix:** `scripts/shots.mjs` taps Next before the money question.
- **Commit:** 3db9328

## 5. Builder sentence ran off the screen

- **Error:** none logged. In `light-14k-start-need-check.png`, "move a sofa to my new flat" and "someone with a van and a strong pair of arms" ran past the right edge.
- **Cause:** `<Say>` keeps each `<Tok>` (a tappable word) as one box that cannot wrap. The builder put a whole typed answer in one `<Tok>`.
- **Fix:** `toks()` in `src/app/start.tsx` splits typed text into one `<Tok>` per word, all with the same tap. The sentence now wraps like the rest.
- **Commit:** 3db9328

## 6. "Closed Thu Thu 17 Dec"

- **Error:** none logged. Plan pages said "Closes Thu Thu 17 Dec, 6 pm".
- **Cause:** `fmtShortDate` already has the weekday, and the plan page added it again.
- **Fix:** the deadline line uses `fmtShortDate` and the time only.
- **Commit:** 3db9328

## 7. "Needs 2 more" when only 1 was needed; failed plans said "six more and it happens"

- **Error:** none logged. The litter pick showed "Needs 2 more" and "two more roles". The failed bike morning said "six more people and it happens".
- **Cause:** the screens counted `total - filled`, which includes optional jobs ("Tea and biscuits") and ignores the plan's state.
- **Fix:** `planStatus` now returns `left`: people still needed, required jobs only. Cards and plan pages use it, and failed, short and called-off plans say so instead.
- **Commit:** 3db9328

## 8. Screenshots: `locator('[data-testid="tab-home"]')` timed out

- **Error:** `STEP FAILED builder want locator.click: Timeout 30000ms exceeded. waiting for locator('[data-testid="tab-home"]')` in CI run 47390452236.
- **Cause:** the bottom bar is hidden on plan pages (by design), so the script could not tap Home there.
- **Fix:** the script taps the plan's own "Share it with neighbours" button, which goes Home and keeps the new plan in memory.
- **Commit:** def41b1

## 9. Wrong words on the plan page

- **Error:** none logged. Screens said "You’re in as households.", "when one more join", and "Enough are in" for 6 of 8 after the starter chose go anyway.
- **Cause:** the crew wording was reused for Join plans, and the header line did not know about "go anyway".
- **Fix:** Join plans say "You’re in."; "one more joins"; after go anyway the header says "Going ahead with fewer".
- **Commit:** def41b1

## 10. The amount was cut off on plan cards

- **Error:** none logged. In the CI screenshots (run 47398378264) the cards read "Sun 13 Dec · 3 car…" and "Sun 13 Dec · 2 loav…".
- **Cause:** the new quantity was added to the end of the card's second line, which is one line long. A long title leaves it little room.
- **Fix:** the card shows the amount on its own line with a box icon ("3 carols each"). The second line keeps the date and the place.
- **Commit:** see PR #8

## Notes, not bugs

- `expo start` rewrote `tsconfig.json`: it dropped `.expo/types` from `include`. The change was reverted and never committed.
- Expo CLI warns that the Mac's Node v22.12.0 is below the >=22.13.0 it wants. The dev server still works. CI uses the latest Node 22.
