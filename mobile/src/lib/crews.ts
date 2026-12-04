// Sample crews, people and the words the app shows for them. Every person
// and place here is made up. Clock and date words come from demo.ts.
import type { IconName } from '@/components/Icon';
import { DEMO_NOW, fmtShortDate, money } from './demo';
import { exchangeOf, planStatus, shareAt, type Exchange, type Life, type Plan, type PlanReason, type Role } from './match';
import { RULES } from './rules';

const at = (day: number, h: number, mi = 0) => new Date(Date.UTC(2026, 11, day, h, mi)).toISOString();

export type Person = { name: string; full: string; face?: string; has: string; vouches: number };
export const PEOPLE: Record<string, Person> = {
  you: { name: 'You', full: 'Edem', has: 'has a garage', vouches: 23 },
  grace: { name: 'Grace', full: 'Grace Okafor', face: 'grace', has: 'organises the drive', vouches: 14 },
  tunde: { name: 'Tunde', full: 'Tunde Bello', face: 'tunde', has: 'has a van', vouches: 11 },
  femi: { name: 'Femi', full: 'Femi Adeyemi', face: 'femi', has: 'runs the coat drive', vouches: 9 },
  ola: { name: 'Ola', full: 'Ola Mensah', face: 'ola', has: 'keeps the bags', vouches: 6 },
};
export const person = (id: string): Person => PEOPLE[id] ?? { name: id, full: id, has: '', vouches: 0 };

export const ROLE: Record<Role, { icon: IconName; does: string; tile: string }> = {
  Joiner: { icon: 'plus', does: 'joins in', tile: 'Join' },
  Holder: { icon: 'home', does: 'keeps things safe', tile: 'Space' },
  Mover: { icon: 'truck', does: 'moves things', tile: 'Wheels' },
  Maker: { icon: 'wrench', does: 'makes or fixes', tile: 'Skill' },
  Connector: { icon: 'users', does: 'brings people in', tile: 'People' },
  Backer: { icon: 'heart', does: 'chips in money', tile: 'Cash' },
  Helper: { icon: 'arm', does: 'lends a hand', tile: 'Help' },
};

/** Things you can have. Each one points to the role it gives you. */
export type Have = 'space' | 'wheels' | 'days' | 'evenings' | 'tools' | 'skill' | 'arms' | 'cash';
export const HAVES: { key: Have; label: string; sub: string; icon: IconName; role: Role; photo?: string }[] = [
  { key: 'space', label: 'Space', sub: 'a garage, a shed', icon: 'home', role: 'Holder', photo: 'c_garage2' },
  { key: 'wheels', label: 'Wheels', sub: 'a car or a van', icon: 'truck', role: 'Mover', photo: 'c_van' },
  { key: 'days', label: 'Free days', sub: 'weekdays off', icon: 'cal', role: 'Connector' },
  { key: 'evenings', label: 'Evenings', sub: 'after 6 pm', icon: 'moon', role: 'Connector' },
  { key: 'tools', label: 'Tools', sub: 'a drill, a ladder', icon: 'wrench', role: 'Maker' },
  { key: 'skill', label: 'A skill', sub: 'sewing, fixing', icon: 'star', role: 'Maker', photo: 'bike1' },
  { key: 'arms', label: 'Strong arms', sub: 'lifting, carrying', icon: 'arm', role: 'Mover', photo: 'c_vols' },
  { key: 'cash', label: 'Some cash', sub: 'to chip in', icon: 'gbp', role: 'Backer' },
];

/** Your role mix: how many of your things point at each role, most first. */
export function roleMix(haves: Have[]): { role: Role; n: number }[] {
  const n: Partial<Record<Role, number>> = {};
  HAVES.filter((h) => haves.includes(h.key)).forEach((h) => (n[h.role] = (n[h.role] ?? 0) + 1));
  return (Object.entries(n) as [Role, number][]).map(([role, k]) => ({ role, n: k })).sort((a, b) => b.n - a.n);
}
export const rolesFor = (haves: Have[]) => new Set(roleMix(haves).map((m) => m.role));

export type CrewMeta = {
  thumb: string;
  hero: string;
  short: string;
  /** "Grace needs dry, lockable space for 40 boxes." */
  need: string;
  what: string;
  place: string;
  distance: string;
  roleNote: Partial<Record<Role, string>>;
  checklist: { id: string; label: string; sub: string; who: string; done?: boolean }[];
  note: { from: string; text: string; secs: number; photo?: string };
  inside: { photo: string; label: string }[];
};

export const CREW_META: Record<string, CrewMeta> = {
  'toy-drive': {
    thumb: 'c_toys', hero: 'c_garage', short: 'Toy drive', what: '40 boxes', place: 'St Giles Church, Camberwell', distance: '0.4 mi',
    need: 'dry, lockable space',
    roleNote: { Holder: 'Dry space for 40 boxes', Mover: 'Brings the boxes in his van', Connector: 'Organiser' },
    checklist: [
      { id: 'clear', label: 'Clear a corner of the garage', sub: 'About 20 minutes', who: 'you' },
      { id: 'trolley', label: 'Bring a trolley', sub: 'Tunde has one', who: 'tunde', done: true },
      { id: 'labels', label: 'Label boxes by age group', sub: 'Done at the hall', who: 'grace', done: true },
    ],
    note: { from: 'grace', text: 'Boxes are in the church hall, ready from 9 on Saturday.', secs: 14, photo: 'c_hall' },
    inside: [
      { photo: 'c_toys', label: 'Toys' },
      { photo: 'c_toys2', label: 'Trains' },
      { photo: 'c_hands', label: 'Sealed boxes' },
    ],
  },
  'van-run-croydon': {
    thumb: 'c_load', hero: 'c_load', short: 'Van run', what: '12 bags of coats', place: 'Croydon winter shelter', distance: '1.8 mi',
    need: 'a van and a driver',
    roleNote: { Holder: 'Keeps the bags till Saturday', Mover: 'Drives them to Croydon', Connector: 'Organiser' },
    checklist: [
      { id: 'bags', label: 'Bag and tag the coats', sub: 'Done', who: 'ola', done: true },
      { id: 'route', label: 'Check the shelter opens at 10', sub: 'Call ahead', who: 'femi' },
    ],
    note: { from: 'femi', text: 'The shelter takes drop-offs from 10. Side door on Station Road.', secs: 9 },
    inside: [
      { photo: 'c_hands', label: 'Coats' },
      { photo: 'c_vols', label: 'Bags tagged' },
      { photo: 'c_load', label: 'Loaded' },
    ],
  },
};

/** Words and photos for a plan made in the composer. */
export function metaFor(plan: Plan): CrewMeta {
  // free text: "Move a sofa for 40 boxes" reads as need + what
  const text = plan.what ?? plan.title;
  const [need, what] = text.includes(' for ') ? text.split(' for ') : [text, 'the plan'];
  const pic = photoFor(text, plan.mode);
  return (
    CREW_META[plan.id] ?? {
      thumb: pic, hero: pic,
      short: plan.mode === 'crew' ? 'Your' : plan.title, what, place: plan.place ?? plan.area, distance: plan.milesAway ? `${plan.milesAway} mi` : 'near you', need: need[0].toLowerCase() + need.slice(1), roleNote: {},
      checklist: [{ id: 'first', label: 'Say hello to the crew', sub: 'A short note helps', who: plan.ownerId }],
      note: { from: plan.ownerId, text: 'Thanks for jumping in.', secs: 5 },
      inside: [
        { photo: 'c_hands', label: 'What it is' },
        { photo: 'c_vols', label: 'How much' },
        { photo: 'c_load', label: 'Packed' },
      ],
    }
  );
}

export function seedToyDrive(): Plan {
  return {
    id: 'toy-drive', mode: 'crew', title: 'Store 40 boxes for the St Giles toy drive', ownerId: 'grace', area: 'South London',
    span: { from: at(12, 9), to: at(20, 18) },
    pay: { priceMinor: 6000, swap: true },
    deadline: at(11, 18),
    slots: [
      { id: 'holder', role: 'Holder', need: 1, filledBy: [] },
      { id: 'mover', role: 'Mover', need: 1, filledBy: ['tunde'] },
      { id: 'connector', role: 'Connector', need: 1, filledBy: ['grace'] },
    ],
    stage: 'open',
  };
}

export function seedVanRun(): Plan {
  return {
    id: 'van-run-croydon', mode: 'crew', title: 'Van run to Croydon with 12 bags of coats', ownerId: 'femi', area: 'South London',
    span: { from: at(19, 10), to: at(19, 14) },
    pay: { priceMinor: 2500, swap: true },
    deadline: at(18, 18),
    slots: [
      { id: 'holder', role: 'Holder', need: 1, filledBy: ['ola'] },
      { id: 'mover', role: 'Mover', need: 1, filledBy: [] },
      { id: 'connector', role: 'Connector', need: 1, filledBy: ['femi'] },
    ],
    stage: 'open',
  };
}

export const CREW_SEEDS: Record<string, () => Plan> = {
  'toy-drive': seedToyDrive,
  'van-run-croydon': seedVanRun,
};

export const payWords = (plan: Plan) => (plan.pay.swap ? `${money(plan.pay.priceMinor)} or a swap` : money(plan.pay.priceMinor));
export const spanWords = (plan: Plan) => {
  const a = fmtShortDate(plan.span.from);
  const b = fmtShortDate(plan.span.to);
  return a === b ? a : `${a} – ${b}`;
};

/** Days of the plan, for the day chips. At most `max`. */
export function spanDays(plan: Plan, max = 9): string[] {
  const out: string[] = [];
  const start = Date.parse(plan.span.from.slice(0, 10));
  const end = Date.parse(plan.span.to.slice(0, 10));
  for (let t = start; t <= end && out.length < max; t += 864e5) out.push(new Date(t).toISOString());
  return out;
}

export function takeWords(r: PlanReason): string {
  switch (r.code) {
    case 'OK': return 'This slot fits you.';
    case 'CLOSED': return 'This plan is closed now.';
    case 'ROLE_NOT_IN_PLAN': return 'This plan does not need that role.';
    case 'ROLE_FULL': return 'Someone already has this slot.';
    case 'ALREADY_IN': return `You are already the ${r.role} here. One slot each.`;
    case 'TIME_DOES_NOT_FIT': return 'Your free days do not cover the plan.';
    case 'PRICE_TOO_HIGH': return `It costs ${money(r.need)}. Your most is ${money(r.max)}.`;
    case 'ASK_TOO_HIGH': return `The crew pays ${money(r.offer)}. You asked ${money(r.ask)}.`;
    case 'TOO_FAR': return `It is ${r.away} miles away. You said ${r.max}.`;
    case 'NEEDS_ID': return 'This plan is for ID-checked people. Check your ID first.';
  }
}

export const VOUCH_TAGS = ['On time', 'Careful with stuff', 'Easy to deal with', 'Would crew again', 'Kind'];

export const NOW_ISO = new Date(DEMO_NOW).toISOString();

// ---------- open plans: words and photos for anything typed in ----------

/** A real photo for free text. A guess from the words; a plain hall photo when nothing fits. */
export function photoFor(text: string, mode: Plan['mode'] = 'join'): string {
  const t = text.toLowerCase();
  const pick: [RegExp, string][] = [
    [/yoga|stretch|pilates/, 'yoga2'], [/trim|hair|barber|cut/, 'barber3'], [/bread|loaf|bake|sourdough/, 'bread1'],
    [/bike|cycle/, 'bike1'], [/veg|food|fruit|farm|box of/, 'veg3'], [/coffee|tea/, 'coffee2'],
    [/football|sport|kids|under-/, 'foot2'], [/dog|walk/, 'dog2'], [/solar|panel|energy/, 'solar1'],
    [/study|tutor|lesson|class|homework/, 'study1'], [/skip|bin|rubbish|clear|tip run/, 'skip1'],
    [/van|move|sofa|lift|drive/, 'c_van'], [/garage|space|store|storage|boxes/, 'c_garage2'],
    [/toy|present|gift/, 'c_toys'], [/party|street|choir|sing|litter|clean|help|crew/, 'c_vols'],
  ];
  return pick.find(([re]) => re.test(t))?.[1] ?? (mode === 'crew' ? 'c_vols' : 'c_hall');
}

/** "£12 each", "£30 each (£240 split)", "Free", "A swap". */
export function exchangeWords(ex: Exchange, count = 1, perSession = false): string {
  const each = perSession ? ' a session' : ' each';
  switch (ex.type) {
    case 'pay_in': return `${ex.upto ? 'Up to ' : ''}${money(ex.amountMinor)}${each}`;
    case 'pay_out': return `Pays ${money(ex.amountMinor)}`;
    case 'split': return `${money(shareAt(ex.totalMinor ?? 0, count))} each`;
    case 'swap': return ex.swapText ? `Swap: ${ex.swapText}` : 'A swap';
    case 'free': return 'Free help';
    case 'mix': return `${money(ex.amountMinor)} or a swap`;
  }
}

/** The short price for a card: the first slot that gives something. */
export function priceWords(plan: Plan): string {
  const s = plan.slots.find((x) => x.role !== 'Connector') ?? plan.slots[0];
  if (!s) return '';
  const ex = exchangeOf(plan, s);
  const n = Math.max(s.filledBy.length, s.need);
  const w = exchangeWords(ex, n, !!plan.weekly && ex.type === 'pay_in');
  return ex.type === 'split' ? `${w.replace(' each', '')}` : w.replace(' each', '').replace(' a session', '/wk');
}

/** One line for the state of a plan, for cards and banners. */
export function lifeWords(plan: Plan, now: number): { life: Life; tag: string; ok: boolean } {
  const st = planStatus(plan, now);
  const left = st.left;
  switch (st.life) {
    case 'open': return { life: st.life, tag: `Needs ${left}`, ok: false };
    case 'filling': return { life: st.life, tag: `Needs ${left} more`, ok: false };
    case 'short': return { life: st.life, tag: 'Short · go anyway?', ok: false };
    case 'failed': return { life: st.life, tag: 'Didn’t fill · nobody paid', ok: false };
    case 'cancelled': return { life: st.life, tag: 'Called off', ok: false };
    default: return { life: st.life, tag: 'It’s happening', ok: true };
  }
}

const many = (n: number, p: string) => Array.from({ length: n }, (_, i) => `${p}${i}`);

/** Plans neighbours started with the builder. They show every state on Home. */
export function seedSkip(): Plan {
  return {
    id: 'skip-railton', mode: 'join', verb: 'want', title: 'A skip for Railton Road', what: 'a skip for Railton Road', ownerId: 'grace', starter: 'person',
    area: 'South London', place: 'Railton Road, Herne Hill', milesAway: 0.3, gate: 'anyone',
    span: { from: at(19, 8), to: at(19, 17) }, pay: { priceMinor: 4000, swap: false }, deadline: at(17, 18),
    slots: [{ id: 'join', role: 'Joiner', label: 'Households', need: 6, max: 8, exchange: { type: 'split', amountMinor: 0, totalMinor: 24000 }, filledBy: ['grace', 'ola', ...many(2, 'n')] }],
    stage: 'open', rules: { goAnyway: true, goAnywayHours: 24, noShowFeeMinor: 0, perSession: true },
  };
}

export function seedYoga(): Plan {
  return {
    id: 'yoga-you', mode: 'join', verb: 'want', title: 'Sunset yoga in Brockwell Park', what: 'sunset yoga in Brockwell Park', ownerId: 'you', starter: 'person',
    area: 'South London', place: 'Brockwell Park', milesAway: 0.5, gate: 'anyone', weekly: true,
    span: { from: at(16, 19), to: at(16, 20) }, pay: { priceMinor: 800, swap: false }, deadline: at(10, 12),
    slots: [{ id: 'join', role: 'Joiner', label: 'People', need: 8, max: 12, exchange: { type: 'pay_in', amountMinor: 800, upto: true }, filledBy: ['you', ...many(5, 'y')] }],
    stage: 'open', rules: { goAnyway: true, goAnywayHours: 24, noShowFeeMinor: 0, perSession: true },
  };
}

export function seedBikes(): Plan {
  return {
    id: 'bike-morning', mode: 'join', verb: 'want', title: 'Bike repair morning', what: 'a bike repair morning', ownerId: 'tunde', starter: 'person',
    area: 'South London', place: 'Loughborough Junction', milesAway: 1.1, gate: 'anyone',
    span: { from: at(6, 11), to: at(6, 13) }, pay: { priceMinor: 1500, swap: false }, deadline: at(4, 18),
    slots: [{ id: 'join', role: 'Joiner', label: 'People', need: 10, max: 10, exchange: { type: 'pay_in', amountMinor: 1500, upto: true }, filledBy: ['tunde', ...many(3, 'b')] }],
    stage: 'open', rules: { goAnyway: true, goAnywayHours: 24, noShowFeeMinor: 0, perSession: true },
  };
}

export function seedLitter(): Plan {
  return {
    id: 'litter-pick', mode: 'crew', verb: 'need', title: 'Litter pick on Herne Hill', what: 'a litter pick on Herne Hill', ownerId: 'femi', starter: 'person',
    area: 'South London', place: 'Herne Hill station', milesAway: 0.2, gate: 'anyone',
    span: { from: at(13, 10), to: at(13, 12) }, pay: { priceMinor: 0, swap: false }, deadline: at(12, 18),
    slots: [
      { id: 'j0', role: 'Helper', label: 'Pickers', need: 1, exchange: { type: 'free', amountMinor: 0 }, filledBy: [] },
      { id: 'j1', role: 'Mover', label: 'Someone with a car', need: 1, exchange: { type: 'free', amountMinor: 0 }, filledBy: ['ola'] },
      { id: 'j2', role: 'Helper', label: 'Tea and biscuits', need: 1, required: false, exchange: { type: 'free', amountMinor: 0 }, filledBy: [] },
      { id: 'me', role: 'Connector', label: 'Organiser', need: 1, filledBy: ['femi'] },
    ],
    stage: 'open', rules: { goAnyway: true, goAnywayHours: 24, noShowFeeMinor: 0, perSession: true },
  };
}

/** Full and happening. Someone dropped out, so the place is held for you off the waitlist. */
export function seedBread(): Plan {
  const until = new Date(DEMO_NOW + RULES.waitlistHoldHours * 3600e3).toISOString();
  return {
    id: 'bread-railton', mode: 'join', verb: 'want', title: 'Sourdough from the Railton bakery', what: 'sourdough from the Railton bakery', ownerId: 'tunde', starter: 'person',
    area: 'South London', place: 'Railton Road, Herne Hill', milesAway: 0.4, gate: 'anyone',
    span: { from: at(13, 9), to: at(13, 11) }, pay: { priceMinor: 900, swap: false }, deadline: at(12, 18),
    qty: { n: 2, unit: 'loaves', each: true },
    slots: [{
      id: 'join', role: 'Joiner', label: 'People', need: 5, max: 6, exchange: { type: 'pay_in', amountMinor: 900, upto: true },
      filledBy: ['tunde', 'grace', 'ola', ...many(2, 'r')], holds: [{ personId: 'you', until }], waitlist: ['r9'],
    }],
    stage: 'happening', rules: { goAnyway: true, goAnywayHours: 24, noShowFeeMinor: 0, perSession: true, holdHours: RULES.waitlistHoldHours },
    events: [{ at: NOW_ISO, kind: 'drop out', by: 'r5' }, { at: NOW_ISO, kind: 'spot held', by: 'you' }],
  };
}

export const OPEN_SEEDS: Record<string, () => Plan> = {
  'bread-railton': seedBread,
  'skip-railton': seedSkip,
  'yoga-you': seedYoga,
  'litter-pick': seedLitter,
  'bike-morning': seedBikes,
};
