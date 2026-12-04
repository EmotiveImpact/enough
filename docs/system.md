# Enough. system design

Design only. No app code changes with this doc.

**Goal:** anyone can start anything. Today's app only lets people pick from preset things (a yoga class, a trim, some space, a van). This doc replaces those lists with open parts that people fill in. One engine then runs every kind of plan.

Sources read for this doc:
- the engine and demo data: `mobile/src/lib/match.ts`, `demo.ts`, `crews.ts`, `store.tsx`, `src/app/start.tsx`
- the prototype on the `prototype` branch (`index.html`, `README.md`)
- the Breadmas concept and both Plug files (the app, and version B)
- the final mockup `enough-fused-screens.html`

---

## 1. Open building blocks

A plan is a sentence with parts. Every part can be filled in by anyone. Presets only fill in defaults.

> **I want** a veg box **for** 20 households **on** Saturday **for up to** £12, **if** 20 join **by** Friday 6 pm.

| Part | What it holds | Free or fixed | Example |
|---|---|---|---|
| **What** | Free text, plus an optional category and a photo | Free. The category is a suggestion and can be left blank | "Sunset yoga", category *Fitness* |
| **Starter** | A person, a business, or a group (a school, a church, a club) | Pick one | Kemi's Barbers (business) |
| **Who can join** | Anyone nearby, ID-checked only, people with N+ vouches, an invite link, a circle (a street, a group) | Pick one or more | ID-checked, within 1 mile |
| **How many** | Minimum (it happens at this many), maximum (no room after this), or both | Free numbers | min 8, max 12 |
| **Slots** | One or more *slot groups*. Each group is the **same** kind of person (8 joiners), or one **different** role (a Holder, a Mover) | Free label; the role kind is optional | "Holder: dry space for 40 boxes", need 1 |
| **Terms each joiner sets** | Times they can do, the most they will pay (or the least they will take), how far they will go, how many they want | Each joiner sets their own | Sat or Sun, up to £15, within 2 miles, 2 boxes |
| **When** | One time, a few time windows to choose from, a span (Sat 12 to Sun 20 Dec), or a repeat (every Wednesday) | Free | Every Wed 7 pm |
| **Deadline** | When the plan must have enough people. It is separate from when the plan happens | Free, with a default (48 hours before) | Fri 11 Dec, 6 pm |
| **Place** | An area, a pin, the starter's place, a slot holder's place (the garage), or online | Free. The exact address shows only to people who are in, once it is happening | Brockwell Park |
| **Exchange** | What moves, per slot: money, a swap, credits, free help, a shared cost, or a mix | Pick per slot | Joiners pay £12 each; the Mover gets £40 |
| **Rules** | All-or-nothing vs go with fewer; can people be replaced; cancel window; auto-confirm | Defaults, the starter can change them | Go if 6 of 8 by the deadline |

### The parts in detail

**Slot groups.** This is the one idea that joins "Join" and "Crew".

| Field | Meaning |
|---|---|
| `label` | Free text: "Joiner", "Holder", "Someone with a ladder", "Face painter" |
| `kind` | Optional: Joiner, Holder, Mover, Maker, Connector, Backer, Host. It helps matching and icons. Blank is fine |
| `need_min`, `need_max` | How many of this slot. A Join plan is one group with need 8 to 12. A crew is several groups with need 1 each |
| `required` | If false, the plan can go ahead without it ("a photographer would be nice") |
| `exchange` | What this slot pays or gets (see below) |
| `asks` | Plain-text checks for this slot: "Must have a DBS check", "Van with hire cover" |

**Exchange.** Each slot says which way value moves.

| Type | Who pays whom | Example |
|---|---|---|
| `pay_in` | Each person in the slot pays the starter (or the business) | £12 for a veg box |
| `pay_out` | The starter pays each person in the slot | £60 to the Holder |
| `split` | A total cost is shared equally by everyone in the slot | £240 skip, £30 each if 8 |
| `swap` | Goods or help both ways, no money | 30 chairs for a tip run |
| `credits` | Enough credits (time-based, never cash) | 2 hours of help = 2 credits |
| `free` | Nothing moves. It is a favour or a volunteer slot | Litter pick |
| `mix` | Any of the above, side by side ("£40 or a swap") | £60 or 80 credits |

**Price shapes** (for `pay_in` and `split`):

| Shape | Rule | Example |
|---|---|---|
| Fixed | One price | £18 a trim |
| Up to | The joiner sets a cap; the plan fits if the price is at or under it | "up to £15" |
| Tiered | The price drops as more join | £12 if 20, £10 if 30 |
| Split | Total ÷ people in | £240 ÷ 8 = £30 |
| Pay what you can | A minimum plus anything above | £5 or more |

---

## 2. Every kind of plan, as a mix of parts

Each kind is a **shape**: a set of default parts. A person can start from a shape and change any part. The shape is just a starting point.

| Kind | Example | Slots | Threshold | Money flow | When it fills | When it fails |
|---|---|---|---|---|---|---|
| **Group buy** | Veg box for our street, Loughborough Farm | 1 group: households, 20 to 30 | min 20 by Fri 6 pm | `pay_in` £12 each, tiered optional | Payment holds are captured. The farm delivers. Pickup is the handover | Holds are released. Nobody pays |
| **Pop-up** (a seller opens only if enough come) | Kemi's Sunday trims, 8 places | 1 group: people, one per time window (8 × 30 min) | min 8 | `pay_in` £18, pay at the chair or held | Kemi opens. Each person keeps their time | Kemi does not open. Nothing is taken |
| **Crew with roles** | Store 40 boxes for the St Giles toy drive | Holder 1, Mover 1, Connector 1 (starter) | every required role filled | `pay_out`: the starter's £100 is held, then paid per step (£20 at drop-off, £40 at collection, £40 to the Mover) | The crew room opens. Handover gets booked | The held money goes back. Open roles are listed again if the starter extends |
| **"I've got" offer** | "I've got a garage, free at weekends" | 1 group: people who need it, max = capacity | min 1 | `pay_in`, `swap` or `credits`, set by the offerer | Each match becomes its own small plan with one handover | Nothing. The offer stays up until the person takes it down |
| **Swap / barter** | 30 chairs for a tip run | 2 slots, one each side; each declares what they bring | both sides in | `swap`. Both say a rough value for tax and disputes | Two handovers, one each way, or one meetup | Nothing moves |
| **Shared cost** | A skip for Railton Road; a van for a move | 1 group: sharers, 4 to 8 | min that makes the split fair to the sharer (set by the starter) | `split`: the total ÷ people in. The split is shown live | The starter books the skip; each pays their share | Holds are released. The starter can extend or pay more themselves |
| **Recurring** | Sunset yoga, every Wednesday | 1 group: people, 8 to 12, per session | min 8 per session | `pay_in` per session, or a 4-week pass | Each session is its own run of the plan. Members carry over and confirm each week | That session is off. The next week is still open |
| **Waitlist** | Under-9s football, 10 places, 14 want it | Any group with `need_max` | after max | Waitlisted people pay nothing | A waitlisted person gets the place when someone drops out, in the order they joined (with a time to say yes) | The waitlist is dropped when the plan ends |
| **Local event** | Street party, Sat 20 Dec | Groups: guests (min 20), roles (a sound system, tables, a cook) | min guests + required roles | `free`, `split` for costs, optional `pay_in` | The event room opens with a checklist | Called off. Shared costs are released |
| **Help ask, no money** | "Someone to sit with Mum for an hour on Tuesday" | 1 slot | 1 | `free` or `credits` | A one-to-one handover. Both vouch | Nobody could help. It is offered again to a wider circle |
| **Business ask** | Corner shop: "4 people to help with a stock count, £12 an hour" | 1 group, need 4 | min 4 | `pay_out` from the business (held) | Shifts get booked. Paid after the shift | Released. The business can extend |
| **Ask from a group** | School: "6 parents to run the Christmas stall" | Roles: setup, till, pack-down | every role | `free` or `credits` | The crew room opens | The group's organiser is told what is missing |

A plan can mix shapes. Example: a street party (event) with a shared skip (split), a hired sound system (business slot, `pay_out`) and a crew for set-up (roles).

---

## 3. Life of a plan

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Open: Publish
    Draft --> [*]: Delete
    Open --> Filling: First person in
    Filling --> Open: Last person leaves
    Filling --> Happening: Threshold met
    Filling --> Failed: Deadline passes below the minimum
    Filling --> Filling: Deadline extended, joiners told, anyone can leave
    Filling --> Happening: Partly filled, go anyway, all agree
    Open --> Cancelled: Starter cancels
    Filling --> Cancelled: Starter cancels, holds released
    Happening --> Confirm: Each person confirms, payment held
    Happening --> Filling: Drop-out puts it under the minimum
    Confirm --> Confirm: Drop-out, waitlist replaces
    Confirm --> Handover: Time comes
    Confirm --> Cancelled: Starter cancels, refund rules
    Handover --> Done: Codes and photos match
    Handover --> Disputed: Something is wrong
    Disputed --> Done: Sorted, paid or refunded
    Done --> Vouch
    Vouch --> [*]
    Failed --> [*]
    Cancelled --> [*]
```

| State | What it means | Money | Who can act |
|---|---|---|---|
| **Draft** | Only the starter sees it | None | Starter edits or deletes |
| **Open** | Published, nobody in yet | None | Anyone who fits can join |
| **Filling** | Some in, under the minimum | None. Joiners only set terms | Joiners can change terms or leave, free |
| **It's happening** | The threshold is met | Each person is asked to confirm | People confirm. Late joiners up to max, then the waitlist |
| **Confirm** | Places are fixed | The payment partner holds the money (an authorisation or a charge) | Leaving now follows the cancel window |
| **Handover** | The thing happens: a pickup, a drop-off, a session | Released per step, as the plan says | Both sides tap to confirm. Box photos where items change hands |
| **Done** | Everyone got what was agreed | All released | Vouching opens |
| **Vouch** | Each person taps what was true | None | Only people who were in this plan |
| **Failed** | The deadline passed below the minimum | Holds released, nobody charged | Starter can copy it and try again |
| **Cancelled** | The starter called it off | Refunds by the cancel rules | Everyone in is told why |
| **Disputed** | One side says it went wrong | Held money stays held until sorted | Support decides with the photos and the chat |

**Special moves**

| Move | Rule |
|---|---|
| Someone drops out while Filling | Free. Their place opens again |
| Someone drops out after Confirm | The next person on the waitlist gets 2 hours to say yes. If nobody is waiting, the slot is listed again. If the plan drops under the minimum, it goes back to Filling until the deadline |
| Replacement | A replacement takes the same terms and the same price. A crew role replacement must fit the role's asks (ID, van cover) |
| Extend the deadline | The starter can extend twice, by up to 7 days each. Everyone in is told and can leave free |
| Partly filled | At the deadline, with at least the minimum but under max: it goes ahead. Under the minimum: the starter can offer to "go anyway" at a new price (a split gets dearer), and each person must agree again |
| Optional slot left empty | The plan goes ahead without it |
| Recurring plan | Each session is an *instance* with its own state. Members roll over and are asked to confirm each time |

---

## 4. Matching

### How terms decide who fits

A person fits a slot when **every** term overlaps:

| Term | Fits when |
|---|---|
| Time | One of the person's times is in one of the plan's windows (Join), or the person is free across the whole span (crew roles) |
| Price | For `pay_in`: the price at the current count is at or under the person's cap. Tiered prices use the price at the count it would reach |
| Pay | For `pay_out`: what the slot pays is at or over the least the person will take, or both accept a swap |
| Distance | The place is within the person's radius, and the person is within the plan's radius |
| Who can join | The person passes the plan's gate (ID, vouches, circle, invite) |
| Slot asks | The person has said yes to each ask ("I have hire cover") |
| Quantity | The plan has room for the amount they want (2 boxes) |

**Places.** When slots have limited room (one trim per 30 minutes), today's matcher is kept: people are seated first come, first served. A later person can move an earlier one to another time if that seats more people (the matching already in `match.ts`). This stays the core of Join plans.

**Reasons.** When someone does not fit, the app says which term blocks them and the smallest change that fixes it ("Try 12.30 pm", "Raise to £18"). This already exists for Join plans (`findFix`) and extends to every term.

### How the open model replaces the preset list

| Today | Open model |
|---|---|
| `WANT`, `NEED`, `GOT` arrays in `start.tsx` | Free text "What is it?", with suggestions from past plans and categories |
| Fixed roles: Holder, Mover, Maker, Connector, Backer | A free-text slot label, with an optional role kind for icons and matching |
| `HAVES`: 8 fixed things | Free-text haves ("a pressure washer"), with an optional kind |
| One price, one swap flag | An exchange per slot, with price shapes |
| One span, or one window list per plan | Times per plan, per slot and per joiner |

Suggestions come from three places: categories (a small list, editable by us), the person's own past plans, and popular plans nearby. None of them is required.

### How "I want / I need / I've got" pick the shape

The first word only sets defaults. Every part can still be changed after.

| First word | Default shape | Default slots | Default exchange |
|---|---|---|---|
| **I want…** | Join (group buy or pop-up) | 1 group of people like you, min from the "if N join" word | `pay_in`, "up to" price |
| **I need…** | Crew or help ask | 1 slot per thing named ("some space and a van" → Holder + Mover) | `pay_out`, or `free` |
| **I've got…** | Offer | 1 group: people who need it, max = how much you have | Set by you: money, swap, credits or free |

The app reads the sentence as it is typed. "I need a van **and 3 people**" adds a group of 3. "**Every** Wednesday" sets a repeat. "**Split** a skip" sets `split`. If the app cannot read a part, it asks a plain question for it.

---

## 5. Trust and money

### Trust

| Check | When | How |
|---|---|---|
| **18+** | Sign-up | A date of birth at sign-up; the ID check confirms it |
| **ID check** | Before joining any crew role, any plan with handover at a home, or any `pay_out` slot. Browsing and Join plans at a business do not need it | An ID partner (Stripe Identity is the easy pick with Stripe Connect). Enough stores only "checked: yes, date" and never the ID image |
| **Business check** | Before a business can post | Stripe Connect onboarding checks the business. Shown as a "Business checked" badge |
| **Vouches** | After Done | Only people in the same plan can vouch. Tags: On time, Careful with stuff, Easy to deal with, Would crew again, Kind. No stars, no free-text reviews at launch |
| **Handover code** | At each handover | Each side has a 4-digit code. One reads theirs out first |
| **Box photos** | When items change hands (storage, moves, swaps) | 3 boxes opened at random and photographed. The photos go to the crew and stay on the record. "Something else inside? Don't take it" stops the handover and keeps the money held |
| **Declared contents** | When a plan stores or moves items | The starter says what is inside. Banned items stop the plan |
| **Disputes** | Any time from Confirm to 72 hours after Done | One tap opens a case. Held money stays held. Support looks at the photos, codes, times and chat, then pays, part-pays or refunds |

### Money (no money is held by Enough)

The payment partner is **Stripe Connect**. Enough is the platform. People who get paid (businesses, helpers) have a connected account. Money sits with Stripe, never in an Enough bank account.

```mermaid
sequenceDiagram
    participant J as Joiner (pays)
    participant S as Stripe
    participant H as Helper or business (gets paid)
    J->>S: Confirm: card authorised (hold)
    Note over S: Short plans: hold up to about 7 days
    S->>S: Longer plans: charge, keep in the helper's Stripe balance, payouts paused
    H-->>J: Handover: codes match, photos match
    S->>H: Release: payout for this step
    S-->>J: Plan failed or refunded: hold dropped or refunded
```

| Step | What happens in Stripe |
|---|---|
| Joiner confirms | A payment is authorised with manual capture. Nothing is taken yet |
| Plan is under ~7 days away | Captured at handover |
| Plan is further away | Charged at Confirm as a destination charge to the helper's connected account, with that account's payouts on manual. Released step by step at each handover |
| Staged pay (£20 at drop-off, £40 at collection) | One charge; payouts or transfers released per step |
| Failed or cancelled in time | The authorisation is cancelled or the charge refunded |
| Enough's fee (if any) | An application fee on each charge |
| Swaps and credits | No Stripe. Recorded in Enough's ledger only. Credits can never be turned into cash |

> Check with Stripe and a lawyer before launch. Hold windows, payout pauses and the credits rules decide what is legal and cheap. This is a design, not advice.

---

## 6. Edge cases and abuse

| Risk | Example | What the system does |
|---|---|---|
| **Fake plans** | A "cheap iPhones, 50 join" plan to take deposits | Money is only held by the payment partner and only moves at handover. New accounts can have 2 open plans at most. A `pay_in` business plan needs a business check. Reports hide a plan after 3 reports, until reviewed |
| **No-shows** | A joiner confirms then does not come | Confirming is a promise; strikes are counted. 2 no-shows in 90 days: confirm needs a small deposit. A starter can turn on a no-show fee (taken from the hold) |
| **Starter no-show** | A business does not open after it filled | Everyone is refunded. The business gets a strike. 2 strikes: posting paused |
| **Illegal or banned items** | Storing sealed parcels, weapons, drugs | A banned list at the "What" step and in declared contents. Words like these are flagged for review. Box photos at handover. "Don't take it" stops the deal and keeps the money held |
| **Unsafe help** | Paid childcare, driving without hire cover | Childcare for payment is not allowed at launch. A Mover slot with pay asks "I have hire and reward cover" |
| **Price gouging** | A skip split at £80 each when it costs £30 | The app shows the typical local price where it knows it. Plans far above it are flagged. Joiners' caps limit it on their own |
| **Business spam** | A shop posts 30 plans a day | At most 5 open plans per business per area. Near-copies are merged. Plans that rarely fill show lower. No paid boosts at launch |
| **Fake vouches** | Friends vouching for each other | Only people in the same Done plan with a real handover can vouch. Vouches from the same small group count less |
| **Self-dealing** | A starter fills their own plan with fake accounts | ID checks for paid slots. A phone number is needed for every account. Odd patterns are flagged (same device, same card) |
| **Harassment** | Messages after a plan ends | Chats close 14 days after Done. Block and report on every message |
| **Addresses** | A stranger learns where someone lives | Only the area shows until the plan is happening. The exact place shows only to people in it |
| **Under-18s** | A teen signs up | 18+ only, confirmed by the ID check for anything with a handover |
| **Tax and benefits** | Regular income from storage | A plain money page with links to HMRC and benefits advice. Yearly reporting is done by the payment partner where the law needs it |

---

## 7. What each screen needs

| Screen | Needs |
|---|---|
| **Home** | One sentence about what's near you (all kinds, not only two plans). Cards for plans that fit you first, then near you. Each card: mode badge, what, who, when, price or exchange, slots filled, deadline, and "Fits you" |
| **Search** | Free-text search over what, place and people. Filters: kind, distance, day, price, free only. "Nothing found? Start it" opens the builder with the search words |
| **+ / Start** | The **start anything builder** (below). The three first words stay as quick starts |
| **Plan page** (Join) | The sentence with tap-to-change terms. Slots filled, the threshold and the deadline. "If you save" preview. Your place. Waitlist position. Cancel rules. Report |
| **Crew page** | Each slot as a seat: label, who is in, what it pays. "Fits you". Take a slot (with ID check if needed). Crew room: checklist, chat, deal card, handover booking, photos |
| **You** | Photo, name, ID checked, vouches. Messages, Your plans (as starter and as joiner, by state), Your crews, What I've got (free text), Money, Vouches, Settings, Help and safety |
| **Messages** | One thread per plan (all in) and one per person. Unread counts. Threads close after Done + 14 days |
| **Money** | On its way, held, paid out, refunds. Per plan: what is held, when it releases. Credits balance and ledger. Bank account (held by the payment partner) |

### The start anything builder

Plain questions, one at a time. Each answer fills in the sentence at the top as you go. Any question can be skipped, and the defaults are shown.

| # | Question | Answer type | Fills |
|---|---|---|---|
| 1 | What is it? | Free text, with suggestions | What, category, photo |
| 2 | Who is it for? *You and others who want it / You're offering it / You need help* | 3 choices | Shape and starter |
| 3 | Are you doing this as you, or as a business? | 2 choices (business only if checked) | Starter |
| 4 | How many people? | Min, and max if there is one | Slot need |
| 5 | Is everyone doing the same thing, or are there different jobs? | Same / Different, then a list of jobs in free text | Slot groups |
| 6 | When? | Once, a few times to choose from, a span, or every week | When, windows, repeat |
| 7 | Where? | Area, pin, your place (hidden), or online | Place |
| 8 | What changes hands? | Each pays / You pay them / Split a cost / Swap / Credits / Free, per job | Exchange |
| 9 | How much? | A number, "up to", tiers, or a total to split | Price shape |
| 10 | By when do you need enough people? | Date and time, default 48 hours before | Deadline |
| 11 | Who can join? | Anyone near, ID-checked, invite only, a circle | Gate |
| 12 | Check it | The full sentence, the slots and the money, with "Publish" or "Save draft" | All |

The builder never needs a preset. A plan like "A choir for Christmas Eve, 12 voices, free, Brixton, by Fri 18 Dec" goes through the same 12 questions.

---

## 8. Data model (Postgres, ready for Neon)

Money is in minor units (pence) with a currency. Times are `timestamptz`. IDs are `uuid`. Soft deletes are not used: state columns and an event log instead.

| Table | Key fields | Notes |
|---|---|---|
| `people` | id, phone, name, area_id, born_on, id_checked_at, id_partner_ref, stripe_account_id, created_at | ID images are never stored |
| `businesses` | id, owner_person_id, name, kind, area_id, stripe_account_id, checked_at | A person can own several |
| `groups` | id, name, kind (school, church, street), area_id | Circles for "who can join" |
| `group_members` | group_id, person_id, role | |
| `areas` | id, name, geom | Postcode districts at first |
| `categories` | id, name, parent_id, banned (bool) | A small list we edit. Optional on plans |
| `haves` | id, person_id, text, kind, when_text, active | Free-text "I've got" |
| `plans` | id, shape, title, what_text, category_id, starter_person_id, starter_business_id, starter_group_id, area_id, place_kind, place_geom, place_text, radius_m, gate (jsonb), deadline_at, state, rules (jsonb: go_with_min, cancel_hours, replace_ok, extend_count), repeat_rule, parent_plan_id, created_at, published_at | `parent_plan_id` links each repeat to its series |
| `plan_windows` | id, plan_id, starts_at, ends_at, label | Times to choose from |
| `slot_groups` | id, plan_id, label, kind, need_min, need_max, required, exchange (jsonb: type, price_shape, amount_minor, tiers, total_minor, swap_text, credits), asks (jsonb), sort | Join = one group. Crew = one per role |
| `slot_places` | id, slot_group_id, window_id, capacity | Places with limited room (a 30-minute trim) |
| `joins` | id, plan_id, slot_group_id, person_id, terms (jsonb: window_ids, max_price_minor, min_pay_minor, radius_m, qty, swap_ok), state (interested, matched, confirmed, waitlisted, left, no_show), first_saved_at, updated_at | One row per person per slot group. This is today's `Pledge` |
| `seats` | id, join_id, slot_place_id, confirmed_at, released_at | Today's `Reservation` |
| `payments` | id, plan_id, join_id, stripe_payment_intent_id, amount_minor, fee_minor, state (authorised, captured, refunded, cancelled), created_at | |
| `releases` | id, payment_id, step, amount_minor, stripe_transfer_id, released_at | Staged pay |
| `handovers` | id, plan_id, from_person_id, to_person_id, at, place_text, code_a, code_b, state, done_at | |
| `handover_photos` | id, handover_id, url, label, taken_at | |
| `declared_items` | id, plan_id, text, category_id | What's inside |
| `vouches` | id, plan_id, from_person_id, to_person_id, tag, created_at | Unique on (plan, from, to, tag) |
| `threads` | id, plan_id (nullable), kind (plan, direct), closes_at | |
| `thread_members` | thread_id, person_id, last_read_at | Unread counts |
| `messages` | id, thread_id, person_id, body, voice_url, created_at | |
| `reports` | id, reporter_id, plan_id, person_id, message_id, reason, state, decided_by, decided_at | |
| `strikes` | id, person_id, business_id, reason, plan_id, created_at | No-shows and rule breaks |
| `credits_ledger` | id, person_id, plan_id, amount, reason, created_at | Balance = sum. Never cashed out |
| `plan_events` | id, plan_id, actor_id, kind, from_state, to_state, data (jsonb), at | Every state change. This is the audit trail |

The current in-memory `Agg` (`proposal`, `windows`, `offer`, `slots`, `pledges`, `reservations`) maps to `plans`, `plan_windows`, `slot_groups.exchange`, `slot_places`, `joins` and `seats`. The current `Plan` (`slots`, `span`, `pay`, `stage`) maps to `slot_groups`, `plan_windows`, `slot_groups.exchange` and `plans.state`.

---

## 9. Gap list

### What today's code does

| Area | Today |
|---|---|
| Join matcher (`match.ts` `match`) | Real: seats people by time and price cap, first come first served, with reseating. Minimum and deadline. Tested |
| Crew model (`Plan`, `checkTake`, `takeSlot`) | Real but small: fixed roles, one span, one price, one swap flag, need per slot |
| Stages | `open → happening → confirmed → handover → done`. Advance only forward |
| Store (`store.tsx`) | In memory, two lists side by side (`aggs` and `plans`) |
| Composer (`start.tsx`) | Taps through preset lists |

### What it hardcodes

| Hardcoded | Where |
|---|---|
| Preset things to want, need and have (`WANT`, `NEED`, `FOR`, `EXTRAS`, `GOT`, `PRICES`, `COUNTS`, `PAYS`) | `src/app/start.tsx` |
| Five role kinds plus Joiner, as a type | `match.ts` `Role` |
| Eight haves | `crews.ts` `HAVES` |
| Per-crew photos, checklists, notes, box contents | `crews.ts` `CREW_META` |
| Two Join plans and two crews as seeds | `demo.ts` `SEEDS`, `crews.ts` `CREW_SEEDS` |
| The clock (`DEMO_NOW`) | `demo.ts` |
| ID check, payments, held money | Screens and text only |
| Message threads and unread counts (2, 3) | `You.tsx`, `TabBar.tsx`, `Header.tsx` |
| Distances ("0.4 mi") | `demo.ts`, `crews.ts` |
| The Mover's busy day at handover | `handover/[id].tsx` |
| No failed, cancelled, waitlist, drop-out, extend or dispute states | `match.ts` `Stage` |

### What has to change, in order

| # | Change | Why first |
|---|---|---|
| 1 | One `Plan` type with `slot_groups`, `plan_windows` and an exchange per slot. Fold `Agg` in, keeping the seating matcher for slot groups with places | Everything else builds on it. Tests carry over |
| 2 | Free-text labels for what, slots and haves; role kind made optional | Removes the preset limit |
| 3 | The full life chart: failed, cancelled, disputed, waitlist, drop-out, replace, extend, partial. A `plan_events` log | Plans can now end in more ways than "done" |
| 4 | Terms for distance and quantity; reasons and fixes for each | Matching works for any plan |
| 5 | The start anything builder in place of the preset composer | People can start anything |
| 6 | A server API and the Neon schema above; sign-in by phone | Real people, real plans |
| 7 | Stripe Connect: onboarding, holds, staged releases, refunds | Real money, never held by Enough |
| 8 | ID partner and business check | Needed before paid crew slots |
| 9 | Messages and push notifications | Crews need to talk |
| 10 | Reports, strikes, banned list, limits | Needed before opening beyond a test area |

---

## 10. Open questions for Edem

1. Credits: in at launch, or later? They must never be cashed out.
2. Enough's fee: none at first, a small % of paid plans, or a business fee?
3. Who can post `pay_in` plans: only checked businesses, or anyone?
4. Which area goes first?
5. Default when a plan is under the minimum at the deadline: fail, or offer "go anyway"?
6. No-show fee: on by default, off, or the starter's choice?
7. Recurring plans: pay per session, or a pass?
8. Is the ID check needed for every plan with a handover, or only paid ones?
9. Should essentials (food, transport) have a price cap?
10. Paid boosts for businesses: never, or later?
