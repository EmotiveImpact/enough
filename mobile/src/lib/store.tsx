import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadSaved, pick, writeSaved } from './saved';
import { DEMO_NOW, SEEDS } from './demo';
import { CREW_SEEDS, OPEN_SEEDS, type Have } from './crews';
import { RULES } from './rules';
import {
  YOU,
  acceptHold,
  advance,
  hasRoom,
  heldFor,
  settleHolds,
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

// State for the demo. Plans you start or join are saved on the phone
// (saved.ts) and loaded back when the app opens. Swap saved.ts for Neon
// later: the screens only talk to the functions below, never to the state.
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
  /** Leave, or drop out. Someone waiting has your place held. Also: pass on a place held for you. */
  leave: (id: string) => void;
  /** Say yes to a place held for you off the waitlist. */
  acceptHold: (id: string) => boolean;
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
  const slot = plan.slots.find((s) => s.role === role && hasRoom(s)) ?? plan.slots.find((s) => s.role === role);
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
  const [loaded, setLoaded] = useState(false);
  const now = DEMO_NOW;

  // Load what was saved on the phone over the fresh seeds, once.
  // shortcut: a tap in the first moment before the load lands is lost; fine for one local file, a server would merge.
  useEffect(() => {
    let live = true;
    loadSaved().then((s) => {
      if (!live) return;
      if (s) {
        setAggs((all) => ({ ...all, ...s.aggs }));
        setPlans((all) => {
          const merged = { ...all, ...s.plans };
          return Object.fromEntries(Object.entries(merged).map(([k, p]) => [k, settleHolds(p, now)]));
        });
        // keep the saved order, then any seed that is new since the save
        setOrder((o) => {
          const ids = new Set([...o, ...Object.keys(s.plans)]);
          const kept = s.order.filter((id) => ids.has(id));
          return [...kept, ...o.filter((id) => !kept.includes(id))];
        });
      }
      setLoaded(true);
    });
    return () => {
      live = false;
    };
  }, [now]);

  // Save after every change, once the saved copy is loaded (so seeds never overwrite it).
  useEffect(() => {
    if (loaded) writeSaved(pick(plans, aggs, order));
  }, [loaded, plans, aggs, order]);
  const put = useCallback((slug: string, f: (a: Agg) => Agg | null) => {
    setAggs((all) => {
      const cur = all[slug];
      if (!cur) return all;
      const next = f(cur);
      return next ? { ...all, [slug]: next } : all;
    });
  }, []);

  /** Run a plan change on the clock (holds that ran out pass on first); keep it only when the engine allows it. */
  const change = (id: string, f: (p: Plan) => Plan | null) => {
    const next = plans[id] && f(settleHolds(plans[id], now));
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
        let n = order.length + 1;
        while (plans[`mine-${n}`]) n++; // saved plans keep their ids
        const id = `mine-${n}`;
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
      leave: (id) => change(id, (p) => leaveSlot(p, YOU, now)),
      acceptHold: (id) => change(id, (p) => acceptHold(p, YOU, now)),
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
    const held = heldFor(plan, YOU)?.hold;
    const can = (role: Role) => checkTake(plan, myAsk(plan, role, me.idChecked), now);
    return { plan, status, mine, held, room, can, now };
  }, [plan, room, now, me.idChecked]);
}
