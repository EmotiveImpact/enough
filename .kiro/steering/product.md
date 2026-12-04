---
inclusion: always
---

# Product: Enough.

Enough turns "I'd do that if…" into plans neighbours make together. People say the terms under which they would take part. The app works out who fits and whether enough people match for the plan to go ahead.

## Two modes, one engine

| Mode | The question | Example |
|---|---|---|
| **Join** | Will enough people jump in? | Kemi's Sunday trims in Brixton: £18, 8 needed, eight 30-minute places. A veg box for our street: £12, 20 households. |
| **Crew** | Can we fill every role for a goal? | Store 40 boxes for the St Giles toy drive: a Holder, a Mover and a Connector. |

Crew roles: **Holder** (has space), **Mover** (has wheels), **Maker** (has skill or tools), **Connector** (knows people, often the starter), **Backer** (puts in money). Join plans have many slots of one kind, the **Joiner**.

## Three ways to start

| First words | Default shape |
|---|---|
| **I want…** | A Join plan: a group buy or a pop-up. |
| **I need…** | A Crew plan or a help ask: one slot per thing named. |
| **I've got…** | An offer: people who need it take a place. |

The first words only set defaults. Every part can be changed after.

## The engine

Every plan is the same few parts:

- **Slots**: how many people, of which kind or role.
- **Terms**: each person's times, the most they will pay (or the least they will take), and swap or not.
- **Deadline**: when the plan must have enough people. It is separate from when the plan happens.

Stages today: `open → happening → confirmed → handover → done`, then vouching.

## Product rules

- Enough never holds money. A payment partner (Stripe Connect, planned) holds it and releases it at handover.
- Trust comes from ID checks, handover codes, box photos and vouches from people in the same plan. No stars, no free-text reviews at launch.
- The exact address shows only to people who are in, once the plan is happening.
- Plain words. Say "held by our payment partner", not "escrow".
- Demo data only today: every person, provider and place is synthetic. The cast is Kemi, Tunde, Grace and Edem plus sample neighbours.

The full open-plan design (anyone can start anything) is in `.kiro/specs/open-plans/`.
