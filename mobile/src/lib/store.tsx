import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { DEMO_NOW, SEEDS } from './demo';
import { CREW_SEEDS, OPEN_SEEDS, type Have } from './crews';
import { RULES } from './rules';
import {
  YOU,
  advance,
  buildPlan,
  cancelPlan,
  checkTake,
  exchangeOf,
  extendDeadline,
  goAnyway,
  joinWaitlist,
  leaveSlot,
  letFail,
  shareAt,
  confirmPlace,
  match,
  myPledge,
  myReservation,
  planStatus,
  reasonFor,
  saveTerms,
  slotOf,
  takeSlot,
  withdrawTerms,
  type Agg,
  type Ask,
  type Draft,
  type Plan,
  type PlanReason,
  type Role,
  type Stage,
  type Terms,
} from './match';

// In-memory state for the demo. Swap this for Neon later: the screens only
// talk to the functions below, never to the state directly.
//
// Two kinds of plan live here, on one engine:
//   aggs:  Join plans with a provider offer (full matcher in match.ts)
//   plans: Crews, and plans started in the composer (the shared Plan model)

export type Me = { id: string; name: string; idChecked: boolean; haves: Have[] };
export type Room = {
  ticks: Record<string, boolean>;
  said?: 'in' | 'question' | 'no';
  handover?: { day: string; time: string };
  photos: boolean[];
  vouches: Record<string, string[]>;
};
const emptyRoom = (): Room => ({ ticks: {}, photos: [false, false, false], vouches: {} });


type Store = {
  now: number;
  aggs: Record<string, Agg>;
  plans: Record<string, Plan>;
  order: string[];
  me: Me;
  rooms: Record<string, Room>;
  save: (slug: string, t: Terms) => void;
  withdraw: (slug: string) => void;
  confirm: (slug: string) => boolean;
  reset: (slug: string) => void;
  /** Publish what the start anything builder made. Returns the new plan's id. */
  publish: (d: Draft) => string;
  take: (id: string, role: Role) => PlanReason;
  /** Leave, or drop out. Someone waiting takes your place. */
  leave: (id: string) => void;
  wait: (id: string, role: Role) => boolean;
  /** Starter only. */
  goAnyway: (id: string) => boolean;
  letFail: (id: string) => boolean;
  cancel: (id: string) => boolean;
  extend: (id: string, days: number) => boolean;
  step: (id: string, to: Stage) => boolean;
  checkId: () => void;
  setHaves: (h: Have[]) => void;
  room: (id: string, f: (r: Room) => Room) => void;
};

const Ctx = createContext<Store | null>(null);
const seedAll = () => Object.fromEntries(Object.entries(SEEDS).map(([k, f]) => [k, f()]));
const PLAN_SEEDS = { ...OPEN_SEEDS, ...CREW_SEEDS };
const seedCrews = () => Object.fromEntries(Object.entries(PLAN_SEEDS).map(([k, f]) => [k, f()]));

/** Your terms for a slot: free across the whole plan, at the price it shows you now. */
export function myAsk(plan: Plan, role: Role, idChecked = false): Ask {
  const slot = plan.slots.find((s) => s.role === role && s.filledBy.length < Math.max(s.max ?? s.need, s.need)) ?? plan.slots.find((s) => s.role === role);
  const ex = slot ? exchangeOf(plan, slot) : { type: 'pay_in' as const, amountMinor: plan.pay.priceMinor };
  const priceMinor = ex.type === 'split' ? shareAt(ex.totalMinor ?? 0, (slot?.filledBy.length ?? 0) + 1) : ex.amountMinor;
  return { personId: YOU, role, span: plan.span, priceMinor, swap: ex.type === 'mix' || ex.type === 'swap', idChecked };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [aggs, setAggs] = useState<Record<string, Agg>>(seedAll);
  const [plans, setPlans] = useState<Record<string, Plan>>(seedCrews);
  const [order, setOrder] = useState<string[]>(() => Object.keys(PLAN_SEEDS));
  const [me, setMe] = useState<Me>({ id: YOU, name: 'Edem', idChecked: false, haves: ['space'] });
  const [rooms, setRooms] = useState<Record<string, Room>>({});
  const now = DEMO_NOW;
  const put = useCallback((slug: string, f: (a: Agg) => Agg | null) => {
    setAggs((all) => {
      const cur = all[slug];
      if (!cur) return all;
      const next = f(cur);
      return next ? { ...all, [slug]: next } : all;
    });
  }, []);

  /** Run a plan change; keep it only when the engine allows it. */
  const change = (id: string, f: (p: Plan) => Plan | null) => {
    const next = plans[id] && f(plans[id]);
    if (next) setPlans((all) => ({ ...all, [id]: next }));
    return !!next;
  };

  const value = useMemo<Store>(
    () => ({
      now,
      aggs,
      plans,
      order,
      me,
      rooms,
      save: (slug, t) => put(slug, (a) => saveTerms(a, t, now)),
      withdraw: (slug) => put(slug, (a) => withdrawTerms(a, now)),
      confirm: (slug) => {
        const a = aggs[slug];
        const ok = !!a && !!confirmPlace(a, now);
        if (ok) put(slug, (x) => confirmPlace(x, now));
        return ok;
      },
      reset: (slug) => put(slug, () => SEEDS[slug]()),
      publish: (d) => {
        const id = `mine-${order.length + 1}`;
        const plan = buildPlan(id, d, YOU, RULES.area, now);
        setPlans((all) => ({ ...all, [id]: plan }));
        setOrder((o) => [id, ...o]);
        return id;
      },
      take: (id, role) => {
        const plan = plans[id];
        if (!plan) return { code: 'CLOSED' };
        const r = takeSlot(plan, myAsk(plan, role, me.idChecked), now);
        if (r.reason.code === 'OK') setPlans((all) => ({ ...all, [id]: r.plan }));
        return r.reason;
      },
      leave: (id) => plans[id] && setPlans((all) => ({ ...all, [id]: leaveSlot(all[id], YOU, now) })),
      wait: (id, role) => change(id, (p) => joinWaitlist(p, YOU, role, now)),
      goAnyway: (id) => change(id, (p) => goAnyway(p, YOU, now)),
      letFail: (id) => change(id, (p) => letFail(p, YOU, now)),
      cancel: (id) => change(id, (p) => cancelPlan(p, YOU, now)),
      extend: (id, days) => change(id, (p) => extendDeadline(p, YOU, days, now)),
      step: (id, to) => {
        const next = plans[id] && advance(plans[id], to);
        if (next) setPlans((all) => ({ ...all, [id]: next }));
        return !!next;
      },
      checkId: () => setMe((m) => ({ ...m, idChecked: true })),
      setHaves: (haves) => setMe((m) => ({ ...m, haves })),
      room: (id, f) => setRooms((all) => ({ ...all, [id]: f(all[id] ?? emptyRoom()) })),
    }),
    [aggs, plans, order, me, rooms, now, put],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore needs <StoreProvider>');
  return v;
}

/** Everything a screen needs to know about one Join plan with an offer. */
export function usePlan(slug: string) {
  const { aggs, now } = useStore();
  const agg = aggs[slug];
  return useMemo(() => {
    if (!agg) return null;
    const saved = match(agg, now);
    const mine = myPledge(agg);
    return { agg, now, saved, mine, reservation: myReservation(agg), myReason: mine ? reasonFor(saved, mine) : null };
  }, [agg, now]);
}

/** Everything a screen needs to know about one crew (or composer plan). */
export function useCrew(id: string) {
  const { plans, rooms, now, me } = useStore();
  const plan = plans[id];
  const room = rooms[id] ?? emptyRoom();
  return useMemo(() => {
    if (!plan) return null;
    const status = planStatus(plan, now);
    const mine = slotOf(plan, YOU);
    const can = (role: Role) => checkTake(plan, myAsk(plan, role, me.idChecked), now);
    return { plan, status, mine, room, can, now };
  }, [plan, room, now, me.idChecked]);
}
