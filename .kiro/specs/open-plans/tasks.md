# Tasks: open plans

Ticked items are in the app on `expo-app` today. Unticked items follow the order in `docs/system.md` section 9.

## Done in the app

- [x] 1. Join matcher in `mobile/src/lib/match.ts`
  - [x] 1.1 Seat people by time and price cap, first come first served, with reseating (`match`) _Req 3.2, 3.3_
  - [x] 1.2 Minimum and deadline decide the result _Req 4.2, 4.3_
  - [x] 1.3 Forecast before saving (`previewTerms`), save, withdraw, confirm a place _Req 3.5_
  - [x] 1.4 Reason and smallest fix when someone does not fit (`reasonFor`, `findFix`) _Req 3.4_
  - [x] 1.5 Tests in `match.test.ts` (6)
- [x] 2. Shared `Plan` model for Join and Crew
  - [x] 2.1 Slots with role and need, one span, one price, a swap flag _Req 1.2, 1.3_
  - [x] 2.2 `planStatus`, `checkTake`, `takeSlot`, `leaveSlot`, `advance`, `fromAgg` _Req 1.1_
  - [x] 2.3 Stages `open → happening → confirmed → handover → done` _Req 4.1_
  - [x] 2.4 Tests in `plan.test.ts` (11)
- [x] 3. Screens on Expo Router
  - [x] 3.1 Home, Search, Crews, You, with the C3 bottom bar
  - [x] 3.2 Join plan, It's happening, Your place
  - [x] 3.3 Crew plan, ID check, Crew room, Handover (codes and box photos), Vouch _Req 6.3, 6.4_
  - [x] 3.4 Start sheet with I want / I need / I've got, and What have you got _Req 2.3, 7.4_
- [x] 4. In-memory store in `store.tsx`, built as the one swap point for a database
- [x] 5. CI build, tests, typecheck and screenshots; web preview on GitHub Pages

## To do

- [ ] 6. One `Plan` type with `slot_groups`, `plan_windows` and an exchange per slot _Req 1_
  - [ ] 6.1 Fold `Agg` into `Plan`, keeping the seating matcher for slot groups with places
  - [ ] 6.2 Carry all 17 tests over, then add tests for optional slots _Req 1.4_
- [ ] 7. Free-text what, slot labels and haves; make role kind optional _Req 2.1, 2.2_
  - [ ] 7.1 Replace `WANT`, `NEED`, `GOT` presets in `start.tsx` with suggestions
  - [ ] 7.2 Replace `HAVES` in `crews.ts` with free text plus an optional kind
- [ ] 8. Full life chart _Req 4_
  - [ ] 8.1 Failed, Cancelled, Disputed states
  - [ ] 8.2 Waitlist, drop-out, replace, extend (max 2 × 7 days), go-with-fewer
  - [ ] 8.3 `plan_events` log for every change _Req 4.8_
- [ ] 9. Distance and quantity terms, with reasons and fixes _Req 3.1, 3.4_
- [ ] 10. Start anything builder: the 12 questions, sentence fills as you go _Req 7_
- [ ] 11. Server API and the Neon schema; sign-in by phone
- [ ] 12. Stripe Connect: onboarding, holds, staged releases, refunds _Req 5_
- [ ] 13. ID partner and business check _Req 6.1, 6.2_
- [ ] 14. Messages and push notifications (today the counts are fixed in `TabBar.tsx`)
- [ ] 15. Reports, strikes, banned list, plan limits _Req 8_
