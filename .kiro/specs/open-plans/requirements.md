# Requirements: open plans (anyone can start anything)

## Introduction

Today the app lets people pick from preset things (a trim, a veg box, some space, a van). This feature replaces those lists with open parts that anyone fills in. One engine of slots, terms and a deadline then runs every kind of plan: group buys, pop-ups, crews with roles, offers, swaps, shared costs, recurring plans and help asks. Source: `docs/system.md` on branch `docs-system`.

## Requirement 1: one plan model

**User story:** As a starter, I want every plan to be built from the same parts, so that I can start any kind of plan, not only a preset one.

1. THE system SHALL represent every plan as a what, a starter, a gate (who can join), one or more slot groups, times, a deadline, a place, an exchange per slot and rules.
2. WHEN a plan is a Join plan THEN THE system SHALL model it as one slot group of Joiners with a minimum and a maximum.
3. WHEN a plan is a Crew plan THEN THE system SHALL model it as one slot group per role, each with its own need.
4. WHERE a slot group is marked not required, THE system SHALL let the plan go ahead without it.

## Requirement 2: free-text parts

**User story:** As a starter, I want to type what I want, need or have, so that I am not limited to a list.

1. THE system SHALL accept free text for the what, each slot label and each "I've got" item.
2. THE system SHALL treat category and role kind as optional suggestions.
3. WHEN a person types the first words "I want", "I need" or "I've got" THEN THE system SHALL set the default shape (Join, Crew or help ask, Offer) and let every part be changed after.
4. IF the system cannot read a part of the typed sentence THEN THE system SHALL ask one plain question for that part.

## Requirement 3: terms and matching

**User story:** As a joiner, I want to set my own terms, so that I only join plans that fit me.

1. THE system SHALL let each person set their times, the most they will pay or the least they will take, swap or not, how far they will go and how many they want.
2. THE system SHALL count a person as fitting a slot only WHEN every term overlaps the plan.
3. WHEN places have limited room THEN THE system SHALL seat people first come, first served, and move an earlier person to another time IF that seats more people.
4. WHEN a person does not fit THEN THE system SHALL name the term that blocks them and the smallest change that fixes it.
5. WHILE a plan is Filling, THE system SHALL show a forecast of the result before the person saves their terms.

## Requirement 4: life of a plan

**User story:** As anyone in a plan, I want clear stages, so that I know when money moves and what I can still change.

1. THE system SHALL move a plan through Draft, Open, Filling, Happening, Confirm, Handover, Done and Vouch.
2. WHEN the minimum is met before the deadline THEN THE system SHALL mark the plan Happening and ask each person to confirm.
3. WHEN the deadline passes below the minimum THEN THE system SHALL mark the plan Failed and release every hold.
4. WHEN the starter cancels THEN THE system SHALL mark the plan Cancelled, tell everyone why and refund by the cancel rules.
5. WHEN someone drops out after Confirm THEN THE system SHALL offer the place to the next waitlisted person for 2 hours.
6. WHERE the starter extends the deadline, THE system SHALL allow at most 2 extensions of up to 7 days each and let everyone leave free.
7. WHEN one side reports a problem from Confirm to 72 hours after Done THEN THE system SHALL mark the plan Disputed and keep held money held.
8. THE system SHALL record every state change in an event log.

## Requirement 5: money never held by Enough

**User story:** As a joiner, I want my money held by a payment partner, so that I only pay when the plan really happens.

1. THE system SHALL hold payments with the payment partner (Stripe Connect), never in an Enough account.
2. WHEN a person confirms THEN THE system SHALL authorise their payment without taking it.
3. WHEN a handover step is confirmed by both sides THEN THE system SHALL release the payout for that step.
4. IF a plan fails or is cancelled in time THEN THE system SHALL cancel the hold or refund the charge.
5. THE system SHALL record swaps and credits in its own ledger only, and SHALL NOT turn credits into cash.

## Requirement 6: trust

**User story:** As a neighbour, I want to know the people I meet are real, so that I feel safe.

1. THE system SHALL require an ID check before a person joins a crew role, a plan with a handover at a home, or a paid-out slot.
2. THE system SHALL store only "checked: yes" and a date, never the ID image.
3. WHEN items change hands THEN THE system SHALL use a 4-digit code per side and box photos.
4. THE system SHALL let only people from the same Done plan vouch, using fixed tags.
5. WHILE a plan is not Happening, THE system SHALL show only the area, not the exact address.

## Requirement 7: start anything builder

**User story:** As a starter, I want plain questions one at a time, so that I can set up any plan without knowing the parts.

1. THE system SHALL ask the 12 builder questions in order: what, who it is for, as you or a business, how many, same or different jobs, when, where, what changes hands, how much, deadline, who can join, check it.
2. THE system SHALL fill the sentence at the top as each answer comes in.
3. THE system SHALL let any question be skipped and show its default.
4. THE system SHALL keep the three first words as quick starts.

## Requirement 8: abuse limits

**User story:** As the operator, I want limits on bad plans, so that the app stays safe to use.

1. THE system SHALL allow a new account at most 2 open plans, and a business at most 5 per area.
2. WHEN a plan gets 3 reports THEN THE system SHALL hide it until reviewed.
3. WHEN a person has 2 no-shows in 90 days THEN THE system SHALL ask for a small deposit to confirm.
4. IF a what or a declared item is on the banned list THEN THE system SHALL stop the plan.
