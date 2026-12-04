// Sample crews, people and the words the app shows for them. Every person
// and place here is made up. Clock and date words come from demo.ts.
import type { IconName } from '@/components/Icon';
import { DEMO_NOW, fmtShortDate, money } from './demo';
import type { Plan, PlanReason, Role } from './match';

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
  // composer titles read "Some space for 40 boxes"
  const [need, what] = plan.title.includes(' for ') ? plan.title.split(' for ') : [plan.title, 'the plan'];
  return (
    CREW_META[plan.id] ?? {
      thumb: plan.mode === 'crew' ? 'c_vols' : 'c_hall', hero: plan.mode === 'crew' ? 'c_vols' : 'c_hall',
      short: plan.mode === 'crew' ? 'Your' : plan.title, what, place: plan.area, distance: 'near you', need: need[0].toLowerCase() + need.slice(1), roleNote: {},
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
  }
}

export const VOUCH_TAGS = ['On time', 'Careful with stuff', 'Easy to deal with', 'Would crew again', 'Kind'];

export const NOW_ISO = new Date(DEMO_NOW).toISOString();
