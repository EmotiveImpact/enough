# Design: open plans

Full source: `docs/system.md` on branch `docs-system` (PR #6). This file is the build view of it.

## Overview

A plan is a sentence with parts:

> **I want** a veg box **for** 20 households **on** Saturday **for up to** £12, **if** 20 join **by** Friday 6 pm.

Every kind of plan is a *shape*: a set of default parts. A person can start from a shape and change any part.

| Part | Holds |
|---|---|
| What | Free text, optional category and photo |
| Starter | A person, a business or a group |
| Who can join | Anyone near, ID-checked, N+ vouches, invite, a circle |
| Slot groups | `label`, optional `kind`, `need_min`, `need_max`, `required`, `exchange`, `asks` |
| Terms (per joiner) | Times, price cap or least pay, distance, quantity, swap |
| When | Once, a few windows, a span, or a repeat |
| Deadline | When enough people are needed (default 48 hours before) |
| Place | Area, pin, the starter's place, a slot holder's place, or online |
| Exchange (per slot) | `pay_in`, `pay_out`, `split`, `swap`, `credits`, `free`, `mix` |
| Rules | All-or-nothing or go with fewer, replace ok, cancel window, auto-confirm |

Price shapes for `pay_in` and `split`: fixed, up to, tiered, split, pay what you can.

## Architecture

```mermaid
flowchart LR
  UI[Expo Router screens<br/>mobile/src/app] --> Store[store.tsx<br/>in memory today]
  Store --> Engine[match.ts<br/>match, planStatus, takeSlot]
  Store -. later .-> API[Server API]
  API --> DB[(Neon Postgres)]
  API --> Stripe[Stripe Connect<br/>holds and payouts]
  API --> IDP[ID partner]
```

The engine stays pure TypeScript with no I/O, so the same rules run in the app, in tests and later on the server.

## Plan life

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Open: Publish
    Open --> Filling: First person in
    Filling --> Happening: Threshold met
    Filling --> Failed: Deadline passes below the minimum
    Filling --> Cancelled: Starter cancels
    Happening --> Confirm: Each person confirms, payment held
    Happening --> Filling: Drop-out under the minimum
    Confirm --> Handover: Time comes
    Handover --> Done: Codes and photos match
    Handover --> Disputed: Something is wrong
    Disputed --> Done: Sorted
    Done --> Vouch
    Vouch --> [*]
```

Today's code has `open → happening → confirmed → handover → done`, forward only (`advance` in `match.ts`).

## Matching

A person fits a slot when every term overlaps: time, price (at the count it would reach, for tiered prices), pay, distance, gate, slot asks and quantity. Places with limited room keep today's seating matcher: first come, first served, with reseating when it seats more people. When someone does not fit, the reason names the blocking term and the smallest fix (today's `findFix` in `demo.ts`, extended to every term).

## Money

```mermaid
sequenceDiagram
    participant J as Joiner
    participant S as Stripe
    participant H as Helper or business
    J->>S: Confirm: card authorised (hold)
    H-->>J: Handover: codes and photos match
    S->>H: Release payout for this step
    S-->>J: Failed or refunded: hold dropped
```

| Step | Stripe |
|---|---|
| Confirm | PaymentIntent with manual capture |
| Plan under ~7 days away | Captured at handover |
| Plan further away | Destination charge to the helper's connected account, payouts on manual, released per step |
| Failed or cancelled in time | Cancel the authorisation or refund |
| Swaps and credits | No Stripe. Enough's ledger only |

Check hold windows and credits rules with Stripe and a lawyer before launch.

## Data model (Postgres, ready for Neon)

Money in minor units with a currency, times as `timestamptz`, ids as `uuid`, an event log in place of soft deletes.

| Table | Key fields |
|---|---|
| `people` | id, phone, name, area_id, born_on, id_checked_at, stripe_account_id |
| `businesses` | id, owner_person_id, name, area_id, stripe_account_id, checked_at |
| `groups`, `group_members` | circles for "who can join" |
| `areas`, `categories` | postcode districts; a small editable list with a `banned` flag |
| `haves` | free-text "I've got" |
| `plans` | shape, title, what_text, starter ids, place, gate, deadline_at, state, rules, repeat_rule, parent_plan_id |
| `plan_windows` | times to choose from |
| `slot_groups` | label, kind, need_min, need_max, required, exchange, asks |
| `slot_places` | limited-room places per window |
| `joins` | per person per slot group: terms, state (today's `Pledge`) |
| `seats` | today's `Reservation` |
| `payments`, `releases` | Stripe intents and staged payouts |
| `handovers`, `handover_photos`, `declared_items` | codes, photos, contents |
| `vouches` | unique on (plan, from, to, tag) |
| `threads`, `thread_members`, `messages` | chats and unread counts |
| `reports`, `strikes`, `credits_ledger` | safety and credits |
| `plan_events` | every state change (audit trail) |

Mapping from today: `Agg` (`proposal`, `windows`, `offer`, `slots`, `pledges`, `reservations`) → `plans`, `plan_windows`, `slot_groups.exchange`, `slot_places`, `joins`, `seats`. `Plan` (`slots`, `span`, `pay`, `stage`) → `slot_groups`, `plan_windows`, `slot_groups.exchange`, `plans.state`.

## Error handling

- Every failed take returns a typed reason (`PlanReason`, `Reason`) and leaves the plan unchanged.
- A failed payment never moves a plan forward. Held money stays held while Disputed.
- The store is the only place that writes, so a database swap does not touch screens.

## Testing

- Engine rules: Node test runner over `match.test.ts` and `plan.test.ts`. Each new state or term gets a test.
- Screens: CI builds iOS and web bundles and screenshots every screen, light and dark.
- Phone: Expo Go on a real device.

## Open questions (for Edem)

Credits at launch or later; Enough's fee; who may post `pay_in` plans; the first area; default at the deadline under the minimum; no-show fee default; recurring pay per session or a pass; ID check for every handover or only paid ones; price caps on essentials; paid boosts.
