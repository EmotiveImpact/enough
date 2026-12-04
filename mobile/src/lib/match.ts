// The Enough. matching rules, ported from the clickable prototype (index.html).
// Pure functions only: no React, no storage, no clock. Pass `nowMs` in.
// Neighbours are matched to provider places with capacitated bipartite
// matching (augmenting paths), first-saved first.

export const YOU = 'you';

export type Window = { id: string; label?: string; startsAt: string; endsAt: string };
export type Slot = { id: string; offerId: string; windowId: string; capacity: number };
export type Pledge = {
  participantId: string;
  name?: string;
  sample?: boolean;
  maxPriceMinor: number;
  windowIds: string[];
  firstSavedAt: string;
  updatedAt: string;
  status: 'active' | 'withdrawn';
};
export type Reservation = {
  id: string;
  participantId: string;
  offerId: string;
  offerVersion: number;
  slotId: string;
  status: 'active' | 'released';
};
export type Offer = {
  id: string;
  version: number;
  priceMinor: number;
  currency: 'GBP';
  minParticipants: number;
  closesAt: string;
  status: 'open' | 'closed';
};
export type Proposal = {
  slug: string;
  title: string;
  kind: 'appointment' | 'group';
  area: string;
  item: string;
  unitLabel: string;
  providerName: string;
  providerNoun: string;
  where: string;
  groupNoun: string;
  personNoun: string;
};
export type Agg = {
  proposal: Proposal;
  windows: Window[];
  offer: Offer | null;
  slots: Slot[];
  pledges: Pledge[];
  reservations: Reservation[];
};
export type Terms = { maxPriceMinor: number; windowIds: string[] };
export type Lifecycle = 'NO_OFFER' | 'CLOSED' | 'OPEN';

export type Match = {
  lifecycle: Lifecycle;
  interested: number;
  matched: number;
  confirmed: number;
  minimum: number;
  ready: boolean;
  alloc: Map<string, string>;
  pinned: Set<string>;
  slots: Slot[];
  held: Record<string, string[]>;
  room: Record<string, number>;
  offer: Offer | null;
};

export type Reason =
  | { code: 'NO_OFFER' }
  | { code: 'OFFER_CLOSED'; confirmed: boolean }
  | { code: 'CONFIRMED'; slotId: string }
  | { code: 'PRICE_TOO_HIGH'; need: number; max: number }
  | { code: 'TIME_NOT_OFFERED' }
  | { code: 'COMPATIBLE_SLOT_FULL'; windowIds: string[] }
  | { code: 'READY'; slotId: string }
  | { code: 'NEEDS_MORE_MATCHES'; slotId: string; short: number };

const startOf = (agg: Agg): Record<string, number> => {
  const st: Record<string, number> = {};
  agg.windows.forEach((w) => (st[w.id] = Date.parse(w.startsAt)));
  return st;
};

export function match(agg: Agg, nowMs: number): Match {
  const o = agg.offer;
  const st = startOf(agg);
  const minimum = o ? o.minParticipants : 0;
  const pledges = agg.pledges.filter((p) => p.status === 'active');
  const lifecycle: Lifecycle = !o
    ? 'NO_OFFER'
    : o.status !== 'open' || nowMs >= Date.parse(o.closesAt)
      ? 'CLOSED'
      : 'OPEN';
  const slots = (o ? agg.slots.filter((s) => s.offerId === o.id) : [])
    .slice()
    .sort((a, b) => st[a.windowId] - st[b.windowId] || a.id.localeCompare(b.id));
  const reservations = agg.reservations.filter(
    (r) => r.status === 'active' && !!o && r.offerId === o.id && r.offerVersion === o.version,
  );
  const room: Record<string, number> = {};
  slots.forEach((s) => (room[s.id] = s.capacity));
  const alloc = new Map<string, string>();
  const pinned = new Set<string>();
  reservations.forEach((r) => {
    pinned.add(r.participantId);
    alloc.set(r.participantId, r.slotId);
    room[r.slotId] = (room[r.slotId] || 0) - 1;
  });
  const queue = pledges
    .filter((p) => !pinned.has(p.participantId))
    .sort(
      (a, b) =>
        Date.parse(a.firstSavedAt) - Date.parse(b.firstSavedAt) ||
        a.participantId.localeCompare(b.participantId),
    );
  const edges = new Map<string, Slot[]>();
  queue.forEach((p) =>
    edges.set(
      p.participantId,
      o && p.maxPriceMinor >= o.priceMinor
        ? slots.filter((s) => p.windowIds.includes(s.windowId) && room[s.id] > 0)
        : [],
    ),
  );
  const held: Record<string, string[]> = {};
  slots.forEach((s) => (held[s.id] = []));

  const augment = (pid: string, seen: Set<string>): boolean => {
    for (const s of edges.get(pid) ?? []) {
      if (seen.has(s.id)) continue;
      seen.add(s.id);
      if (held[s.id].length < room[s.id]) {
        held[s.id].push(pid);
        alloc.set(pid, s.id);
        return true;
      }
      for (let i = 0; i < held[s.id].length; i++) {
        const q = held[s.id][i];
        if (augment(q, seen)) {
          held[s.id][i] = pid;
          alloc.set(pid, s.id);
          return true;
        }
      }
    }
    return false;
  };
  if (lifecycle === 'OPEN') queue.forEach((p) => augment(p.participantId, new Set()));

  const matched = lifecycle === 'OPEN' ? alloc.size : pinned.size;
  return {
    lifecycle,
    interested: pledges.length,
    matched,
    confirmed: pinned.size,
    minimum,
    ready: lifecycle === 'OPEN' && matched >= minimum,
    alloc,
    pinned,
    slots,
    held,
    room,
    offer: o,
  };
}

export function reasonFor(m: Match, p: Pledge): Reason {
  if (m.lifecycle === 'NO_OFFER' || !m.offer) return { code: 'NO_OFFER' };
  if (m.lifecycle === 'CLOSED') return { code: 'OFFER_CLOSED', confirmed: m.pinned.has(p.participantId) };
  if (m.pinned.has(p.participantId)) return { code: 'CONFIRMED', slotId: m.alloc.get(p.participantId) ?? '' };
  if (p.maxPriceMinor < m.offer.priceMinor)
    return { code: 'PRICE_TOO_HIGH', need: m.offer.priceMinor, max: p.maxPriceMinor };
  const offered = new Set(m.slots.map((s) => s.windowId));
  if (!p.windowIds.some((w) => offered.has(w))) return { code: 'TIME_NOT_OFFERED' };
  const slotId = m.alloc.get(p.participantId);
  if (!slotId) return { code: 'COMPATIBLE_SLOT_FULL', windowIds: p.windowIds.filter((w) => offered.has(w)) };
  if (m.ready) return { code: 'READY', slotId };
  return { code: 'NEEDS_MORE_MATCHES', slotId, short: m.minimum - m.matched };
}

export const myPledge = (a: Agg): Pledge | undefined =>
  a.pledges.find((p) => p.participantId === YOU && p.status === 'active');

export const myReservation = (a: Agg): Reservation | undefined =>
  a.reservations.find(
    (r) =>
      r.participantId === YOU &&
      r.status === 'active' &&
      !!a.offer &&
      r.offerId === a.offer.id &&
      r.offerVersion === a.offer.version,
  );

const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o)) as T;

/** What would happen if you saved these terms. Does not change `agg`. */
export function previewTerms(agg: Agg, terms: Terms, nowMs: number) {
  const a = clone(agg);
  let p = myPledge(a);
  if (p) {
    p.maxPriceMinor = terms.maxPriceMinor;
    p.windowIds = terms.windowIds.slice();
  } else {
    a.pledges = a.pledges.filter((x) => x.participantId !== YOU);
    p = {
      participantId: YOU,
      maxPriceMinor: terms.maxPriceMinor,
      windowIds: terms.windowIds.slice(),
      firstSavedAt: new Date(nowMs).toISOString(),
      updatedAt: new Date(nowMs).toISOString(),
      status: 'active',
    };
    a.pledges.push(p);
  }
  const projected = match(a, nowMs);
  return { projected, reason: reasonFor(projected, p), slotId: projected.alloc.get(YOU) ?? null };
}

export function validTerms(agg: Agg, t: Terms): string | null {
  const ids = new Set(agg.windows.map((w) => w.id));
  if (!t.windowIds.length || !t.windowIds.every((w) => ids.has(w))) return 'Pick at least one time.';
  if (!Number.isInteger(t.maxPriceMinor) || t.maxPriceMinor < 0) return 'Enter a budget of £0 or more.';
  return null;
}

/** Save (or replace) your terms. Returns a new aggregate. */
export function saveTerms(agg: Agg, terms: Terms, nowMs: number): Agg {
  const a = clone(agg);
  const iso = new Date(nowMs).toISOString();
  const p = myPledge(a);
  if (p) {
    p.maxPriceMinor = terms.maxPriceMinor;
    p.windowIds = terms.windowIds.slice();
    p.updatedAt = iso;
  } else {
    a.pledges = a.pledges.filter((x) => x.participantId !== YOU);
    a.pledges.push({ participantId: YOU, ...terms, windowIds: terms.windowIds.slice(), firstSavedAt: iso, updatedAt: iso, status: 'active' });
  }
  return a;
}

export function withdrawTerms(agg: Agg, nowMs: number): Agg {
  const a = clone(agg);
  const p = myPledge(a);
  if (p) {
    p.status = 'withdrawn';
    p.updatedAt = new Date(nowMs).toISOString();
  }
  return a;
}

/** Reserve your matched place. Returns null when you have no place to confirm. */
export function confirmPlace(agg: Agg, nowMs: number): Agg | null {
  const m = match(agg, nowMs);
  const slotId = m.alloc.get(YOU);
  if (!m.ready || !slotId || !agg.offer || myReservation(agg)) return null;
  const a = clone(agg);
  a.reservations.push({
    id: `r-${nowMs}`,
    participantId: YOU,
    offerId: agg.offer.id,
    offerVersion: agg.offer.version,
    slotId,
    status: 'active',
  });
  return a;
}

// ---------------------------------------------------------------------------
// Plans: one model for both modes.
//
//   join: many people want the same thing. One slot kind ("Joiner") that
//         needs N people. It happens when enough join.
//   crew: one person has a goal that needs different people. One slot per
//         role (Holder, Mover, ...). It happens when every role is filled.
//
// A plan is a sentence with slots, terms (a time window, a price or a swap)
// and a deadline. `planStatus` says what is still missing and whether the
// plan is happening. Join plans that have a provider offer keep the full
// matcher above; `fromAgg` shows them through this same model.

export type Mode = 'join' | 'crew';
export type Role = 'Joiner' | 'Holder' | 'Mover' | 'Maker' | 'Connector' | 'Backer';
export const CREW_ROLES: Role[] = ['Holder', 'Mover', 'Maker', 'Connector', 'Backer'];

/** The shared steps, in order. Both modes walk the same path. */
export type Stage = 'open' | 'happening' | 'confirmed' | 'handover' | 'done';
export const STAGES: Stage[] = ['open', 'happening', 'confirmed', 'handover', 'done'];

export type Span = { from: string; to: string };
/** What the plan offers. join: what each person pays. crew: what the plan pays per role. */
export type Pay = { priceMinor: number; swap: boolean };
export type PlanSlot = { id: string; role: Role; need: number; filledBy: string[] };
export type Plan = {
  id: string;
  mode: Mode;
  title: string;
  ownerId: string;
  area: string;
  span: Span;
  pay: Pay;
  deadline: string;
  slots: PlanSlot[];
  stage: Stage;
};

/**
 * Someone's terms for taking a slot.
 * `priceMinor` is the most they would pay (join) or the least they would take (crew).
 * `swap`: they would take a swap instead of money (crew only).
 */
export type Ask = { personId: string; role: Role; span: Span; priceMinor: number; swap: boolean };

export type PlanReason =
  | { code: 'CLOSED' }
  | { code: 'ROLE_NOT_IN_PLAN' }
  | { code: 'ROLE_FULL' }
  | { code: 'ALREADY_IN'; role: Role }
  | { code: 'TIME_DOES_NOT_FIT' }
  | { code: 'PRICE_TOO_HIGH'; need: number; max: number }
  | { code: 'ASK_TOO_HIGH'; offer: number; ask: number }
  | { code: 'OK' };

export type PlanStatus = {
  mode: Mode;
  /** People in (join) or roles filled (crew). */
  filled: number;
  total: number;
  missing: { role: Role; short: number }[];
  happening: boolean;
  closed: boolean;
};

const isFull = (s: PlanSlot) => s.filledBy.length >= s.need;

export function planStatus(plan: Plan, nowMs: number): PlanStatus {
  const missing = plan.slots.filter((s) => !isFull(s)).map((s) => ({ role: s.role, short: s.need - s.filledBy.length }));
  const allIn = missing.length === 0 && plan.slots.length > 0;
  const happening = allIn || plan.stage !== 'open';
  const closed = !happening && nowMs >= Date.parse(plan.deadline);
  const filled =
    plan.mode === 'join'
      ? plan.slots.reduce((n, s) => n + Math.min(s.filledBy.length, s.need), 0)
      : plan.slots.filter(isFull).length;
  const total = plan.mode === 'join' ? plan.slots.reduce((n, s) => n + s.need, 0) : plan.slots.length;
  return { mode: plan.mode, filled, total, missing, happening, closed };
}

/** Where a person sits in a plan, if anywhere. */
export const slotOf = (plan: Plan, personId: string) => plan.slots.find((s) => s.filledBy.includes(personId));

/** Would these terms get the slot? Does not change the plan. */
export function checkTake(plan: Plan, ask: Ask, nowMs: number): PlanReason {
  const mine = slotOf(plan, ask.personId);
  if (mine) return { code: 'ALREADY_IN', role: mine.role };
  if (planStatus(plan, nowMs).closed || plan.stage !== 'open') return { code: 'CLOSED' };
  const slots = plan.slots.filter((s) => s.role === ask.role);
  if (!slots.length) return { code: 'ROLE_NOT_IN_PLAN' };
  if (slots.every(isFull)) return { code: 'ROLE_FULL' };
  const covers = Date.parse(ask.span.from) <= Date.parse(plan.span.from) && Date.parse(ask.span.to) >= Date.parse(plan.span.to);
  if (!covers) return { code: 'TIME_DOES_NOT_FIT' };
  if (plan.mode === 'join') {
    if (ask.priceMinor < plan.pay.priceMinor) return { code: 'PRICE_TOO_HIGH', need: plan.pay.priceMinor, max: ask.priceMinor };
  } else if (ask.priceMinor > plan.pay.priceMinor && !(ask.swap && plan.pay.swap)) {
    return { code: 'ASK_TOO_HIGH', offer: plan.pay.priceMinor, ask: ask.priceMinor };
  }
  return { code: 'OK' };
}

/** Take a slot. When the last one fills, the plan is happening. */
export function takeSlot(plan: Plan, ask: Ask, nowMs: number): { plan: Plan; reason: PlanReason } {
  const reason = checkTake(plan, ask, nowMs);
  if (reason.code !== 'OK') return { plan, reason };
  const next = clone(plan);
  next.slots.find((s) => s.role === ask.role && !isFull(s))!.filledBy.push(ask.personId);
  if (planStatus({ ...next, stage: 'open' }, nowMs).missing.length === 0) next.stage = 'happening';
  return { plan: next, reason };
}

/** Leave your slot. Only while the plan is still open. */
export function leaveSlot(plan: Plan, personId: string): Plan {
  if (plan.stage !== 'open') return plan;
  const next = clone(plan);
  next.slots.forEach((s) => (s.filledBy = s.filledBy.filter((p) => p !== personId)));
  return next;
}

/** Move to the next shared step. Returns null if `to` is not the next one. */
export function advance(plan: Plan, to: Stage): Plan | null {
  if (STAGES.indexOf(to) !== STAGES.indexOf(plan.stage) + 1) return null;
  if (plan.stage === 'open') return null; // only filling the slots makes a plan happen
  return { ...clone(plan), stage: to };
}

/** A Join plan with a provider offer, seen through the shared plan model. */
export function fromAgg(agg: Agg, nowMs: number): Plan {
  const m = match(agg, nowMs);
  const starts = agg.windows.map((w) => Date.parse(w.startsAt));
  const ends = agg.windows.map((w) => Date.parse(w.endsAt));
  const iso = (n: number) => new Date(n).toISOString();
  return {
    id: agg.proposal.slug,
    mode: 'join',
    title: agg.proposal.title,
    ownerId: 'provider',
    area: agg.proposal.area,
    span: { from: iso(Math.min(...starts)), to: iso(Math.max(...ends)) },
    pay: { priceMinor: agg.offer?.priceMinor ?? 0, swap: false },
    deadline: agg.offer?.closesAt ?? iso(nowMs),
    slots: [{ id: 'join', role: 'Joiner', need: m.minimum, filledBy: [...m.alloc.keys()] }],
    stage: myReservation(agg) ? 'confirmed' : m.ready ? 'happening' : 'open',
  };
}
