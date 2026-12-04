// The answers to the open questions in docs/system.md (section 10), in one
// place. Change a line here to change how the whole app behaves.
// Money and ID checks are pretend in this build. Plans are saved on the phone (saved.ts).
import type { Draft, Plan, PlanRules } from './match';

export const RULES = {
  /** 1. Credits: off at launch. They could never be cashed out anyway. */
  credits: false,
  /** 2. Enough's fee on paid plans, in percent. None at first. */
  feePercent: 0,
  /** 3. Only ID-checked businesses can take money in (pay_in at a fixed price). */
  payInNeedsCheckedBusiness: true,
  /** 4. The first area. */
  area: 'South London',
  place: 'Herne Hill',
  /** 5. Under the minimum at the deadline: the starter can go anyway, else it fails and nobody pays. */
  goAnyway: true,
  goAnywayHours: 24,
  /** 6. No-show fee: off by default. The starter can turn it on. */
  noShowFeeMinor: 0,
  noShowFeeWhenOnMinor: 500,
  /** 7. Weekly plans pay per session. */
  perSession: true,
  /** 8. An ID check for any plan with a handover. */
  idForHandover: true,
  /** 9. No price cap on essentials. */
  priceCapMinor: null as number | null,
  /** 10. Paid boosts for businesses: off. */
  paidBoosts: false,
  /** Default deadline: this many hours before it starts. */
  deadlineHoursBefore: 48,
  /** When someone drops out, the first person waiting has this long to take the place. Then it passes on. */
  waitlistHoldHours: 2,
} as const;

export const defaultRules = (): PlanRules => ({
  goAnyway: RULES.goAnyway,
  goAnywayHours: RULES.goAnywayHours,
  noShowFeeMinor: RULES.noShowFeeMinor,
  perSession: RULES.perSession,
  holdHours: RULES.waitlistHoldHours,
});

/** A plan has a handover when things or help change hands between people: every crew and every offer. */
export const hasHandover = (p: Pick<Plan, 'mode' | 'verb'>) => p.mode === 'crew' || p.verb === 'got' || p.verb === 'need';

/** Rule 8: who must show ID before they take a slot. */
export const needsId = (p: Pick<Plan, 'mode' | 'verb' | 'gate'>) => p.gate === 'id' || (RULES.idForHandover && hasHandover(p));

/** Rule 3: can this starter charge people a fixed price? */
export const canTakePayment = (starter: Draft['starter'], idChecked: boolean) =>
  !RULES.payInNeedsCheckedBusiness || (starter === 'business' && idChecked);
