import { useRef, useState, type ReactNode } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, alpha } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { B, Say, Tile, Tok } from '@/components/Sentence';
import { Btn, Card, DemoPill, Faces, ReasonBox, Segs } from '@/components/ui';
import { faceFor, faces, photos } from '@/assets';
import {
  META,
  findFix,
  fmtClock,
  fmtLongDate,
  fmtShortDate,
  fmtWeekday,
  listOr,
  money,
  placeText,
  reasonCopy,
  sortedWins,
  winById,
  winLabel,
  winLong,
  word,
  type Copy,
  type Fix,
} from '@/lib/demo';
import { YOU, previewTerms, validTerms, type Match, type Reason, type Terms } from '@/lib/match';
import { usePlan, useStore } from '@/lib/store';
import { useTheme } from '@/theme';

const HERO = 286;
const LIFT = 100;

type Action = { label: string; kind?: 'primary' | 'dark' | 'ghost'; run: () => void };

const sameTerms = (a: Terms, b: Terms) =>
  a.maxPriceMinor === b.maxPriceMinor && a.windowIds.slice().sort().join() === b.windowIds.slice().sort().join();

export default function PlanScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const key = String(slug);
  const plan = usePlan(key);
  const { c } = useTheme();
  if (!plan || !META[key]) {
    return (
      <View style={{ flex: 1, backgroundColor: c.cv, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ color: c.ink, fontSize: 22, fontWeight: '700' }}>Plan not found</Text>
        <Btn label="Back to plans" kind="ghost" onPress={() => router.replace('/')} />
      </View>
    );
  }
  return <PlanBody slug={key} plan={plan} />;
}

type PlanView = NonNullable<ReturnType<typeof usePlan>>;

function PlanBody({ slug, plan }: { slug: string; plan: PlanView }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const store = useStore();
  const meta = META[slug];
  const { agg, saved: s, mine, reservation, myReason, now } = plan;
  const P = agg.proposal;
  const o = agg.offer!;
  const y = useRef(new Animated.Value(0)).current;
  const [draft, setDraft] = useState<Terms>(() =>
    mine ? { maxPriceMinor: mine.maxPriceMinor, windowIds: mine.windowIds.slice() } : meta.start,
  );
  const [sheet, setSheet] = useState<null | 'times' | 'budget'>(null);
  const [error, setError] = useState<string | null>(null);
  const [groupBottom, setGroupBottom] = useState(HERO - LIFT + 300);

  const locked = !!reservation || s.lifecycle !== 'OPEN';
  const savedTerms: Terms | null = mine ? { maxPriceMinor: mine.maxPriceMinor, windowIds: mine.windowIds } : null;
  const dirty = !locked && (!savedTerms || !sameTerms(savedTerms, draft));
  const baseline = savedTerms ?? meta.start;

  const holderOf = (m: Match, windowIds: string[]) => {
    const sl = m.slots.find((x) => x.windowId === windowIds[0]);
    const pid = sl ? m.held[sl.id]?.[0] ?? [...m.pinned].find((q) => m.alloc.get(q) === sl.id) : undefined;
    return agg.pledges.find((p) => p.participantId === pid)?.name;
  };

  const save = () => {
    const bad = validTerms(agg, draft);
    if (bad) return setError(bad);
    setError(null);
    store.save(slug, draft);
  };

  // ----- what to say and which buttons to show (same rules as the prototype) -----
  let copy: Copy;
  let actions: Action[] = [];
  let summary = '';
  let pv: ReturnType<typeof previewTerms> | null = null;
  let projExtra = 0;
  let reason: Reason | null = myReason;

  if (s.lifecycle !== 'OPEN') {
    copy = reasonCopy(agg, s.lifecycle === 'NO_OFFER' ? { code: 'NO_OFFER' } : { code: 'OFFER_CLOSED', confirmed: !!reservation }, null);
    actions = [{ label: 'Back to plans', run: () => router.replace('/') }];
  } else if (reservation && myReason) {
    copy = reasonCopy(agg, myReason, null);
    actions = [{ label: 'See your place', run: () => router.push({ pathname: '/place', params: { slug } }) }];
  } else if (dirty) {
    pv = previewTerms(agg, draft, now);
    reason = pv.reason;
    const r = pv.reason;
    const P2 = pv.projected;
    if (r.code === 'READY' || r.code === 'NEEDS_MORE_MATCHES') {
      const becomesReady = P2.ready && !s.ready;
      copy = {
        tone: 'info',
        t: becomesReady ? `Saving your terms could make it ${P2.matched} of ${P2.minimum}.` : 'Your terms fit. Save them to join.',
        s: becomesReady
          ? 'Your terms fit. Save them to join.'
          : P2.ready && pv.slotId
            ? `Your place would be ${placeText(agg, pv.slotId)}.`
            : `The plan would still need ${word(P2.minimum - P2.matched)} more.`,
      };
      actions = [{ label: 'Save my terms', run: save }];
      const labels = sortedWins(agg, draft.windowIds).map((id) => winLabel(agg, winById(agg, id)));
      summary = `Saves: ${fmtShortDate(winById(agg, draft.windowIds[0]).startsAt)}, ${listOr(labels)}, up to ${money(draft.maxPriceMinor)}. You don’t pay anything.`;
    } else {
      const fix: Fix | null = findFix(agg, draft, r, now);
      copy = reasonCopy(agg, r, fix, r.code === 'COMPATIBLE_SLOT_FULL' ? holderOf(P2, r.windowIds) : undefined);
      actions = fix
        ? [
            { label: fix.label, run: () => setDraft(fix.terms) },
            { label: 'Save anyway', kind: 'ghost', run: save },
          ]
        : [{ label: 'Save my terms', run: save }];
    }
    projExtra = Math.max(0, Math.min(P2.matched, s.minimum) - Math.min(s.matched, s.minimum));
    if (savedTerms) actions.push({ label: 'Discard changes', kind: 'ghost', run: () => setDraft(savedTerms) });
  } else if (myReason) {
    if (myReason.code === 'READY') {
      copy = reasonCopy(agg, myReason, null);
      actions = [{ label: `Review your ${P.kind === 'group' ? 'box' : 'place'}`, kind: 'dark', run: () => router.push({ pathname: '/happening', params: { slug } }) }];
    } else {
      const fix = findFix(agg, draft, myReason, now);
      copy = reasonCopy(agg, myReason, fix, myReason.code === 'COMPATIBLE_SLOT_FULL' ? holderOf(s, myReason.windowIds) : undefined);
      if (myReason.code === 'COMPATIBLE_SLOT_FULL') copy = { ...copy, t: 'Terms saved. ' + copy.t };
      actions = fix ? [{ label: fix.label, run: () => setDraft(fix.terms) }] : [];
    }
    actions.push({
      label: 'Withdraw my terms',
      kind: 'ghost',
      run: () => {
        store.withdraw(slug);
        setDraft(meta.start);
      },
    });
  } else {
    copy = { tone: 'off', t: 'Set your terms to join.' };
  }

  // ----- numbers for the group card -----
  const P2 = pv?.projected;
  const short = Math.max(0, s.minimum - s.matched);
  const wouldBeReady = !!P2 && P2.ready && !s.ready;
  const groupLine = s.ready
    ? `${meta.host} ${meta.verb} on ${fmtWeekday(winById(agg, s.slots[0].windowId).startsAt)}`
    : wouldBeReady
      ? `You’d make it ${P2!.matched}`
      : short === 1
        ? `One more and ${meta.host === 'Kemi' ? 'Kemi' : 'the farm'} ${meta.verb}`
        : `${word(short)} more needed`;
  const others = agg.pledges.filter((p) => p.status === 'active' && p.participantId !== YOU);
  const youIn = s.alloc.has(YOU);
  const youProjected = !youIn && !!pv?.slotId;

  // ----- sentence -----
  const labels = sortedWins(agg, draft.windowIds).map((id) => winLabel(agg, winById(agg, id)));
  const r = reason;
  const timeTone = r && (r.code === 'TIME_NOT_OFFERED' || r.code === 'COMPATIBLE_SLOT_FULL') ? 'bad' : !sameTerms({ ...baseline, maxPriceMinor: 0 }, { ...draft, maxPriceMinor: 0 }) ? 'changed' : undefined;
  const priceTone = r?.code === 'PRICE_TOO_HIGH' ? 'bad' : baseline.maxPriceMinor !== draft.maxPriceMinor ? 'changed' : undefined;
  const openTimes = locked ? undefined : () => setSheet('times');
  const openBudget = locked ? undefined : () => setSheet('budget');

  const onGroupLayout = (e: LayoutChangeEvent) => setGroupBottom(HERO - LIFT + e.nativeEvent.layout.y + e.nativeEvent.layout.height);
  const headerBottom = insets.top + 4 + 58;
  const countAt: [number, number] = [groupBottom - headerBottom - 30, groupBottom - headerBottom + 20];

  const parallax = {
    transform: [
      { translateY: y.interpolate({ inputRange: [-200, 0, 300], outputRange: [-100, 0, 118], extrapolateRight: 'clamp' }) },
      { scale: y.interpolate({ inputRange: [-200, 0, 300], outputRange: [1.4, 1, 1.08], extrapolate: 'clamp' }) },
    ],
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.cv }}>
      <Animated.ScrollView
        testID="plan-scroll"
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: 230 + insets.bottom }}
      >
        <View style={{ height: HERO, overflow: 'hidden' }}>
          <Animated.View style={[StyleSheet.absoluteFill, parallax]}>
            <Image source={photos[meta.hero]} style={{ flex: 1 }} contentFit="cover" />
          </Animated.View>
          <LinearGradient
            colors={['rgba(10,12,20,0.6)', 'rgba(10,12,20,0.28)', 'rgba(10,12,20,0)', alpha(c.cv, 0), c.cv]}
            locations={[0, 0.22, 0.42, 0.52, 1]}
            style={StyleSheet.absoluteFill}
          />
        </View>

        <View style={{ marginTop: -LIFT, paddingHorizontal: 20 }}>
          <DemoPill />
          <Text style={[styles.title, { color: c.ink }]}>{P.title}</Text>
          <View style={styles.prov}>
            <Image
              source={meta.hostFace ? faces[meta.hostFace] : photos[meta.hostPhoto]}
              style={{ width: 28, height: 28, borderRadius: meta.hostFace ? 14 : 8 }}
            />
            <Text numberOfLines={1} style={{ color: c.mu, fontSize: 15, flexShrink: 1 }}>
              <Text style={{ color: c.ink, fontWeight: '700' }}>{P.providerName}</Text> · {money(o.priceMinor)} if {o.minParticipants} join
            </Text>
          </View>

          {/* the count sits beside the faces it counts */}
          <View onLayout={onGroupLayout}>
          <Card style={{ marginTop: 18, borderRadius: 26 }}>
            <View style={styles.gtop}>
              <Text style={[styles.gnum, { color: c.ink }]}>
                {s.matched}
                <Text style={{ color: c.fa, fontSize: 22 }}>/{s.minimum}</Text>
              </Text>
              <View style={[styles.gtx, { borderLeftColor: c.ln }]}>
                <Text style={{ color: c.ink, fontSize: 17, fontWeight: '700' }}>{s.ready ? 'All in' : `${P.groupNoun} in`}</Text>
                <Text style={{ color: c.mu, fontSize: 14, marginTop: 1 }}>{groupLine}</Text>
              </View>
            </View>
            {P.kind === 'appointment' ? (
              <View style={styles.seats}>
                {Array.from({ length: s.minimum }, (_, i) => {
                  const p = others[i];
                  const f = p && s.alloc.has(p.participantId) ? faceFor(p.name) : undefined;
                  const isYouSeat = !f && i === Math.min(s.matched, s.minimum) - (youIn ? 1 : 0);
                  if (f) return <Image key={i} source={f} style={[styles.seat, { borderColor: s.ready ? c.ok : c.sf }]} />;
                  if (isYouSeat && (youIn || youProjected))
                    return (
                      <View key={i} style={[styles.seat, styles.center, youIn ? { backgroundColor: c.ac, borderColor: s.ready ? c.ok : c.sf } : { backgroundColor: c.so, borderColor: c.ac, borderStyle: 'dashed' }]}>
                        <Text style={{ color: youIn ? '#fff' : c.aci, fontSize: 11, fontWeight: '800' }}>You</Text>
                      </View>
                    );
                  return (
                    <View key={i} style={[styles.seat, styles.center, { borderColor: c.fa, borderStyle: 'dashed' }]}>
                      <Icon name="plus" size={14} color={c.fa} />
                    </View>
                  );
                })}
              </View>
            ) : (
              <>
                <View style={{ marginTop: 16 }}>
                  <Faces ks={others.slice(0, 6).map((p) => p.name!.toLowerCase()).filter((k) => faces[k])} more={Math.max(0, others.length - 6)} you={youIn} />
                </View>
                <Segs total={s.minimum} on={Math.min(s.matched, s.minimum)} extra={projExtra} ok={s.ready} style={{ marginTop: 12 }} />
              </>
            )}
            <View style={[styles.sub, { borderTopColor: c.ln }]}>
              <Text style={{ color: c.mu, fontSize: 14 }}>
                <Text style={{ color: c.ink, fontWeight: '700' }}>{s.interested}</Text> interested
              </Text>
              <Text style={{ color: c.mu, fontSize: 14 }}>
                <Text style={{ color: c.ink, fontWeight: '700' }}>{s.confirmed}</Text> confirmed
              </Text>
              {P2 && P2.matched !== s.matched ? (
                <Text style={{ color: c.aci, fontSize: 14, fontWeight: '700' }}>
                  If you save: {P2.matched} of {P2.minimum}
                </Text>
              ) : null}
            </View>
          </Card>
          </View>

          <Say size={28} style={{ marginTop: 22 }}>
            {P.kind === 'appointment' ? (
              <>
                I’m in for <Tile icon={meta.itemIcon} />
                <B>{P.item}</B> on <B>{fmtWeekday(winById(agg, draft.windowIds[0] ?? agg.windows[0].id).startsAt)}</B> at <Tile icon={meta.timeIcon} />
                <Tok tone={timeTone} onPress={openTimes}>
                  {listOr(labels)}
                </Tok>{' '}
                for up to <Tile icon="gbp" />
                <Tok tone={priceTone} onPress={openBudget}>
                  {money(draft.maxPriceMinor)}
                </Tok>
                .
              </>
            ) : (
              <>
                I’m in for <Tile icon={meta.itemIcon} />
                <B>{P.item}</B> collected <Tile icon={meta.timeIcon} />
                <Tok tone={timeTone} onPress={openTimes}>
                  {listOr(labels)}
                </Tok>{' '}
                for up to <Tile icon="gbp" />
                <Tok tone={priceTone} onPress={openBudget}>
                  {money(draft.maxPriceMinor)}
                </Tok>
                .
              </>
            )}
          </Say>
          {locked && reservation ? <Text style={{ color: c.mu, fontSize: 14, marginTop: 10 }}>Your terms are locked while your place is confirmed.</Text> : null}
          <ReasonBox copy={copy} whoFace={copy.who?.toLowerCase()} />
          {error ? <Text style={{ color: c.wni, backgroundColor: c.wnb, borderRadius: 12, padding: 10, marginTop: 10 }}>{error}</Text> : null}

          {P.kind === 'appointment' ? (
            <View style={{ marginTop: 24 }}>
              <Text style={[styles.h2, { color: c.ink }]}>Chairs · {fmtLongDate(winById(agg, s.slots[0].windowId).startsAt)}</Text>
              <View style={styles.chairs}>
                {s.slots.map((sl) => {
                  const w = winById(agg, sl.windowId);
                  const holder = s.held[sl.id]?.[0] ?? [...s.pinned].find((q) => s.alloc.get(q) === sl.id);
                  const mineHere = holder === YOU;
                  const proj = !holder && pv?.slotId === sl.id;
                  const f = holder && !mineHere ? faceFor(agg.pledges.find((p) => p.participantId === holder)?.name) : undefined;
                  const bg = mineHere ? c.ink : proj ? c.so : holder ? c.ch : c.sf;
                  const fg = mineHere ? c.cv : proj ? c.soi : holder ? c.mu : c.ink;
                  return (
                    <View
                      key={sl.id}
                      style={[styles.chair, { backgroundColor: bg }, !holder && { borderWidth: 1.5, borderStyle: 'dashed', borderColor: proj ? c.ac : c.fa }]}
                    >
                      {f ? (
                        <Image source={f} style={styles.chairFace} />
                      ) : mineHere || proj ? (
                        <View style={[styles.chairFace, styles.center, { backgroundColor: c.ac }]}>
                          <Text style={{ color: '#fff', fontSize: 9.5, fontWeight: '800' }}>You</Text>
                        </View>
                      ) : (
                        <View style={[styles.chairFace, { borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.fa }]} />
                      )}
                      <Text style={{ color: fg, fontSize: 13, fontWeight: '700' }}>{fmtClock(w.startsAt)}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : (
            <CapacityBar plan={plan} pvSlot={pv?.slotId ?? null} />
          )}

          <Text style={[styles.h2, { color: c.ink, marginTop: 26 }]}>How it works</Text>
          <Card style={{ paddingVertical: 4, borderRadius: 24 }}>
            {meta.how.map(([a, b], i) => (
              <View key={a} style={[styles.hw, i > 0 && { borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: c.ln }]}>
                <View style={[styles.hwk, { backgroundColor: c.so }]}>
                  <Text style={{ color: c.soi, fontSize: 13, fontWeight: '800' }}>{i + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.ink, fontSize: 15.5, fontWeight: '700' }}>{a}</Text>
                  <Text style={{ color: c.mu, fontSize: 13.5, marginTop: 2, lineHeight: 18 }}>{b}</Text>
                </View>
              </View>
            ))}
          </Card>
        </View>
      </Animated.ScrollView>

      <View style={[styles.dock, { paddingBottom: insets.bottom + 14, backgroundColor: c.cv }]}>
        <LinearGradient colors={[alpha(c.cv, 0), c.cv]} style={styles.dockFade} pointerEvents="none" />
        {summary ? <Text style={{ color: c.mu, fontSize: 13.5, textAlign: 'center', marginBottom: 10 }}>{summary}</Text> : null}
        {actions.map((a) => (
          <Btn key={a.label} label={a.label} kind={a.kind} onPress={a.run} />
        ))}
      </View>

      <Header
        scrollY={y}
        lead="back"
        photo
        darkAt={[70, 170]}
        count={{
          ks: others.slice(0, 3).map((p) => p.name!.toLowerCase()).filter((k) => faces[k]),
          label: `${s.matched}/${s.minimum}`,
          at: countAt,
        }}
      />

      <TimesSheet
        open={sheet === 'times'}
        plan={plan}
        draft={draft}
        onClose={() => setSheet(null)}
        onChange={(windowIds) => setDraft({ ...draft, windowIds })}
      />
      <BudgetSheet
        open={sheet === 'budget'}
        value={draft.maxPriceMinor}
        need={o.priceMinor}
        onClose={() => setSheet(null)}
        onChange={(maxPriceMinor) => setDraft({ ...draft, maxPriceMinor })}
      />
    </View>
  );
}

function CapacityBar({ plan, pvSlot }: { plan: PlanView; pvSlot: string | null }) {
  const { c } = useTheme();
  const { agg, saved: s } = plan;
  const sl = s.slots[0];
  if (!sl) return null;
  const w = winById(agg, sl.windowId);
  const used = sl.capacity - (s.room[sl.id] ?? 0) + (s.held[sl.id] ?? []).length;
  const extra = pvSlot === sl.id ? 1 : 0;
  return (
    <View style={{ marginTop: 24 }}>
      <Text style={[styles.h2, { color: c.ink }]}>
        {fmtShortDate(w.startsAt)} pickup, {winLong(agg, w)}
      </Text>
      <View style={{ height: 12, borderRadius: 6, backgroundColor: c.ch, overflow: 'hidden', flexDirection: 'row' }}>
        <View style={{ width: `${(used / sl.capacity) * 100}%`, backgroundColor: c.ink }} />
        {extra ? <View style={{ width: `${(extra / sl.capacity) * 100}%`, backgroundColor: c.ac }} /> : null}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 9 }}>
        <Text style={{ color: c.mu, fontSize: 13 }}>
          {used + extra} of {sl.capacity} boxes allocated
        </Text>
        <Text style={{ color: c.mu, fontSize: 13 }}>{Math.max(0, sl.capacity - used - extra)} spare</Text>
      </View>
    </View>
  );
}

function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { backgroundColor: c.sf, paddingBottom: insets.bottom + 18 }]}>
        <View style={[styles.grab, { backgroundColor: c.ln }]} />
        <Text style={{ color: c.ink, fontSize: 22, fontWeight: '700', letterSpacing: -0.4, marginBottom: 6 }}>{title}</Text>
        {children}
        <View style={{ marginTop: 14 }}>
          <Btn label="Done" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

function TimesSheet({ open, plan, draft, onClose, onChange }: { open: boolean; plan: PlanView; draft: Terms; onClose: () => void; onChange: (ids: string[]) => void }) {
  const { c } = useTheme();
  const { agg, saved: s } = plan;
  const offered = new Set(s.slots.map((x) => x.windowId));
  const toggle = (id: string) => {
    const on = draft.windowIds.includes(id);
    if (on && draft.windowIds.length === 1) return;
    onChange(on ? draft.windowIds.filter((x) => x !== id) : [...draft.windowIds, id]);
  };
  return (
    <Sheet open={open} title={agg.proposal.kind === 'group' ? 'When can you collect?' : 'Which times work?'} onClose={onClose}>
      {agg.windows.map((w, i) => {
        const sl = s.slots.find((x) => x.windowId === w.id);
        const holder = sl ? s.held[sl.id]?.[0] : undefined;
        const full = !!sl && !!holder && holder !== YOU && sl.capacity === 1;
        const note = !offered.has(w.id) ? 'Not offered by the farm' : full ? 'Full in this plan' : holder === YOU ? 'Your place' : agg.proposal.kind === 'group' ? `Pickup ${winLong(agg, w)}` : 'Open';
        const on = draft.windowIds.includes(w.id);
        return (
          <Pressable key={w.id} onPress={() => toggle(w.id)} style={[styles.opt, i > 0 && { borderTopWidth: 1, borderTopColor: c.ln }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>
                {agg.proposal.kind === 'group' ? winLabel(agg, w) : `${fmtWeekday(w.startsAt)}, ${winLabel(agg, w)}`}
              </Text>
              <Text style={{ color: full || !offered.has(w.id) ? c.wni : c.mu, fontSize: 13.5, marginTop: 2 }}>{note}</Text>
            </View>
            <View style={[styles.check, { borderColor: on ? c.ac : c.fa, backgroundColor: on ? c.ac : 'transparent' }]}>
              {on ? <Icon name="check" size={14} color="#fff" /> : null}
            </View>
          </Pressable>
        );
      })}
    </Sheet>
  );
}

function BudgetSheet({ open, value, need, onClose, onChange }: { open: boolean; value: number; need: number; onClose: () => void; onChange: (v: number) => void }) {
  const { c } = useTheme();
  const step = (d: number) => onChange(Math.max(0, value + d));
  return (
    <Sheet open={open} title="The most you would pay" onClose={onClose}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 14 }}>
        <Pressable accessibilityLabel="Less" onPress={() => step(-100)} style={[styles.step, { borderColor: c.ln, backgroundColor: c.cv }]}>
          <Icon name="minus" size={22} color={c.ink} />
        </Pressable>
        <Text style={{ flex: 1, textAlign: 'center', color: c.ink, fontSize: 46, fontWeight: '800', letterSpacing: -1.6 }}>{money(value)}</Text>
        <Pressable accessibilityLabel="More" onPress={() => step(100)} style={[styles.step, { borderColor: c.ln, backgroundColor: c.cv }]}>
          <Icon name="plus" size={22} color={c.ink} />
        </Pressable>
      </View>
      <Text style={{ color: value >= need ? c.oki : c.wni, fontSize: 14, textAlign: 'center' }}>
        {value >= need ? `That covers the ${money(need)} price.` : `The price is ${money(need)}. You would not match.`}
      </Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 31, lineHeight: 34, fontWeight: '800', letterSpacing: -1, marginTop: 12 },
  prov: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 10 },
  gtop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  gnum: { fontSize: 46, fontWeight: '800', letterSpacing: -2.2, fontVariant: ['tabular-nums'] },
  gtx: { borderLeftWidth: 1, paddingLeft: 14, flex: 1 },
  seats: { flexDirection: 'row', gap: 7, marginTop: 16 },
  seat: { flex: 1, aspectRatio: 1, borderRadius: 999, borderWidth: 2 },
  center: { alignItems: 'center', justifyContent: 'center' },
  sub: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 12, paddingTop: 11, borderTopWidth: 1, borderStyle: 'dashed' },
  h2: { fontSize: 15, fontWeight: '700', marginBottom: 10 },
  chairs: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chair: { width: '23.2%', alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 16 },
  chairFace: { width: 30, height: 30, borderRadius: 15 },
  hw: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 13 },
  hwk: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12 },
  dockFade: { position: 'absolute', left: 0, right: 0, top: -30, height: 30 },
  scrim: { flex: 1, backgroundColor: 'rgba(20,22,32,0.45)' },
  sheet: { borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 22, paddingTop: 12 },
  grab: { width: 40, height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: 14 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8 },
  check: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  step: { width: 56, height: 56, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
