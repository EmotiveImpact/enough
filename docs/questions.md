# Enough. open questions

Every question still open about the Enough. app, in one place. Each row says what the app does today, where that lives, and who decides.

"Default" is what the app does now. "none" means nothing is picked yet.

## Product rules

These are the 10 questions from `docs/system.md` section 10 (on branch `docs-system`, PR #6). Kiro picked a default for each so work could go on.

| # | Question | Default today | Where it lives | Who decides |
|---|---|---|---|---|
| 1 | Credits: at launch, or later? | Later. Off at launch | `mobile/src/lib/rules.ts` (`credits`) | Edem |
| 2 | Enough's fee: none, a small % of paid plans, or a business fee? | None for now (0%) | `mobile/src/lib/rules.ts` (`feePercent`) | Edem |
| 3 | Who can post plans that take money in: only checked businesses, or anyone? | Only ID-checked businesses | `mobile/src/lib/rules.ts` (`payInNeedsCheckedBusiness`) | Edem |
| 4 | Which area goes first? | Herne Hill, South London | `mobile/src/lib/rules.ts` (`area`, `place`) | Edem |
| 5 | Short of people at the deadline: fail, or "go anyway"? | Starter can go anyway within 24 hours. If not, it's off and nobody pays | `mobile/src/lib/rules.ts` (`goAnyway`, `goAnywayHours`) | Edem |
| 6 | No-show fee: on, off, or the starter's choice? | Off. Starter can turn it on (£5) | `mobile/src/lib/rules.ts` (`noShowFeeMinor`, `noShowFeeWhenOnMinor`) | Edem |
| 7 | Weekly plans: pay each time, or a pass? | Pay each time | `mobile/src/lib/rules.ts` (`perSession`) | Edem |
| 8 | ID check for every plan with a handover, or only paid ones? | Every plan with a handover | `mobile/src/lib/rules.ts` (`idForHandover`) | Edem |
| 9 | Price cap on essentials (food, transport)? | No cap yet | `mobile/src/lib/rules.ts` (`priceCapMinor`) | Edem |
| 10 | Paid boosts for businesses: never, or later? | Later. Off now | `mobile/src/lib/rules.ts` (`paidBoosts`) | Edem |
| 11 | How long before a plan starts is the deadline? | 48 hours before | `mobile/src/lib/rules.ts` (`deadlineHoursBefore`) | Edem |
| 12 | How long does a freed waitlist spot wait for the next person? | 2 hours, then it moves on | `mobile/src/lib/rules.ts` (`waitlistHoldHours`) | Edem |

## Money and law

| Question | Default today | Where it lives | Who decides |
|---|---|---|---|
| Which payment company? | Stripe Connect (the pick, not signed up) | `docs/system.md` section 5 | Edem |
| Can we hold money until the handover? | Stripe can delay payouts up to 90 days in the UK. This is not escrow (a held-money service) | `docs/system.md` section 5 | Solicitor |
| Is holding money this way legal for us? | Not checked. A solicitor must check before real money moves | `docs/system.md` section 5 | Solicitor |
| If Enough takes a fee, what kind? | A flat service fee. UK rules ban an extra charge just for paying by card | `mobile/src/lib/rules.ts` (`feePercent`) | Edem, checked by solicitor |
| Credits: how do we keep them out of money rules? | They can never be bought or cashed out. If they could, they would be regulated | `mobile/src/lib/rules.ts` (`credits`) | Solicitor |
| Tax and benefits for people who earn on Enough? | A plain money page with links to HMRC. Not built | `docs/system.md` section 6 | Solicitor |
| Payments in the app | Pretend. No money moves | `mobile/src/lib/rules.ts` (top note) | Kiro builds, once Edem has a Stripe account |

## Trust and safety

| Question | Default today | Where it lives | Who decides |
|---|---|---|---|
| Which ID check company? | Stripe Identity (the easy pick with Stripe). Not signed up | `docs/system.md` section 5 | Edem |
| ID check in the app | Pretend. The screen shows, nothing is checked | `mobile/src/app/id.tsx` | Kiro builds, once Edem picks the company |
| 18+ only? | Yes, on paper. Not built | `docs/system.md` section 5 | Edem |
| Paid childcare allowed? | No, not at launch | `docs/system.md` section 6 | Edem |
| Banned items list | Planned. Not built | `docs/system.md` section 6 | Edem |
| Limits: plans per new account, per business | 2 per new account, 5 per business per area. Not built | `.kiro/specs/open-plans/requirements.md` | Edem |
| Reports, strikes, blocks | Planned. Not built | `.kiro/specs/open-plans/tasks.md` (task 15) | Kiro builds |
| Messages | Pretend. The unread counts are fixed numbers | `mobile/src/components/TabBar.tsx`, `mobile/src/components/You.tsx` | Kiro builds |

## Accounts and sign-ins (things only Edem can do)

| Question | Default today | Where it lives | Who decides |
|---|---|---|---|
| Neon database account | none. Data is saved on the phone only | `mobile/src/lib/store.tsx` | Edem (makes the account) |
| Stripe account and sign-in | none | `docs/system.md` section 5 | Edem (makes the account) |
| Expo account, for a phone build that works without the Mac | none. The app runs from the Mac only | `mobile/eas.json` | Edem (signs in) |
| Kiro Powers (Stripe, Neon, BrowserStack, Figma) | Not installed | none | Edem |
| Saved Kiro workflows | Not made | none | Edem |
| Real photo of Edem for the menu | A stand-in photo | `mobile/assets/people/edem.jpg` | Edem |

## Testing

| Question | Default today | Where it lives | Who decides |
|---|---|---|---|
| Has it run on a real phone? | No. Nobody has tested it on a phone yet | `README.md` (Phone app) | Edem |
| Edem's Expo Go is too old | The app needs Expo Go 58.0.7 (iOS) or 58.0.6 (Android). Update it from the app store | `mobile/bugsandfixes.md` | Edem |
| The app's clock never moves | Fixed at 10 Dec 2026, 16:20. So waitlist holds never run out in the app | `mobile/src/lib/demo.ts` (`DEMO_NOW`) | Kiro |
| Mac's Node is a bit old for Expo | v22.12.0, Expo wants 22.13.0 or newer. It still works | `mobile/bugsandfixes.md` (Notes) | Edem |
| Are people, places and distances real? | No. All sample data | `mobile/src/lib/demo.ts`, `mobile/src/lib/crews.ts` | Kiro |

## Repo and Devpost

| Question | Default today | Where it lives | Who decides |
|---|---|---|---|
| The repo's home page shows the old prototype | `prototype` branch still has the old page. PR #3 (expo-app into prototype) is open | PR #3 | Edem |
| Merge the system design doc? | PR #6 (`docs/system.md`) is open, not merged | PR #6 | Edem |
| Is the task list up to date? | `.kiro/specs/open-plans/tasks.md` still shows tasks 6 to 15 as not done. Some were built in PRs #7 and #8 | `.kiro/specs/open-plans/tasks.md` | Kiro |

## How to change a default

Open `mobile/src/lib/rules.ts`. Each product rule is one line with a short note above it. Change the value and save. The whole app follows it.

For example, to turn on a no-show fee for every plan, set `noShowFeeMinor: 500` (that is £5, in pence).
