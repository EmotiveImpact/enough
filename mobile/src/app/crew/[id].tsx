import { useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, alpha, useBarHeight } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { RoleSeats } from '@/components/PlanCard';
import { B, Cal, Face, Pic, Say, Tile } from '@/components/Sentence';
import { Btn, Card, DemoPill, ReasonBox } from '@/components/ui';
import { faces, photos } from '@/assets';
import { dayNum, fmtShortDate, fmtTime, fmtWeekday, word } from '@/lib/demo';
import { ROLE, exchangeWords, lifeWords, metaFor, person, priceWords, rolesFor, spanWords, takeWords } from '@/lib/crews';
import { needsId } from '@/lib/rules';
import { YOU, exchangeOf, labelOf, qtyWords, waitingIn, type Role } from '@/lib/match';
import { useCrew, useStore } from '@/lib/store';
import { useTheme } from '@/theme';

const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const HERO = 270;
const LIFT = 96;

export default function CrewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const crew = useCrew(String(id));
  const { c } = useTheme();
  if (!crew) {
    return (
      <View style={{ flex: 1, backgroundColor: c.cv, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ color: c.ink, fontSize: 22, fontWeight: '700' }}>Plan not found</Text>
        <Btn label="Back to plans" kind="ghost" onPress={() => router.replace('/')} />
      </View>
    );
  }
  return <CrewBody crew={crew} />;
}

type CrewView = NonNullable<ReturnType<typeof useCrew>>;

function CrewBody({ crew }: { crew: CrewView }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const bar = useBarHeight();
  const store = useStore();
  const y = useRef(new Animated.Value(0)).current;
  const [msg, setMsg] = useState<string | null>(null);
  const { plan, status: st, mine, held, can } = crew;
  const heldUntil = held ? fmtTime(held.until) : '';
  const meta = metaFor(plan);
  const owner = person(plan.ownerId);
  const fits = rolesFor(store.me.haves);
  const isJoin = plan.mode === 'join';

  // The role you would take: the first open one that fits you, else the first open one.
  const open = plan.slots.filter((s) => s.filledBy.length < s.need).map((s) => s.role);
  const target: Role | undefined = isJoin ? plan.slots[0]?.role : open.find((r) => fits.has(r)) ?? open[0];
  const reason = target ? can(target) : null;
  const life = lifeWords(plan, crew.now);
  const owns = plan.ownerId === YOU;
  const waiting = waitingIn(plan, YOU);
  const full = reason?.code === 'ROLE_FULL';
  const ex = exchangeOf(plan, plan.slots.find((s) => s.role !== 'Connector') ?? plan.slots[0]);
  const exWords = exchangeWords(ex, Math.max(plan.slots[0]?.filledBy.length ?? 1, plan.slots[0]?.need ?? 1), !!plan.weekly && ex.type === 'pay_in');
  const closes = `${fmtShortDate(plan.deadline)}, ${fmtTime(plan.deadline)}`;
  const failsAt = st.failsAt ? `${fmtWeekday(st.failsAt).slice(0, 3)} ${fmtTime(st.failsAt)}` : '';
  const say = (ok: boolean, words: string) => setMsg(ok ? null : words);

  const take = () => {
    if (!target) return;
    if (needsId(plan) && !store.me.idChecked) {
      router.push({ pathname: '/id', params: { id: plan.id, role: target } });
      return;
    }
    const r = store.take(plan.id, target);
    if (r.code !== 'OK') return setMsg(takeWords(r));
    setMsg(null);
    // the last slot makes it happen: show the shared moment
    const last = isJoin ? st.total - st.filled === 1 : open.length === 1;
    if (last) router.push({ pathname: '/happening', params: { crew: plan.id } });
  };

  const room = () => router.push({ pathname: '/room/[id]', params: { id: plan.id } });

  const others = plan.slots.flatMap((s) => s.filledBy).filter((p) => p !== YOU);
  const line = st.life === 'failed'
    ? 'It didn’t fill by the deadline'
    : st.life === 'cancelled'
      ? 'Called off'
      : st.life === 'short'
        ? `Short by ${word(st.left)} at the deadline`
        : st.happening
    ? plan.events?.some((e) => e.kind === 'go anyway') ? 'Going ahead with fewer' : isJoin ? 'Enough are in' : 'Every job is taken'
    : `${word(st.left)} more ${isJoin ? (st.left === 1 ? 'person' : 'people') : st.left === 1 ? 'job' : 'jobs'} and it happens`;

  const parallax = {
    transform: [
      { translateY: y.interpolate({ inputRange: [-200, 0, 300], outputRange: [-100, 0, 118], extrapolateRight: 'clamp' }) },
      { scale: y.interpolate({ inputRange: [-200, 0, 300], outputRange: [1.4, 1, 1.08], extrapolate: 'clamp' }) },
    ],
  };

  const mover = plan.slots.find((s) => s.role === 'Mover')?.filledBy[0];

  return (
    <View style={{ flex: 1, backgroundColor: c.cv }}>
      <Animated.ScrollView
        testID="crew-scroll"
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: bar, paddingBottom: 200 + insets.bottom }}
      >
        <View style={{ height: HERO, overflow: 'hidden' }}>
          <Animated.View style={[StyleSheet.absoluteFill, parallax]}>
            <Image source={photos[meta.hero]} style={{ flex: 1 }} contentFit="cover" />
          </Animated.View>
          <LinearGradient
            colors={['rgba(10,12,20,0)', 'rgba(10,12,20,0)', alpha(c.cv, 0), c.cv]}
            locations={[0, 0.4, 0.55, 1]}
            style={StyleSheet.absoluteFill}
          />
        </View>

        <View style={{ marginTop: -LIFT, paddingHorizontal: 20 }}>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <DemoPill label={isJoin ? (plan.verb === 'got' ? 'Offer' : 'Join plan') : 'Crew'} />
            <View testID="life-tag" style={[styles.chip, { backgroundColor: life.ok ? c.okb : life.life === 'short' ? c.wnb : c.sf }]}>
              <Text style={{ color: life.ok ? c.oki : life.life === 'short' ? c.wni : c.ink, fontSize: 13, fontWeight: '700' }}>{life.tag}</Text>
            </View>
            {needsId(plan) ? (
              <View style={[styles.chip, { backgroundColor: c.sf }]}>
                <Icon name="shield" size={14} color={c.oki} />
                <Text style={{ color: c.oki, fontSize: 13, fontWeight: '700' }}>ID-checked</Text>
              </View>
            ) : null}
          </View>
          <Text style={[styles.title, { color: c.ink }]}>{plan.title}</Text>
          <View style={styles.prov}>
            {owner.face ? (
              <Image source={faces[owner.face]} style={{ width: 30, height: 30, borderRadius: 15 }} />
            ) : (
              <View style={[styles.you, { backgroundColor: c.ac }]}>
                <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>You</Text>
              </View>
            )}
            <Text numberOfLines={1} style={{ color: c.mu, fontSize: 15, flexShrink: 1 }}>
              <Text style={{ color: c.ink, fontWeight: '700' }}>{owner.full}</Text> · {plan.starter === 'business' ? 'Business' : 'Started it'} · {owner.vouches} vouches
            </Text>
          </View>

          {/* the same group card as a Join plan; only the slot row changes */}
          <Card style={{ marginTop: 18, borderRadius: 26 }}>
            <View style={styles.gtop}>
              <Text style={[styles.gnum, { color: c.ink }]}>
                {st.filled}
                <Text style={{ color: c.fa, fontSize: 22 }}>/{st.total}</Text>
              </Text>
              <View style={[styles.gtx, { borderLeftColor: c.ln }]}>
                <Text style={{ color: c.ink, fontSize: 17, fontWeight: '700' }}>{isJoin ? 'people in' : 'jobs taken'}</Text>
                <Text style={{ color: c.mu, fontSize: 14, marginTop: 1 }}>{line}</Text>
              </View>
            </View>
            <View style={{ marginTop: 16 }}>
              {isJoin ? (
                <View style={styles.seats}>
                  {Array.from({ length: Math.min(Math.max(st.total, plan.slots[0].filledBy.length), 10) }, (_, i) => {
                    const who = plan.slots[0].filledBy[i];
                    return who === YOU ? (
                      <View key={i} style={[styles.seat, { backgroundColor: c.ac, borderColor: c.sf }]}>
                        <Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '800' }}>You</Text>
                      </View>
                    ) : who ? (
                      <View key={i} style={[styles.seat, { backgroundColor: c.ch, borderColor: c.sf }]} />
                    ) : (
                      <View key={i} style={[styles.seat, { borderColor: c.fa, borderStyle: 'dashed' }]}>
                        <Icon name="plus" size={14} color={c.fa} />
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {plan.slots.map((s) => {
                    const who = s.filledBy[0];
                    const fit = !who && fits.has(s.role);
                    const p = who && who !== YOU ? person(who) : null;
                    return (
                      <View
                        key={s.id}
                        style={[
                          styles.tile,
                          { backgroundColor: fit ? c.so : c.cv },
                          !who && { borderWidth: 1.5, borderStyle: 'dashed', borderColor: fit ? c.ac : c.fa },
                        ]}
                      >
                        <View>
                          <RoleSeats size={46} seats={[{ role: s.role, you: who === YOU, face: p?.face, fits: fit }]} />
                          <View style={[styles.badge, { backgroundColor: c.sf, borderColor: fit ? c.so : c.cv }]}>
                            <Icon name={ROLE[s.role].icon} size={11} color={c.ink} />
                          </View>
                        </View>
                        <Text style={{ color: c.ink, fontSize: 14, fontWeight: '800', marginTop: 8 }} numberOfLines={1}>{labelOf(s)}</Text>
                        <Text style={{ color: fit ? c.aci : c.mu, fontSize: 12, fontWeight: fit ? '700' : '500', marginTop: 1 }} numberOfLines={1}>
                          {fit ? 'Fits you' : who === YOU ? 'You' : p ? `${p.name} · ${s.role === 'Connector' ? 'lead' : p.has.replace(/^has /, '')}` : 'Open'}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
            <View style={[styles.sub, { borderTopColor: c.ln }]}>
              <Text style={{ color: c.mu, fontSize: 14 }}>
                <Text style={{ color: c.ink, fontWeight: '700' }}>{spanWords(plan)}</Text>
              </Text>
              <Text style={{ color: c.mu, fontSize: 14 }}>{st.life === 'failed' || st.life === 'short' ? 'Closed' : 'Closes'} {closes}</Text>
            </View>
          </Card>

          {!isJoin && !mine && !st.happening && target ? (
            <Say size={27} style={{ marginTop: 22 }}>
              I’m in as <Tile icon={ROLE[target].icon} />
              <B>{labelOf(plan.slots.find((s) => s.role === target)!).toLowerCase()}</B> from <Cal month={MON[new Date(plan.span.from).getUTCMonth()]} day={dayNum(plan.span.from)} />
              <B>{fmtShortDate(plan.span.from)}</B> to <Cal month={MON[new Date(plan.span.to).getUTCMonth()]} day={dayNum(plan.span.to)} />
              <B>{fmtShortDate(plan.span.to)}.</B>
            </Say>
          ) : !isJoin && plan.what ? (
            <Say size={26} style={{ marginTop: 22 }}>
              {owner.face ? <Face k={owner.face} /> : null}
              <B>{owner.name}</B> {owns ? 'need' : 'needs'} <Pic k={meta.thumb} />
              <B>{`${plan.what.replace(/^to /, 'to ')}${plan.qty ? ',' : ''}`}</B>
              {plan.qty ? (
                <>
                  {' '}<Tile icon="box" />
                  <B>{`${qtyWords(plan.qty)},`}</B>
                </>
              ) : null} on <Tile icon="cal" />
              <B>{fmtShortDate(plan.span.from)}</B> at <Tile icon="pin" />
              <B>{`${plan.place ?? plan.area}.`}</B> It gives <Tile icon={ex.type === 'swap' || ex.type === 'mix' ? 'swap' : ex.type === 'free' ? 'heart' : 'gbp'} />
              <B>{`${exWords.replace(/^Pays /, '').toLowerCase()}.`}</B>
            </Say>
          ) : !isJoin ? (
            <Say size={26} style={{ marginTop: 22 }}>
              {owner.face ? <Face k={owner.face} /> : null}
              <B>{owner.name}</B> {plan.ownerId === YOU ? 'need' : 'needs'} <Tile icon={ROLE[plan.slots[0]?.role ?? 'Holder'].icon} />
              <B>{meta.need}</B> for <B>{meta.what}</B> from <Tile icon="cal" />
              <B>{fmtShortDate(plan.span.from)}</B> to <B>{fmtShortDate(plan.span.to)}.</B>
              {mover ? (
                <>
                  {' '}
                  {person(mover).face ? <Face k={person(mover).face!} /> : null}
                  <B>{person(mover).name}</B> brings them in <Pic k="c_van" />
                  <B>a van.</B>
                </>
              ) : null}
            </Say>
          ) : (
            <Say size={26} style={{ marginTop: 22 }}>
              {owner.face ? <Face k={owner.face} /> : null}
              <B>{owner.name}</B> {plan.verb === 'got' ? (owns ? 'have got' : 'has got') : owns ? 'want' : 'wants'} <Pic k={meta.thumb} />
              <B>{`${(plan.what ?? plan.title).replace(/^./, (x) => x.toLowerCase())}${plan.qty ? ',' : ''}`}</B>
              {plan.qty ? (
                <>
                  {' '}<Tile icon="box" />
                  <B>{`${qtyWords(plan.qty)},`}</B>
                </>
              ) : null} {plan.weekly ? 'every' : 'on'} <Tile icon="cal" />
              <B>{plan.weekly ? fmtWeekday(plan.span.from) : fmtShortDate(plan.span.from)}</B> at <Tile icon="pin" />
              <B>{plan.place ?? plan.area}</B> for <Tile icon={ex.type === 'swap' || ex.type === 'mix' ? 'swap' : ex.type === 'free' ? 'heart' : 'gbp'} />
              <B>{exWords.toLowerCase()}</B>{plan.verb === 'got' ? '.' : <> if <B>{String(st.total)}</B> join.</>}
            </Say>
          )}

          {!isJoin ? (
            <Card style={{ marginTop: 20, paddingVertical: 4 }}>
              {plan.slots.map((s, i) => {
                const who = s.filledBy[0];
                const p = who ? person(who) : null;
                const fit = !who && fits.has(s.role);
                return (
                  <View key={s.id} style={[styles.role, i > 0 && { borderTopWidth: 1, borderTopColor: c.ln }]}>
                    {p?.face ? (
                      <Image source={faces[p.face]} style={styles.roleFace} />
                    ) : who === YOU ? (
                      <View style={[styles.roleFace, styles.center, { backgroundColor: c.ac }]}>
                        <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>You</Text>
                      </View>
                    ) : (
                      <View style={[styles.roleFace, styles.center, { borderWidth: 2, borderStyle: 'dashed', borderColor: fit ? c.ac : c.fa }]}>
                        <Icon name={ROLE[s.role].icon} size={18} color={fit ? c.aci : c.fa} />
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700' }}>{labelOf(s)}{s.required === false ? ' · nice to have' : ''}</Text>
                      <Text style={{ color: c.mu, fontSize: 13.5, marginTop: 1 }} numberOfLines={1}>
                        {who ? `${who === YOU ? 'You' : p!.name} · ${meta.roleNote[s.role] ?? ROLE[s.role].does}` : `Open · ${meta.roleNote[s.role] ?? ROLE[s.role].does}`}
                      </Text>
                    </View>
                    {fit ? (
                      <View style={[styles.fit, { backgroundColor: c.so }]}>
                        <Text style={{ color: c.soi, fontSize: 12.5, fontWeight: '800' }}>Fits you</Text>
                      </View>
                    ) : p && who !== YOU ? (
                      <Text style={{ color: c.mu, fontSize: 13 }}>{p.vouches} vouches</Text>
                    ) : null}
                  </View>
                );
              })}
            </Card>
          ) : null}

          {msg ? <ReasonBox copy={{ tone: 'warn', t: msg }} /> : null}
          {st.life === 'short' ? (
            <>
              <ReasonBox
                copy={{
                  tone: 'warn',
                  t: `It’s short: ${st.filled} of ${st.total} by the deadline.`,
                  s: owns
                    ? `Go anyway with who’s in, or let it fail. If you do nothing, it fails ${failsAt} and nobody pays.`
                    : `${owner.name} can go anyway. Else it fails ${failsAt} and nobody pays.`,
                }}
              />
              {owns ? (
                <View testID="owner-actions" style={{ marginTop: 12, gap: 6 }}>
                  <Btn label={`Go anyway with ${st.filled}`} onPress={() => say(store.goAnyway(plan.id), 'Could not go ahead.')} />
                  <Btn label="Give it 2 more days" kind="ghost" onPress={() => say(store.extend(plan.id, 2), 'You can extend twice at most.')} />
                  <Btn label="Let it fail. Nobody pays" kind="ghost" onPress={() => say(store.letFail(plan.id), 'Could not change it.')} />
                </View>
              ) : null}
            </>
          ) : st.life === 'failed' ? (
            <ReasonBox copy={{ tone: 'off', t: 'It didn’t fill. Nobody paid.', s: 'Every hold was dropped. Start it again with new terms any time.' }} />
          ) : st.life === 'cancelled' ? (
            <ReasonBox copy={{ tone: 'off', t: 'Called off. Nobody paid.', s: 'Everyone in was told why.' }} />
          ) : held ? (
            <ReasonBox copy={{ tone: 'ok', t: `Your spot is held until ${heldUntil}.`, s: 'Someone dropped out and you were first in line. Take it by then, or it goes to the next person waiting.' }} />
          ) : st.happening ? (
            <ReasonBox copy={{ tone: 'ok', t: plan.events?.some((e) => e.kind === 'go anyway') ? 'It’s happening, with fewer people.' : isJoin ? 'It’s happening. Enough are in.' : 'It’s happening. Every job is taken.', s: isJoin ? 'Next: each person confirms. Late joiners can come in up to the max.' : 'Next: say you’re in, book the handover, then vouch.' }} />
          ) : waiting ? (
            <ReasonBox copy={{ tone: 'info', t: `You’re number ${waiting.waitlist!.indexOf(YOU) + 1} on the waitlist.`, s: 'If someone drops out, their place is yours.' }} />
          ) : mine ? (
            <ReasonBox copy={{ tone: 'info', t: owns ? 'You started this.' : isJoin ? 'You’re in.' : `You’re in as ${labelOf(mine).toLowerCase()}.`, s: `It happens when ${word(st.left)} more ${isJoin ? (st.left === 1 ? 'joins' : 'join') : st.left === 1 ? 'job is taken' : 'jobs are taken'}. Closes ${closes}.` }} />
          ) : null}
          {owns && (st.life === 'open' || st.life === 'filling') ? (
            <View testID="owner-actions" style={{ marginTop: 8 }}>
              <Btn label="Give it 2 more days" kind="ghost" onPress={() => say(store.extend(plan.id, 2), 'You can extend twice at most.')} />
              <Btn label="Call it off" kind="ghost" onPress={() => say(store.cancel(plan.id), 'Could not call it off.')} />
            </View>
          ) : null}

          <View style={[styles.money, { backgroundColor: c.sf }]}>
            <Icon name="lock" size={18} color={c.mu} />
            <Text style={{ color: c.mu, fontSize: 13.5, lineHeight: 19, flex: 1 }}>
              {ex.type === 'free' || ex.type === 'swap'
                ? 'No money moves in this plan.'
                : 'Nothing is taken until it happens. Money sits with a payment partner, never with Enough.'}
              {ex.type === 'mix' ? ' Cash or a swap is fine too.' : ''}
              {plan.rules?.noShowFeeMinor ? ` No-show fee is on.` : ''}
            </Text>
          </View>
          {needsId(plan) ? (
            <View style={[styles.money, { backgroundColor: c.sf, marginTop: 8 }]}>
              <Icon name="camera" size={18} color={c.mu} />
              <Text style={{ color: c.mu, fontSize: 13.5, lineHeight: 19, flex: 1 }}>Everyone shows ID before they join. Photos of what is inside at every handover.</Text>
            </View>
          ) : null}
        </View>
      </Animated.ScrollView>

      <View style={[styles.dock, { paddingBottom: insets.bottom + 14, backgroundColor: c.cv }]}>
        <LinearGradient colors={[alpha(c.cv, 0), c.cv]} style={styles.dockFade} pointerEvents="none" />
        {st.closed ? (
          <Btn label={st.life === 'failed' && owns ? 'Start it again' : 'Back to plans'} kind={st.life === 'failed' && owns ? 'dark' : 'ghost'} onPress={() => (st.life === 'failed' && owns ? router.replace({ pathname: '/start', params: { verb: plan.verb ?? 'want', q: plan.what ?? plan.title } }) : router.replace('/'))} />
        ) : held ? (
          <>
            <Btn label="Take my spot" onPress={() => say(store.acceptHold(plan.id), 'The time ran out. It went to the next person.')} />
            <Btn label="Pass it on" kind="ghost" onPress={() => store.leave(plan.id)} />
          </>
        ) : waiting ? (
          <Btn label="Leave the waitlist" kind="ghost" onPress={() => store.leave(plan.id)} />
        ) : st.happening && mine ? (
          <>
            <Btn label={isJoin ? 'Share it with neighbours' : 'Open the crew room'} onPress={isJoin ? () => router.replace('/') : room} />
            {!owns ? <Btn label="I can’t make it" kind="ghost" onPress={() => store.leave(plan.id)} /> : null}
          </>
        ) : mine ? (
          <>
            <Btn label={isJoin ? 'Share it with neighbours' : 'Open the crew room'} kind="dark" onPress={isJoin ? () => router.replace('/') : room} />
            {!owns ? <Btn label="Leave this plan" kind="ghost" onPress={() => store.leave(plan.id)} /> : null}
          </>
        ) : full && target ? (
          <Btn label="Join the waitlist" onPress={() => say(store.wait(plan.id, target), 'Could not join the waitlist.')} />
        ) : (st.happening && !isJoin) || !target ? (
          <Btn label="Back to plans" kind="ghost" onPress={() => router.replace('/')} />
        ) : (
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <View style={[styles.pay, { backgroundColor: c.sf, borderColor: c.ln }]}>
              <Text style={{ color: c.ink, fontSize: 16, fontWeight: '800' }}>{priceWords(plan).replace(' or a swap', '')}</Text>
              {ex.type === 'mix' ? <Text style={{ color: c.mu, fontSize: 12 }}>or a swap</Text> : null}
            </View>
            <View style={{ flex: 1 }}>
              <Btn label={isJoin ? 'I’m in' : `Take the ${target === 'Helper' ? labelOf(plan.slots.find((s) => s.role === target)!).toLowerCase() : target} slot`} onPress={take} />
            </View>
          </View>
        )}
        {held ? null : !mine && !waiting && !full && !st.closed && reason && reason.code !== 'OK' ? (
          <Text style={{ color: c.wni, fontSize: 13, textAlign: 'center', marginTop: 8 }}>{takeWords(reason)}</Text>
        ) : !mine && !st.happening && !isJoin && plan.ownerId !== YOU ? (
          <Btn label={`Ask ${owner.name}`} kind="ghost" onPress={room} />
        ) : null}
      </View>

      <Header scrollY={y} lead="back" back="Home" title={plan.title} titleAt={HERO - LIFT + 80} />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 30, lineHeight: 34, fontWeight: '800', letterSpacing: -1, marginTop: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, paddingHorizontal: 11, borderRadius: 15 },
  prov: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 10 },
  you: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  gtop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  gnum: { fontSize: 46, fontWeight: '800', letterSpacing: -2.2, fontVariant: ['tabular-nums'] },
  gtx: { borderLeftWidth: 1, paddingLeft: 14, flex: 1 },
  seats: { flexDirection: 'row', gap: 7 },
  seat: { flex: 1, aspectRatio: 1, borderRadius: 999, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  sub: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 14, marginTop: 14, paddingTop: 11, borderTopWidth: 1, borderStyle: 'dashed' },
  role: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  tile: { flex: 1, alignItems: 'center', borderRadius: 20, paddingVertical: 14, paddingHorizontal: 6 },
  badge: { position: 'absolute', right: -4, bottom: -2, width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  roleFace: { width: 40, height: 40, borderRadius: 20 },
  center: { alignItems: 'center', justifyContent: 'center' },
  fit: { borderRadius: 9, paddingHorizontal: 9, paddingVertical: 5 },
  money: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', borderRadius: 18, padding: 14, marginTop: 16 },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12 },
  dockFade: { position: 'absolute', left: 0, right: 0, top: -30, height: 30 },
  pay: { height: 58, minWidth: 92, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
