import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { DEMO_NOW, SEEDS } from './demo';
import { confirmPlace, match, myPledge, myReservation, reasonFor, saveTerms, withdrawTerms, type Agg, type Terms } from './match';

// In-memory plan state for the demo. Swap this for Neon later: the screens only
// talk to the functions below, never to the aggregate directly.

type Store = {
  now: number;
  aggs: Record<string, Agg>;
  save: (slug: string, t: Terms) => void;
  withdraw: (slug: string) => void;
  confirm: (slug: string) => boolean;
  reset: (slug: string) => void;
};

const Ctx = createContext<Store | null>(null);
const seedAll = () => Object.fromEntries(Object.entries(SEEDS).map(([k, f]) => [k, f()]));

export function StoreProvider({ children }: { children: ReactNode }) {
  const [aggs, setAggs] = useState<Record<string, Agg>>(seedAll);
  const now = DEMO_NOW;
  const put = useCallback((slug: string, f: (a: Agg) => Agg | null) => {
    setAggs((all) => {
      const cur = all[slug];
      if (!cur) return all;
      const next = f(cur);
      return next ? { ...all, [slug]: next } : all;
    });
  }, []);

  const value = useMemo<Store>(
    () => ({
      now,
      aggs,
      save: (slug, t) => put(slug, (a) => saveTerms(a, t, now)),
      withdraw: (slug) => put(slug, (a) => withdrawTerms(a, now)),
      confirm: (slug) => {
        const a = aggs[slug];
        const ok = !!a && !!confirmPlace(a, now);
        if (ok) put(slug, (x) => confirmPlace(x, now));
        return ok;
      },
      reset: (slug) => put(slug, () => SEEDS[slug]()),
    }),
    [aggs, now, put],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore needs <StoreProvider>');
  return v;
}

/** Everything a screen needs to know about one plan. */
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
