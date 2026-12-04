# Enough.

Enough turns “I’d do that if…” into plans neighbours can make together. Neighbours set the conditions under which they'd join. When a provider offers terms, Enough works out who can take part and whether enough people match for the plan to go ahead.

## Clickable prototype

`index.html` is a single-file prototype with no build step. It runs the real matching rules on sample data:

- **Sunday trims in Brixton:** £18, 8 needed, eight 30-minute places. It starts at 7 of 8, and the 10 am place is taken.
- **A veg box for our street:** £12, 20 households needed, Saturday pickup for up to 24. It starts at 19 of 20.

What you can try:

- Tap the bold words in “I’m in for… at… for up to…” to change the time or budget.
- Watch the forecast (“If you save”) update separately from the saved result.
- Save your terms, review your place and confirm a demo place.
- Use **Edit this demo** to change the price, the minimum, the places at each time and the sample neighbours. It also has quick scenarios, a clock set after the deadline and a simulated storage failure.
- Switch between light, dark and auto (follows your device) using the theme button.
- Reset one example without affecting the other.

The app saves your choices in this browser only (`localStorage`). Every person, provider and place is synthetic. There are no payments, accounts or bookings.

To run it, open `index.html` in a browser, or serve the folder with `python3 -m http.server`.

The production build (Next.js, TypeScript, IndexedDB, with tests) will follow the build brief.

## Phone app (Expo)

`mobile/` is an Expo app (SDK 58, Expo Router) with the same screens and the same matching rules, ported to `mobile/src/lib/match.ts`. Plans live in memory for now; `mobile/src/lib/store.tsx` is the one place to swap in a database later.

```bash
cd mobile
npm install
npx expo start        # scan the QR code with Expo Go on your phone
npm test              # matching rules
npx tsc --noEmit      # typecheck
```

Cloud builds use EAS: `npx eas-cli@latest build --profile preview` (needs an Expo account). Every push to `mobile/` also runs `.github/workflows/mobile.yml`, which installs, tests, bundles for iOS and web, and saves screenshots of each screen.

## Open questions

[`docs/questions.md`](docs/questions.md) lists every open question, the default the app uses today, and who decides.

## Built with Kiro

[`.kiro/`](.kiro) holds the steering (product, tech, structure, design rules), the open-plans spec (requirements, design, tasks) and the hooks used to build the app with Kiro.

## Licence

MIT. See [LICENSE](LICENSE).
