// Plans saved on the phone, so they survive closing the app.
// iOS and Android: one JSON file in the app's documents folder (expo-file-system).
// Web: localStorage.
// Only plans you started or are part of are kept; the rest come fresh from the seeds.
// Swap loadSaved / writeSaved for Neon calls later: the store only talks to these two.
import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { YOU, heldFor, myPledge, slotOf, waitingIn, type Agg, type Plan } from './match';

/** Bump when the saved shape changes; older saves are then ignored. */
const VERSION = 1;
const NAME = 'enough-plans.json';

export type Saved = { v: number; plans: Record<string, Plan>; aggs: Record<string, Agg>; order: string[] };

/** Is this plan yours to keep: you started it, are in it, wait for it, or have a place held. */
export const isMine = (p: Plan) => p.ownerId === YOU || !!slotOf(p, YOU) || !!waitingIn(p, YOU) || !!heldFor(p, YOU);

/** What to keep from the whole store. */
export function pick(plans: Record<string, Plan>, aggs: Record<string, Agg>, order: string[]): Saved {
  return {
    v: VERSION,
    plans: Object.fromEntries(Object.entries(plans).filter(([, p]) => isMine(p))),
    aggs: Object.fromEntries(Object.entries(aggs).filter(([, a]) => !!myPledge(a))),
    order,
  };
}

const file = () => new File(Paths.document, NAME);

async function readText(): Promise<string | null> {
  if (Platform.OS === 'web') return typeof localStorage === 'undefined' ? null : localStorage.getItem(NAME);
  const f = file();
  return f.exists ? f.text() : null;
}

/** The last save, or null when there is none or it can't be read. */
export async function loadSaved(): Promise<Saved | null> {
  try {
    const text = await readText();
    if (!text) return null;
    const s = JSON.parse(text) as Saved;
    if (s?.v !== VERSION || typeof s.plans !== 'object' || typeof s.aggs !== 'object' || !Array.isArray(s.order)) return null;
    return s;
  } catch (e) {
    console.warn('Could not read saved plans', e);
    return null;
  }
}

// writes run one after another, so an older save never lands after a newer one
let queue: Promise<void> = Promise.resolve();
export function writeSaved(s: Saved): Promise<void> {
  queue = queue.then(() => write(JSON.stringify(s)));
  return queue;
}

async function write(text: string) {
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(NAME, text);
      return;
    }
    const f = file();
    if (!f.exists) f.create();
    await f.write(text);
  } catch (e) {
    console.warn('Could not save plans', e);
  }
}
