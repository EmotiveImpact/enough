---
inclusion: always
---

# Tech

## Stack

| Part | Choice |
|---|---|
| App | Expo SDK 58 (`expo` ~58.1), React Native 0.88, React 19.3 |
| Routing | Expo Router, file routes in `mobile/src/app/` |
| Language | TypeScript ~6.0, strict typecheck with `tsc --noEmit` |
| Images | `expo-image`, real photos bundled in `mobile/assets/people` and `mobile/assets/photos` |
| Icons | Line icons on a 24 by 24 grid, drawn with `react-native-svg` (`src/components/Icon.tsx`) |
| Engine | `mobile/src/lib/match.ts`: the Join matcher (`match`, `saveTerms`, `confirmPlace`) and the shared `Plan` model (`planStatus`, `checkTake`, `takeSlot`, `leaveSlot`, `advance`, `fromAgg`) |
| Tests | Node's built-in runner: `node --test --experimental-strip-types` over `match.test.ts` and `plan.test.ts` (17 tests) |
| State | In memory, in `mobile/src/lib/store.tsx`. It is the one place to swap in a database. Neon (Postgres) is planned; the schema is in `.kiro/specs/open-plans/design.md` |
| Payments | Planned: Stripe Connect. Enough never holds money. Holds and staged payouts sit with Stripe |
| CI | `.github/workflows/mobile.yml`: install, tests, typecheck, expo-doctor, iOS and web bundles, Playwright screenshots uploaded as the `screens` artifact |
| Web preview | `.github/workflows/pages.yml`: `expo export -p web` to the `gh-pages` branch, live at https://emotiveimpact.github.io/enough/ (base path `/enough/`) |
| Phone | Expo Go from `npx expo start`. SDK 58 needs Expo Go 58.0.7 on iOS, 58.0.6 on Android |

## Commands

Run from `mobile/`:

```bash
npm install
npx expo start        # dev server, scan the QR with Expo Go
npm test              # matcher and plan tests
npx tsc --noEmit      # typecheck
npx expo-doctor       # dependency and config checks
npm run shots         # screenshots (needs a served web build and Playwright)
```

## Rules

- Expo changes every SDK. Read the versioned docs for SDK 58 before touching an Expo API (see `mobile/AGENTS.md`).
- Add packages with `npx expo install <pkg>`, never plain `npm install <pkg>`.
- Stay inside Expo Go's bundled native modules. No `ios/` or `android/` folders by hand.
- Money is in minor units (pence). Times are ISO strings in UTC. The demo clock is `DEMO_NOW` in `src/lib/demo.ts`.
- Engine changes need a test in `match.test.ts` or `plan.test.ts`.
- Log every bug and its fix in `mobile/bugsandfixes.md` (Error, Cause, Fix, Commit).
- Push with an explicit branch name, e.g. `git push origin expo-app`.
