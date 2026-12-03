// Run with: npm test (Node 22+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { confirmPlace, match, previewTerms, reasonFor, saveTerms, YOU } from './match.ts';
import type { Agg, Pledge } from './match.ts';

const NOW = Date.UTC(2026, 11, 10, 16, 20);
const iso = (h: number, m = 0) => new Date(Date.UTC(2026, 11, 13, h, m)).toISOString();

function barber(): Agg {
  const times: [number, number][] = [[9, 0], [9, 30], [10, 0], [10, 30], [11, 0], [11, 30], [12, 0], [12, 30]];
  const windows = times.map(([h, m]) => ({ id: `w${h}${m}`, startsAt: iso(h, m), endsAt: iso(h, m + 30) }));
  const pledges: Pledge[] = windows.slice(0, 7).map((w, i) => ({
    participantId: 'n' + i, name: 'N' + i, maxPriceMinor: 1800, windowIds: [w.id],
    firstSavedAt: new Date(NOW - (9 - i) * 3600e3).toISOString(), updatedAt: '', status: 'active',
  }));
  return {
    proposal: { slug: 't', title: 'T', kind: 'appointment', area: '', item: '', unitLabel: '', providerName: '', providerNoun: '', where: '', groupNoun: 'people', personNoun: 'person' },
    windows,
    offer: { id: 'o', version: 1, priceMinor: 1800, currency: 'GBP', minParticipants: 8, closesAt: new Date(NOW + 864e5).toISOString(), status: 'open' },
    slots: windows.map((w) => ({ id: 's' + w.id, offerId: 'o', windowId: w.id, capacity: 1 })),
    pledges,
    reservations: [],
  };
}

test('seven of eight match before you join', () => {
  const m = match(barber(), NOW);
  assert.equal(m.matched, 7);
  assert.equal(m.ready, false);
});

test('a taken time is reported as full', () => {
  const r = previewTerms(barber(), { maxPriceMinor: 1800, windowIds: ['w100'] }, NOW).reason;
  assert.equal(r.code, 'COMPATIBLE_SLOT_FULL');
});

test('the open time makes the plan ready', () => {
  const p = previewTerms(barber(), { maxPriceMinor: 1800, windowIds: ['w1230'] }, NOW);
  assert.equal(p.reason.code, 'READY');
  assert.equal(p.projected.matched, 8);
});

test('a budget under the price does not match', () => {
  const r = previewTerms(barber(), { maxPriceMinor: 1500, windowIds: ['w1230'] }, NOW).reason;
  assert.equal(r.code, 'PRICE_TOO_HIGH');
});

test('an earlier neighbour moves over to make room', () => {
  const a = barber();
  a.pledges[2].windowIds = ['w100', 'w1230'];
  const p = previewTerms(a, { maxPriceMinor: 1800, windowIds: ['w100'] }, NOW);
  assert.equal(p.reason.code, 'READY');
  assert.equal(p.projected.alloc.get('n2'), 'sw1230');
});

test('saving then confirming pins your place', () => {
  const a = saveTerms(barber(), { maxPriceMinor: 1800, windowIds: ['w1230'] }, NOW);
  const b = confirmPlace(a, NOW);
  assert.ok(b);
  const m = match(b!, NOW);
  assert.equal(m.confirmed, 1);
  assert.equal(reasonFor(m, b!.pledges.find((p) => p.participantId === YOU)!).code, 'CONFIRMED');
});
