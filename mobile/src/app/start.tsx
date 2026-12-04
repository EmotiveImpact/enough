import { useRef, useState, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, useHeaderSpace } from '@/components/Header';
import { Icon, type IconName } from '@/components/Icon';
import { B, Pic, Say, Tile, Tok } from '@/components/Sentence';
import { Btn, Card, ReasonBox } from '@/components/ui';
import { fmtShortDate, fmtTime, fmtWeekday, money } from '@/lib/demo';
import { exchangeWords, photoFor } from '@/lib/crews';
import { checkDraft, qtyWords, type Draft, type Exchange, type Verb } from '@/lib/match';
import { RULES, canTakePayment, defaultRules, hasHandover } from '@/lib/rules';
import { useStore } from '@/lib/store';
import { useTheme } from '@/theme';

// The start anything builder. One plain question per screen. Each answer
// fills the sentence at the top. Nothing here is a preset: the chips under a
// question are only suggestions, and every answer can be typed or skipped.

const VERBS: Verb[] = ['want', 'need', 'got'];
const VERB_WORD: Record<Verb, string> = { want: 'I want', need: 'I need', got: 'I’ve got' };
const VERB_SUB: Record<Verb, string> = { want: 'Enough join', need: 'A crew helps', got: 'Offer it' };
const IDEAS: Record<Verb, string[]> = {
  want: ['a veg box for our street', 'sunset yoga', 'a skip to share', 'a choir for Christmas Eve'],
  need: ['to move a sofa', 'to store 40 boxes', 'a hand clearing the garden', 'to paint the hall'],
  got: ['a garage free at weekends', 'a van on Saturdays', '8 chairs on Sunday', 'a pressure washer'],
};
const JOB_IDEAS = ['someone with a van', 'a strong pair of arms', 'some space', 'someone handy'];
const PLACES = [RULES.place, 'Brixton', 'Brockwell Park', 'Camberwell'];

type Step = 'what' | 'as' | 'count' | 'qty' | 'when' | 'where' | 'give' | 'price' | 'deadline' | 'who' | 'check';
const stepsFor = (v: Verb, ex: Exchange['type']): Step[] =>
  ['what', 'as', 'count', 'qty', 'when', 'where', 'give', ...(ex === 'free' ? [] : (['price'] as Step[])), 'deadline', 'who', 'check'];
const QTY_CHIPS = [1, 2, 3, 5, 10, 20, 40];
const UNIT_IDEAS: Record<Verb, string> = { want: 'boxes, trims, loaves', need: 'boxes, bags, chairs', got: 'chairs, boxes, hours' };

const QUESTION: Record<Step, (v: Verb) => string> = {
  what: (v) => (v === 'got' ? 'What have you got?' : v === 'need' ? 'What do you need done?' : 'What is it?'),
  as: () => 'Are you doing this as you, or as a business?',
  count: (v) => (v === 'need' ? 'Is everyone doing the same thing, or are there different jobs?' : v === 'got' ? 'How many people can you take?' : 'How many people?'),
  qty: () => 'How many of it?',
  when: () => 'When?',
  where: () => 'Where?',
  give: () => 'What changes hands?',
  price: (_v) => 'How much?',
  deadline: () => 'By when do you need enough people?',
  who: () => 'Who can join?',
  check: () => 'Check it',
};

const H = 3600e3;
const day = (d: number, h: number) => Date.UTC(2026, 11, d, h);
const DAYS = Array.from({ length: 10 }, (_, i) => 11 + i);
const HOURS = [9, 10, 12, 18, 19];
const iso = (ms: number) => new Date(ms).toISOString();

const GIVE: { type: Exchange['type']; label: string; sub: string; icon: IconName }[] = [
  { type: 'pay_in', label: 'Each pays', sub: 'a price per person', icon: 'gbp' },
  { type: 'pay_out', label: 'You pay them', sub: 'for their help', icon: 'gbp' },
  { type: 'split', label: 'Split a cost', sub: 'a total shared out', icon: 'users' },
  { type: 'mix', label: 'Money or a swap', sub: 'either is fine', icon: 'swap' },
  { type: 'swap', label: 'A swap', sub: 'no money', icon: 'swap' },
  { type: 'free', label: 'Free help', sub: 'nothing moves', icon: 'heart' },
];
const giveDefault: Record<Verb, Exchange['type']> = { want: 'pay_in', need: 'pay_out', got: 'pay_in' };

/** Typed text as tappable words, so a long answer wraps instead of running off the line. */
const toks = (text: string, onPress: () => void) =>
  text.split(/\s+/).filter(Boolean).flatMap((w, i) => [...(i ? [' '] : []), <Tok key={`${i}${w}`} onPress={onPress}>{w}</Tok>]);

export default function Start() {
  const { c } = useTheme();
  const top = useHeaderSpace();
  const y = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  const store = useStore();
  const { now, me } = store;
  const params = useLocalSearchParams<{ verb?: string; q?: string }>();
  const [verb, setVerb] = useState<Verb>(VERBS.includes(params.verb as Verb) ? (params.verb as Verb) : 'want');
  const [at, setAt] = useState(0);
  const [what, setWhat] = useState(typeof params.q === 'string' ? params.q : '');
  const [starter, setStarter] = useState<Draft['starter']>('person');
  const [min, setMin] = useState(8);
  const [max, setMax] = useState(12);
  const [different, setDifferent] = useState(true);
  const [jobs, setJobs] = useState<string[]>(['someone with a van']);
  // how many of the thing: 0 = no set amount (the default, and what Skip keeps)
  const [qn, setQn] = useState(0);
  const [qunit, setQunit] = useState('');
  const [qeach, setQeach] = useState(verb === 'want');
  const [d, setD] = useState(2);
  const [h, setH] = useState(3);
  const [endD, setEndD] = useState(2);
  const [weekly, setWeekly] = useState(false);
  const [place, setPlace] = useState<string>(RULES.place);
  const [online, setOnline] = useState(false);
  const [give, setGive] = useState<Exchange['type']>(giveDefault[verb]);
  const [amount, setAmount] = useState(1200);
  const [total, setTotal] = useState(24000);
  const [swapText, setSwapText] = useState('');
  const [dl, setDl] = useState(0);
  const [gate, setGate] = useState<Draft['gate']>('anyone');
  const [goAnyway, setGoAnyway] = useState<boolean>(RULES.goAnyway);
  const [noShow, setNoShow] = useState(RULES.noShowFeeMinor > 0);
  const [err, setErr] = useState<string | null>(null);

  const steps = stepsFor(verb, give);
  const step = steps[Math.min(at, steps.length - 1)];
  const seen = (s: Step) => steps.indexOf(s) < at || step === 'check';

  const fromMs = day(DAYS[d], HOURS[h]);
  const toMs = verb === 'need' ? Math.max(fromMs + 2 * H, day(DAYS[Math.max(endD, d)], 18)) : fromMs + 2 * H;
  const deadlines = [
    { label: `${RULES.deadlineHoursBefore} hours before`, ms: fromMs - RULES.deadlineHoursBefore * H },
    { label: 'The day before', ms: fromMs - 24 * H },
    { label: 'Tomorrow, 6 pm', ms: day(11, 18) },
  ].filter((x) => x.ms > now);
  const deadline = deadlines[Math.min(dl, deadlines.length - 1)] ?? { label: 'In 3 hours', ms: now + 3 * H };

  const isFixedPayIn = give === 'pay_in' && (verb !== 'want' || starter === 'business');
  const payBlocked = isFixedPayIn && !canTakePayment(starter, me.idChecked);
  const exchange: Exchange =
    give === 'split'
      ? { type: 'split', amountMinor: 0, totalMinor: total }
      : give === 'swap'
        ? { type: 'swap', amountMinor: 0, swapText: swapText.trim() || undefined }
        : give === 'free'
          ? { type: 'free', amountMinor: 0 }
          : { type: give, amountMinor: amount, ...(give === 'pay_in' && !isFixedPayIn ? { upto: true } : {}) };
  const count = verb === 'need' ? (different ? jobs.filter((j) => j.trim()).length : min) : verb === 'got' ? max : min;

  const draft: Draft = {
    verb, what, starter,
    min: verb === 'got' ? 1 : min,
    max: verb === 'got' ? max : Math.max(max, min),
    jobs: verb === 'need' && different ? jobs : [],
    span: { from: iso(fromMs), to: iso(toMs) },
    weekly, place, online, exchange, deadline: iso(deadline.ms), gate,
    rules: { ...defaultRules(), goAnyway, noShowFeeMinor: noShow ? RULES.noShowFeeWhenOnMinor : 0 },
    youIn: verb === 'want' && starter === 'person',
    ...(qn > 0 ? { qty: { n: qn, unit: qunit, each: qeach } } : {}),
  };
  const qtyText = draft.qty && qunit.trim() ? qtyWords({ ...draft.qty, unit: qunit.trim().toLowerCase() }) : '';
  const handover = hasHandover({ mode: verb === 'need' && different ? 'crew' : 'join', verb });

  const go = (i: number) => {
    setErr(null);
    setAt(Math.max(0, Math.min(i, steps.length - 1)));
  };
  const next = () => {
    if (step === 'what' && !what.trim()) return setErr('Say what it is. A few words is fine.');
    if (step === 'qty' && qn > 0 && !qunit.trim()) return setErr('Say what you are counting, like boxes.');
    if (step === 'give' && payBlocked) return setErr('Only ID-checked businesses can take money in.');
    if (step === 'check') {
      const bad = checkDraft(draft, now);
      if (bad) return setErr(bad);
      const id = store.publish(draft);
      router.replace({ pathname: '/crew/[id]', params: { id } });
      return;
    }
    go(at + 1);
  };
  const switchVerb = (v: Verb) => {
    setVerb(v);
    setGive(giveDefault[v]);
    if (v === 'got') setMax(4);
    if (v === 'want') setMax(12);
    setQeach(v === 'want');
  };

  const jump = (s: Step) => () => go(steps.indexOf(s));
  const pic = photoFor(what || IDEAS[verb][0], verb === 'need' ? 'crew' : 'join');
  const whenWords = `${fmtShortDate(iso(fromMs))}, ${fmtTime(iso(fromMs))}`;
  const giveWords =
    give === 'free' ? 'free' : give === 'swap' ? (swapText.trim() ? `a swap: ${swapText.trim()}` : 'a swap') : exchangeWords(exchange, Math.max(count, 1), weekly && give === 'pay_in').toLowerCase();

  // the sentence: every part shows once its question is answered
  const sentence = (
    <Say size={step === 'check' ? 28 : 25}>
      <Pressable
        testID="verb-pill"
        accessibilityRole="button"
        accessibilityLabel={`${VERB_WORD[verb]}. Tap to switch`}
        onPress={() => switchVerb(VERBS[(VERBS.indexOf(verb) + 1) % VERBS.length])}
        style={[styles.pill, { backgroundColor: c.ac }]}
      >
        <Text style={{ color: '#fff', fontSize: step === 'check' ? 26 : 23, fontWeight: '700', letterSpacing: -0.7 }}>{VERB_WORD[verb]}</Text>
      </Pressable>{' '}
      {what.trim() ? <Pic k={pic} /> : null}
      {what.trim() ? toks(what, jump('what')) : <Tok onPress={jump('what')}>…</Tok>}
      {seen('count') ? (
        verb === 'need' ? (
          <>
            {' '}with <Tile icon="users" />
            {toks(different ? jobs.filter((j) => j.trim()).join(' and ') || 'some help' : `${min} helpers`, jump('count'))}
          </>
        ) : (
          <>
            {' '}for <Tile icon="users" />
            <Tok onPress={jump('count')}>{verb === 'got' ? `up to ${max}` : max > min ? `${min} to ${max}` : String(min)}</Tok> people
          </>
        )
      ) : null}
      {seen('qty') && qtyText ? (
        <>
          {', '}<Tile icon="box" />
          {toks(qtyText, jump('qty'))}
        </>
      ) : null}
      {seen('when') ? (
        <>
          {' '}{weekly ? 'every' : 'on'} <Tile icon="cal" />
          {toks(weekly ? `${fmtWeekday(iso(fromMs))}, ${fmtTime(iso(fromMs))}` : whenWords, jump('when'))}
        </>
      ) : null}
      {seen('where') ? (
        <>
          {' '}{online ? '' : 'in'} <Tile icon="pin" />
          {toks(online ? 'online' : place.trim() || RULES.place, jump('where'))}
        </>
      ) : null}
      {seen('give') ? (
        <>
          {', '}<Tile icon={give === 'swap' || give === 'mix' ? 'swap' : give === 'free' ? 'heart' : 'gbp'} />
          {toks(giveWords, jump(steps.includes('price') ? 'price' : 'give'))}
        </>
      ) : null}
      {seen('deadline') ? (
        <>
          {verb === 'want' ? ', if enough join' : ''} by {toks(`${fmtWeekday(iso(deadline.ms)).slice(0, 3)} ${fmtTime(iso(deadline.ms))}.`, jump('deadline'))}
        </>
      ) : null}
    </Say>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.cv }}>
      <Animated.ScrollView
        testID="start-scroll"
        keyboardShouldPersistTaps="handled"
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 170 + insets.bottom }}
      >
        {step === 'what' ? (
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 18 }}>
            {VERBS.map((v) => {
              const on = v === verb;
              return (
                <Pressable
                  key={v}
                  testID={`verb-${v}`}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  onPress={() => switchVerb(v)}
                  style={[styles.tab, { backgroundColor: on ? c.so : c.sf, borderColor: on ? c.ac : c.ln }]}
                >
                  <Text style={{ color: on ? c.soi : c.ink, fontSize: 15, fontWeight: '800' }}>{VERB_WORD[v]}</Text>
                  <Text style={{ color: on ? c.soi : c.mu, fontSize: 12, marginTop: 2 }}>{VERB_SUB[v]}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {sentence}

        {/* progress: one dash per question */}
        <View style={styles.dots}>
          {steps.map((s, i) => (
            <View key={s} style={[styles.dot, { backgroundColor: i <= at ? c.ac : c.ch }]} />
          ))}
        </View>
        <Text style={{ color: c.mu, fontSize: 13, marginTop: 14 }}>
          {step === 'check' ? 'Tap any dotted word to change it.' : `Question ${at + 1} of ${steps.length}`}
        </Text>
        <Text testID="question" style={[styles.q, { color: c.ink }]}>{QUESTION[step](verb)}</Text>

        {step === 'what' ? (
          <>
            <Field testID="what-input" value={what} onChange={setWhat} placeholder={IDEAS[verb][0]} autoFocus />
            <Chips items={IDEAS[verb]} on={what} pick={setWhat} />
          </>
        ) : step === 'as' ? (
          <>
            <Choice icon="users" label="As me" sub="Edem, a neighbour" on={starter === 'person'} onPress={() => setStarter('person')} />
            <Choice icon="shield" label="As a business" sub={me.idChecked ? 'ID checked' : 'Needs an ID check to take money'} on={starter === 'business'} onPress={() => setStarter('business')} />
          </>
        ) : step === 'count' ? (
          verb === 'need' ? (
            <>
              <Choice icon="users" label="Different jobs" sub="a van, some space, a fixer…" on={different} onPress={() => setDifferent(true)} />
              <Choice icon="arm" label="Everyone does the same" sub="like 6 people to help" on={!different} onPress={() => setDifferent(false)} />
              {different ? (
                <>
                  {jobs.map((j, i) => (
                    <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                      <View style={{ flex: 1 }}>
                        <Field testID={`job-${i}`} value={j} onChange={(t) => setJobs(jobs.map((x, k) => (k === i ? t : x)))} placeholder="Say the job" />
                      </View>
                      {jobs.length > 1 ? (
                        <Pressable accessibilityRole="button" accessibilityLabel="Remove this job" onPress={() => setJobs(jobs.filter((_, k) => k !== i))} style={[styles.round, { borderColor: c.ln }]}>
                          <Icon name="close" size={16} color={c.mu} />
                        </Pressable>
                      ) : null}
                    </View>
                  ))}
                  <Chips items={JOB_IDEAS.filter((x) => !jobs.includes(x))} pick={(t) => setJobs([...jobs.filter((x) => x.trim()), t])} plus />
                </>
              ) : (
                <Stepper label="Helpers" value={min} set={(n) => { setMin(n); setMax(Math.max(max, n)); }} />
              )}
            </>
          ) : verb === 'got' ? (
            <Stepper label="People at most" value={max} set={setMax} />
          ) : (
            <>
              <Stepper label="It happens at" value={min} set={(n) => { setMin(n); setMax(Math.max(max, n)); }} />
              <Stepper label="Room for" value={max} set={(n) => setMax(Math.max(n, min))} />
              <Text style={{ color: c.mu, fontSize: 13.5, marginTop: 8 }}>After {max}, people wait in line for a place.</Text>
            </>
          )
        ) : step === 'qty' ? (
          <>
            <Row>
              <Chip label="No set amount" on={qn === 0} onPress={() => { setErr(null); setQn(0); }} />
              {QTY_CHIPS.map((n) => (
                <Chip key={n} label={String(n)} on={qn === n} onPress={() => setQn(n)} />
              ))}
            </Row>
            {qn > 0 ? (
              <>
                <Stepper label="How many" value={qn} set={setQn} />
                <Field testID="qty-unit" value={qunit} onChange={(t) => { setErr(null); setQunit(t); }} placeholder={UNIT_IDEAS[verb]} />
                <Choice icon="users" label="Each person" sub={`like ${qn} ${qunit.trim() || 'trims'} each`} on={qeach} onPress={() => setQeach(true)} />
                <Choice icon="box" label="In total" sub={`like ${qn} ${qunit.trim() || 'boxes'} for the whole plan`} on={!qeach} onPress={() => setQeach(false)} />
              </>
            ) : (
              <Text style={[styles.small, { color: c.mu }]}>Only if it matters, like 40 boxes or 3 trims each. You can skip this.</Text>
            )}
          </>
        ) : step === 'when' ? (
          <>
            <Row>
              {DAYS.map((x, i) => (
                <Chip key={x} label={fmtShortDate(iso(day(x, 9)))} on={i === d} onPress={() => setD(i)} />
              ))}
            </Row>
            <Row>
              {HOURS.map((x, i) => (
                <Chip key={x} label={fmtTime(iso(day(11, x)))} on={i === h} onPress={() => setH(i)} />
              ))}
            </Row>
            {verb === 'need' ? (
              <>
                <Text style={[styles.small, { color: c.mu }]}>Until</Text>
                <Row>
                  {DAYS.map((x, i) => (i >= d ? <Chip key={x} label={fmtShortDate(iso(day(x, 9)))} on={i === Math.max(endD, d)} onPress={() => setEndD(i)} /> : null))}
                </Row>
              </>
            ) : null}
            <Choice icon="cal" label="Every week" sub={RULES.perSession ? 'Each week is its own session. People pay per session.' : 'A pass for 4 weeks'} on={weekly} onPress={() => setWeekly(!weekly)} />
          </>
        ) : step === 'where' ? (
          <>
            {!online ? <Field testID="where-input" value={place} onChange={setPlace} placeholder={RULES.place} /> : null}
            <Chips items={PLACES} on={online ? '' : place} pick={(t) => { setOnline(false); setPlace(t); }} />
            <Choice icon="lock" label="My place" sub="Only people in see the address, once it’s happening" on={!online && place === 'My place'} onPress={() => { setOnline(false); setPlace('My place'); }} />
            <Choice icon="chat" label="Online" sub="No address needed" on={online} onPress={() => setOnline(!online)} />
          </>
        ) : step === 'give' ? (
          <>
            {GIVE.map((g) => (
              <Choice key={g.type} testID={`give-${g.type}`} icon={g.icon} label={g.label} sub={g.type === 'pay_in' && verb === 'want' && starter === 'person' ? 'up to a top price, paid to whoever runs it' : g.sub} on={give === g.type} onPress={() => { setErr(null); setGive(g.type); }} />
            ))}
            {payBlocked ? (
              <>
                <ReasonBox copy={{ tone: 'warn', t: 'Only ID-checked businesses can take money in.', s: starter === 'business' ? 'Check your ID to go on. It takes a minute.' : 'Go back and pick “As a business”, or pick another way.' }} />
                {starter === 'business' ? <Btn label="Check my ID" kind="ghost" onPress={() => { store.checkId(); setErr(null); }} /> : null}
              </>
            ) : null}
            {RULES.feePercent === 0 && give !== 'free' && give !== 'swap' ? <Text style={[styles.small, { color: c.mu }]}>Enough takes no fee.</Text> : null}
          </>
        ) : step === 'price' ? (
          give === 'swap' ? (
            <Field testID="swap-input" value={swapText} onChange={setSwapText} placeholder="30 chairs for a tip run" />
          ) : give === 'split' ? (
            <>
              <Money label="The total" value={total} set={setTotal} step={1000} />
              <Row>
                {[6000, 12000, 24000, 40000].map((x) => <Chip key={x} label={money(x)} on={x === total} onPress={() => setTotal(x)} />)}
              </Row>
              <Text style={{ color: c.mu, fontSize: 14, marginTop: 10 }}>
                {money(Math.ceil(total / Math.max(min, 1)))} each if {min} join. It gets cheaper as more join.
              </Text>
            </>
          ) : (
            <>
              <Money label={give === 'pay_in' ? (isFixedPayIn ? 'Each pays' : 'Up to') : 'You pay each'} value={amount} set={setAmount} step={100} />
              <Row>
                {[500, 800, 1200, 2000, 4000, 6000].map((x) => <Chip key={x} label={money(x)} on={x === amount} onPress={() => setAmount(x)} />)}
              </Row>
              {weekly && give === 'pay_in' ? <Text style={[styles.small, { color: c.mu }]}>Per session.</Text> : null}
            </>
          )
        ) : step === 'deadline' ? (
          <>
            {deadlines.map((x, i) => (
              <Choice key={x.label} icon="clock" label={x.label} sub={`${fmtWeekday(iso(x.ms))} ${fmtShortDate(iso(x.ms))}, ${fmtTime(iso(x.ms))}`} on={i === Math.min(dl, deadlines.length - 1)} onPress={() => setDl(i)} />
            ))}
            <Text style={[styles.small, { color: c.mu }]}>If it’s short by then, you can go anyway. If you don’t, it fails and nobody pays.</Text>
          </>
        ) : step === 'who' ? (
          <>
            <Choice icon="pin" label="Anyone near" sub={`Within a mile of ${online ? RULES.place : place}`} on={gate === 'anyone'} onPress={() => setGate('anyone')} />
            <Choice icon="shield" label="ID-checked only" sub="Everyone shows ID first" on={gate === 'id'} onPress={() => setGate('id')} />
            <Choice icon="lock" label="Invite only" sub="Only people with your link" on={gate === 'invite'} onPress={() => setGate('invite')} />
            {handover ? <Text style={[styles.small, { color: c.mu }]}>Things change hands here, so people taking a job show ID first.</Text> : null}
          </>
        ) : (
          <CheckCard draft={draft} count={count} handover={handover} goAnyway={goAnyway} setGoAnyway={setGoAnyway} noShow={noShow} setNoShow={setNoShow} />
        )}

        {err ? <ReasonBox copy={{ tone: 'warn', t: err }} /> : null}
      </Animated.ScrollView>

      <View style={[styles.dock, { paddingBottom: insets.bottom + 14, backgroundColor: c.cv }]}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {at > 0 ? (
            <Pressable testID="builder-back" accessibilityRole="button" accessibilityLabel="Back a question" onPress={() => go(at - 1)} style={[styles.backBtn, { borderColor: c.ln, backgroundColor: c.sf }]}>
              <Icon name="back" size={20} color={c.ink} />
            </Pressable>
          ) : null}
          <View style={{ flex: 1 }}>
            <Btn label={step === 'check' ? 'Publish' : step === 'what' ? 'Next' : 'Next'} onPress={next} />
          </View>
        </View>
        {step !== 'check' && step !== 'what' ? (
          <Pressable
            testID="builder-skip"
            accessibilityRole="button"
            onPress={() => {
              if (step === 'qty' && !qunit.trim()) setQn(0); // half an amount: drop it
              go(at + 1);
            }}
            style={{ alignItems: 'center', paddingTop: 10 }}
          >
            <Text style={{ color: c.mu, fontSize: 14, fontWeight: '600' }}>Skip · keep what’s shown</Text>
          </Pressable>
        ) : null}
      </View>
      <Header lead="back" back="Cancel" title="Start anything" scrollY={y} />
    </View>
  );
}

function CheckCard({ draft, count, handover, goAnyway, setGoAnyway, noShow, setNoShow }: {
  draft: Draft; count: number; handover: boolean; goAnyway: boolean; setGoAnyway: (b: boolean) => void; noShow: boolean; setNoShow: (b: boolean) => void;
}) {
  const { c } = useTheme();
  const ex = draft.exchange;
  const row = (k: string, v: string) => (
    <View style={[styles.kv, { borderTopColor: c.ln }]}>
      <Text style={{ color: c.mu, fontSize: 14.5 }}>{k}</Text>
      <Text style={{ color: c.ink, fontSize: 14.5, fontWeight: '700', flexShrink: 1, textAlign: 'right' }}>{v}</Text>
    </View>
  );
  return (
    <>
      <Card style={{ marginTop: 4, paddingVertical: 6 }}>
        {row('Who’s needed', draft.verb === 'need' && draft.jobs.length ? draft.jobs.filter((j) => j.trim()).join(', ') : draft.verb === 'got' ? `Up to ${draft.max} people` : `${draft.min} to ${draft.max} people`)}
        {draft.qty ? row('How many', qtyWords({ ...draft.qty, unit: draft.qty.unit.trim().toLowerCase() })) : null}
        {row('It happens when', draft.verb === 'need' && draft.jobs.length ? 'every job is taken' : `${draft.min} ${draft.min === 1 ? 'is' : 'are'} in`)}
        {row('What’s given', exchangeWords(ex, Math.max(count, 1), draft.weekly && ex.type === 'pay_in'))}
        {row('Who can join', draft.gate === 'id' || handover ? 'ID-checked people' : draft.gate === 'invite' ? 'Invite only' : 'Anyone near')}
        {row('Money', ex.type === 'free' || ex.type === 'swap' ? 'No money moves' : 'Held by our payment partner')}
      </Card>
      <Choice testID="rule-go-anyway" icon="check" label="Go anyway if it’s short" sub="At the deadline you choose. Else it fails and nobody pays." on={goAnyway} onPress={() => setGoAnyway(!goAnyway)} />
      <Choice testID="rule-no-show" icon="alert" label={`No-show fee, ${money(RULES.noShowFeeWhenOnMinor)}`} sub="Off unless you turn it on. Taken from the hold." on={noShow} onPress={() => setNoShow(!noShow)} />
    </>
  );
}

function Field({ value, onChange, placeholder, testID, autoFocus }: { value: string; onChange: (t: string) => void; placeholder: string; testID?: string; autoFocus?: boolean }) {
  const { c } = useTheme();
  return (
    <TextInput
      testID={testID}
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={c.fa}
      autoFocus={autoFocus}
      returnKeyType="done"
      maxLength={80}
      style={[styles.field, { color: c.ink, backgroundColor: c.sf, borderColor: c.ln }]}
    />
  );
}

function Row({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>{children}</View>;
}

function Chip({ label, on, onPress, plus }: { label: string; on?: boolean; onPress: () => void; plus?: boolean }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      onPress={onPress}
      style={[styles.chip, { backgroundColor: on ? c.so : c.sf, borderColor: on ? c.ac : c.ln }]}
    >
      {plus ? <Icon name="plus" size={14} color={c.ink} /> : null}
      <Text style={{ color: on ? c.soi : c.ink, fontSize: 14.5, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

function Chips({ items, on, pick, plus }: { items: string[]; on?: string; pick: (t: string) => void; plus?: boolean }) {
  return (
    <Row>
      {items.map((t) => (
        <Chip key={t} label={t} on={t === on} plus={plus} onPress={() => pick(t)} />
      ))}
    </Row>
  );
}

function Choice({ icon, label, sub, on, onPress, testID }: { icon: IconName; label: string; sub: string; on: boolean; onPress: () => void; testID?: string }) {
  const { c } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={[styles.choice, { backgroundColor: on ? c.so : c.sf, borderColor: on ? c.ac : c.ln }]}
    >
      <View style={[styles.choiceIc, { backgroundColor: on ? c.ac : c.ch }]}>
        <Icon name={on ? 'check' : icon} size={17} color={on ? '#fff' : c.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: on ? c.soi : c.ink, fontSize: 16, fontWeight: '700' }}>{label}</Text>
        <Text style={{ color: on ? c.soi : c.mu, fontSize: 13, marginTop: 2 }}>{sub}</Text>
      </View>
    </Pressable>
  );
}

function Stepper({ label, value, set }: { label: string; value: number; set: (n: number) => void }) {
  const { c } = useTheme();
  const btn = (name: 'minus' | 'plus', n: number, a11y: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={() => set(Math.max(1, Math.min(99, n)))} style={[styles.round, { borderColor: c.ln, backgroundColor: c.sf }]}>
      <Icon name={name} size={18} color={c.ink} />
    </Pressable>
  );
  return (
    <View style={[styles.stepper, { borderColor: c.ln, backgroundColor: c.sf }]}>
      <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700', flex: 1 }}>{label}</Text>
      {btn('minus', value - 1, `Fewer: ${label}`)}
      <Text style={{ color: c.ink, fontSize: 22, fontWeight: '800', minWidth: 44, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{value}</Text>
      {btn('plus', value + 1, `More: ${label}`)}
    </View>
  );
}

function Money({ label, value, set, step }: { label: string; value: number; set: (n: number) => void; step: number }) {
  const { c } = useTheme();
  const btn = (name: 'minus' | 'plus', n: number) => (
    <Pressable accessibilityRole="button" accessibilityLabel={name === 'plus' ? 'More' : 'Less'} onPress={() => set(Math.max(0, n))} style={[styles.round, { borderColor: c.ln, backgroundColor: c.sf }]}>
      <Icon name={name} size={18} color={c.ink} />
    </Pressable>
  );
  return (
    <View style={[styles.stepper, { borderColor: c.ln, backgroundColor: c.sf }]}>
      <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700', flex: 1 }}>{label}</Text>
      {btn('minus', value - step)}
      <Text testID="money-value" style={{ color: c.ink, fontSize: 22, fontWeight: '800', minWidth: 70, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{money(value)}</Text>
      {btn('plus', value + step)}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', height: 40, paddingHorizontal: 12, borderRadius: 13 },
  tab: { flex: 1, borderRadius: 18, borderWidth: 1.5, paddingHorizontal: 11, paddingVertical: 10 },
  dots: { flexDirection: 'row', gap: 4, marginTop: 22 },
  dot: { flex: 1, height: 4, borderRadius: 2 },
  q: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5, marginTop: 4, marginBottom: 12 },
  field: { height: 54, borderRadius: 16, borderWidth: 1.5, paddingHorizontal: 16, fontSize: 17, marginTop: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1.5 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, borderWidth: 1.5, padding: 14, marginTop: 10 },
  choiceIc: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  round: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 18, borderWidth: 1.5, paddingHorizontal: 14, paddingTop: 4, paddingBottom: 10, marginTop: 10 },
  small: { fontSize: 13.5, marginTop: 12, lineHeight: 19 },
  kv: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 11, borderTopWidth: 1 },
  backBtn: { width: 58, height: 58, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12 },
});
