// Sample plans and the words the app shows for them, ported from index.html.
// Every neighbour, provider and place is made up.
import type { Agg, Pledge, Reason, Terms, Window } from './match';
import { previewTerms } from './match';

// Demo clock: Thursday 10 December 2026, 4.20 pm in London.
// London is on GMT in December, so the UTC getters below give London time.
export const DEMO_NOW = Date.UTC(2026, 11, 10, 16, 20);
const at = (day: number, h: number, mi = 0) => new Date(Date.UTC(2026, 11, day, h, mi)).toISOString();

export const NAMES = ['Ada', 'Bola', 'Chen', 'Dami', 'Esi', 'Femi', 'Grace', 'Hana', 'Ife', 'Jude', 'Kofi',
  'Lola', 'Maya', 'Nia', 'Ola', 'Priya', 'Rae', 'Sol', 'Tayo', 'Uche'];

const savedHoursAgo = (h: number) => new Date(DEMO_NOW - h * 3600e3).toISOString();

function seedBarber(): Agg {
  const times: [number, number][] = [[9, 0], [9, 30], [10, 0], [10, 30], [11, 0], [11, 30], [12, 0], [12, 30]];
  const windows: Window[] = times.map(([h, m]) => {
    const id = 'w-' + String(h).padStart(2, '0') + String(m).padStart(2, '0');
    const s = at(13, h, m);
    return { id, startsAt: s, endsAt: new Date(Date.parse(s) + 30 * 60e3).toISOString() };
  });
  const offerId = 'offer-trims-1';
  const pledges: Pledge[] = windows.slice(0, 7).map((w, i) => ({
    participantId: 'n' + (i + 1), name: NAMES[i], sample: true, maxPriceMinor: 1800, windowIds: [w.id],
    firstSavedAt: savedHoursAgo(9 - i), updatedAt: savedHoursAgo(9 - i), status: 'active',
  }));
  return {
    proposal: {
      slug: 'sunday-trims-brixton', title: 'Sunday trims in Brixton', kind: 'appointment', area: 'Brixton',
      item: 'a trim', unitLabel: 'trim', providerName: "Kemi's Barbers", providerNoun: 'barber',
      where: 'Brixton, SW2', groupNoun: 'people', personNoun: 'person',
    },
    windows,
    offer: { id: offerId, version: 1, priceMinor: 1800, currency: 'GBP', minParticipants: 8, closesAt: at(11, 18), status: 'open' },
    slots: windows.map((w) => ({ id: 'trim-' + w.id.slice(2), offerId, windowId: w.id, capacity: 1 })),
    pledges,
    reservations: [],
  };
}

function seedVeg(): Agg {
  const windows: Window[] = [
    { id: 'w-fri', label: 'Friday evening', startsAt: at(11, 17), endsAt: at(11, 19) },
    { id: 'w-sat', label: 'Saturday', startsAt: at(12, 11), endsAt: at(12, 13) },
  ];
  const offerId = 'offer-veg-1';
  const pledges: Pledge[] = Array.from({ length: 19 }, (_, i) => ({
    participantId: 'h' + (i + 1), name: NAMES[i], sample: true, maxPriceMinor: 1200, windowIds: ['w-sat'],
    firstSavedAt: savedHoursAgo(30 - i), updatedAt: savedHoursAgo(30 - i), status: 'active',
  }));
  return {
    proposal: {
      slug: 'veg-box-our-street', title: 'A veg box for our street', kind: 'group', area: 'Herne Hill',
      item: 'one box', unitLabel: 'box', providerName: 'Loughborough Farm', providerNoun: 'farm',
      where: 'Herne Hill, SE24', groupNoun: 'households', personNoun: 'household',
    },
    windows,
    offer: { id: offerId, version: 1, priceMinor: 1200, currency: 'GBP', minParticipants: 20, closesAt: at(11, 18), status: 'open' },
    slots: [{ id: 'veg-sat', offerId, windowId: 'w-sat', capacity: 24 }],
    pledges,
    reservations: [],
  };
}

export const SEEDS: Record<string, () => Agg> = {
  'sunday-trims-brixton': seedBarber,
  'veg-box-our-street': seedVeg,
};
export const ORDER = Object.keys(SEEDS);

/** Look and words for each plan that are not part of the matching rules. */
export type PlanMeta = {
  thumb: string;
  hero: string;
  hostPhoto: string;
  host: string;
  hostFace?: string;
  verb: string;
  itemIcon: 'cut' | 'box';
  timeIcon: 'clock' | 'cal';
  start: Terms;
  distance: string;
  pay: string;
  how: [string, string][];
};
export const META: Record<string, PlanMeta> = {
  'sunday-trims-brixton': {
    thumb: 'barber3', hero: 'hero_barber', hostPhoto: 'barber2', host: 'Kemi', hostFace: 'kemi', verb: 'opens',
    itemIcon: 'cut', timeIcon: 'clock', start: { maxPriceMinor: 1800, windowIds: ['w-1000'] },
    distance: '0.4 mi', pay: 'Pay at the chair',
    how: [
      ['Set your terms', 'Pick a time and the most you would pay.'],
      ['Kemi needs 8', 'If 8 people match by Friday 6 pm, Kemi opens.'],
      ['Confirm your place', 'Pay at the chair. Nothing is taken now.'],
    ],
  },
  'veg-box-our-street': {
    thumb: 'veg3', hero: 'hero_veg', hostPhoto: 'veg2', host: 'The farm', verb: 'delivers', itemIcon: 'box',
    timeIcon: 'cal', start: { maxPriceMinor: 1200, windowIds: ['w-fri'] }, distance: '0.2 mi', pay: 'Pay at pickup',
    how: [
      ['Set your terms', 'Pick a pickup day and the most you would pay.'],
      ['The farm needs 20', 'If 20 households match by Friday 6 pm, it delivers.'],
      ['Collect your box', 'Pay at pickup. Nothing is taken now.'],
    ],
  },
};

/** Ideas neighbours could make next. Not live plans yet. */
export const IDEAS = [
  { photo: 'yoga2', title: 'Sunset yoga', place: 'Brockwell Park · Wed', price: '£8', item: 'a class', when: '7 pm', budget: '£8', n: 9, m: 12, faces: ['nia', 'priya', 'maya'] },
  { photo: 'skip1', title: 'Bin cleaning for our road', place: 'Railton Road · monthly', price: '£4', item: 'clean bins', when: 'once a month', budget: '£4', n: 11, m: 15, faces: ['ola', 'grace', 'kofi'] },
  { photo: 'foot2', title: 'Football for under-9s', place: "Myatt's Fields · Saturdays", price: '£6', item: 'a place for my child', when: '10 am', budget: '£6', n: 10, m: 10, faces: ['bola', 'femi', 'ife'] },
  { photo: 'coffee2', title: 'A coffee van at the station', place: 'Herne Hill · weekdays', price: '£3', item: 'a flat white', when: '7.30 am', budget: '£3', n: 22, m: 30, faces: ['hana', 'jude', 'lola'] },
  { photo: 'bread1', title: 'Friday bread drop', place: 'Coldharbour Lane · Fridays', price: '£4', item: 'a sourdough loaf', when: 'Friday', budget: '£4', n: 18, m: 25, faces: ['esi', 'dami', 'rae'] },
  { photo: 'bike1', title: 'Bike repair morning', place: 'Loughborough Jn · Sunday', price: '£15', item: 'a bike check', when: '11 am', budget: '£15', n: 4, m: 10, faces: ['sol', 'maya'] },
];

// ---------- words ----------
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const pad = (n: number) => String(n).padStart(2, '0');

export const word = (n: number) => WORDS[n] ?? String(n);
export const money = (minor: number) => '£' + (minor % 100 === 0 ? String(minor / 100) : (minor / 100).toFixed(2));
export function fmtTime(iso: string) {
  const d = new Date(iso);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  const ap = h < 12 ? 'am' : 'pm';
  return m === 0 ? `${h % 12 || 12} ${ap}` : `${h % 12 || 12}.${pad(m)} ${ap}`;
}
export const fmtClock = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};
export const fmtWeekday = (iso: string) => DAYS[new Date(iso).getUTCDay()];
export const fmtShortDate = (iso: string) => {
  const d = new Date(iso);
  return `${DAYS[d.getUTCDay()].slice(0, 3)} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`;
};
export const fmtLongDate = (iso: string) => {
  const d = new Date(iso);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};
export const dayNum = (iso: string) => new Date(iso).getUTCDate();
export const daysFromNow = (iso: string) => Math.round((Date.parse(iso.slice(0, 10)) - Date.parse(new Date(DEMO_NOW).toISOString().slice(0, 10))) / 864e5);

export const listOr = (a: string[]) => (a.length <= 1 ? a[0] ?? '' : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1]);
export const listAnd = (a: string[]) => (a.length <= 1 ? a[0] ?? '' : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

export const winById = (a: Agg, id: string) => a.windows.find((w) => w.id === id)!;
export const slotById = (a: Agg, id: string) => a.slots.find((s) => s.id === id)!;
export const winLabel = (a: Agg, w: Window) => (a.proposal.kind === 'group' ? w.label ?? fmtWeekday(w.startsAt) : fmtTime(w.startsAt));
export const winLong = (_a: Agg, w: Window) => `${fmtTime(w.startsAt)} – ${fmtTime(w.endsAt)}`;
export const sortedWins = (a: Agg, ids: string[]) =>
  ids.slice().sort((x, y) => Date.parse(winById(a, x).startsAt) - Date.parse(winById(a, y).startsAt));

export function placeText(a: Agg, slotId: string) {
  const w = winById(a, slotById(a, slotId).windowId);
  return a.proposal.kind === 'group'
    ? `${fmtWeekday(w.startsAt)} pickup, ${winLong(a, w)}`
    : `${fmtWeekday(w.startsAt)} at ${fmtTime(w.startsAt)}`;
}

function offeredPhrase(a: Agg) {
  const ws = a.slots.filter((s) => s.offerId === a.offer?.id).map((s) => winById(a, s.windowId));
  if (!ws.length) return 'no times yet';
  if (a.proposal.kind === 'group') return listAnd(ws.map((w) => `${fmtWeekday(w.startsAt)} pickup`));
  return `${fmtWeekday(ws[0].startsAt)}, ${fmtTime(ws[0].startsAt)} to ${fmtTime(ws[ws.length - 1].endsAt)}`;
}

export type Fix = { label: string; terms: Terms; short: string };
export type Copy = { tone: 'ok' | 'warn' | 'info' | 'off'; t: string; s?: string; who?: string };

/** One change that would make the draft fit, if there is one. */
export function findFix(a: Agg, draft: Terms, r: Reason, now: number): Fix | null {
  if (r.code === 'PRICE_TOO_HIGH')
    return { label: `Raise to ${money(r.need)}`, terms: { maxPriceMinor: r.need, windowIds: draft.windowIds }, short: money(r.need) };
  if (r.code === 'TIME_NOT_OFFERED' || r.code === 'COMPATIBLE_SLOT_FULL') {
    const cand = a.slots
      .filter((s) => s.offerId === a.offer?.id)
      .sort((x, y) => Date.parse(winById(a, x.windowId).startsAt) - Date.parse(winById(a, y.windowId).startsAt))
      .map((s) => s.windowId);
    for (const wid of cand) {
      if (draft.windowIds.length === 1 && draft.windowIds[0] === wid) continue;
      const t = { maxPriceMinor: draft.maxPriceMinor, windowIds: [wid] };
      if (previewTerms(a, t, now).slotId) {
        const w = winById(a, wid);
        return {
          label: a.proposal.kind === 'group' ? `Switch to ${fmtWeekday(w.startsAt)}` : `Try ${winLabel(a, w)}`,
          terms: t,
          short: winLabel(a, w),
        };
      }
    }
  }
  return null;
}

/** Plain words for a reason. `who` is the neighbour holding a full slot. */
export function reasonCopy(a: Agg, r: Reason, fix: Fix | null, holder?: string): Copy {
  const P = a.proposal;
  switch (r.code) {
    case 'NO_OFFER':
      return { tone: 'off', t: 'Waiting for a provider offer.' };
    case 'OFFER_CLOSED':
      return { tone: 'off', t: 'This offer has closed.', s: r.confirmed ? 'Your demo place has expired with the offer.' : 'No more terms or places can be added.' };
    case 'PRICE_TOO_HIGH':
      return { tone: 'warn', t: `The ${P.providerNoun} needs ${money(r.need)} per ${P.unitLabel}. Your most is ${money(r.max)}.` };
    case 'TIME_NOT_OFFERED':
      return { tone: 'warn', t: `This ${P.providerNoun}’s offer is for ${offeredPhrase(a)}.`, s: fix ? `${fix.short} still has room.` : undefined };
    case 'COMPATIBLE_SLOT_FULL': {
      const labels = sortedWins(a, r.windowIds).map((id) => winLabel(a, winById(a, id)));
      const s = fix ? `${fix.short} is still open.` : 'Add another time or wait for a place.';
      if (P.kind === 'group') return { tone: 'warn', t: `The ${listAnd(labels)} pickup is full in this plan.`, s };
      if (labels.length === 1 && holder) return { tone: 'warn', t: `The ${labels[0]} chair is taken by`, who: holder, s };
      return { tone: 'warn', t: labels.length === 1 ? `The ${labels[0]} slot is full in this plan.` : `The ${listAnd(labels)} slots are full in this plan.`, s };
    }
    case 'NEEDS_MORE_MATCHES':
      return { tone: 'info', t: `Your terms fit. The plan needs ${word(r.short)} more ${r.short === 1 ? P.personNoun : P.groupNoun}.`, s: `Your place: ${placeText(a, r.slotId)}.` };
    case 'READY':
      return { tone: 'ok', t: `Terms saved. Enough ${P.groupNoun} match.`, s: `Your place: ${placeText(a, r.slotId)}. Review it before you confirm.` };
    case 'CONFIRMED':
      return { tone: 'ok', t: 'Your demo place is confirmed.', s: `${placeText(a, r.slotId)}. To change your terms, reset this example.` };
  }
}
