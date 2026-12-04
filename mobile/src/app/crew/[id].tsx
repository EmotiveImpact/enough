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
import { dayNum, fmtShortDate, money, word } from '@/lib/demo';
import { ROLE, metaFor, payWords, person, rolesFor, spanWords, takeWords } from '@/lib/crews';
import { YOU, type Role } from '@/lib/match';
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
  const { plan, status: st, mine, can } = crew;
  const meta = metaFor(plan);
  const owner = person(plan.ownerId);
  const fits = rolesFor(store.me.haves);
  const isJoin = plan.mode === 'join';

  // The role you would take: the first open one that fits you, else the first open one.
  const open = plan.slots.filter((s) => s.filledBy.length < s.need).map((s) => s.role);
  const target: Role | undefined = isJoin ? 'Joiner' : open.find((r) => fits.has(r)) ?? open[0];
  const reason = target ? can(target) : null;

  const take = () => {
    if (!target) return;
    if (!isJoin && !store.me.idChecked) {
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
  const line = st.happening
    ? 'Every role is filled'
    : `${word(st.total - st.filled)} more ${isJoin ? (st.total - st.filled === 1 ? 'person' : 'people') : st.total - st.filled === 1 ? 'role' : 'roles'} and it happens`;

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
            <DemoPill label={isJoin ? 'Join plan' : 'Crew'} />
            <View style={[styles.chip, { backgroundColor: c.sf }]}>
              <Icon name="shield" size={14} color={c.oki} />
              <Text style={{ color: c.oki, fontSize: 13, fontWeight: '700' }}>ID-checked crew</Text>
            </View>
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
              <Text style={{ color: c.ink, fontWeight: '700' }}>{owner.full}</Text> · Connector · {owner.vouches} vouches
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
                <Text style={{ color: c.ink, fontSize: 17, fontWeight: '700' }}>{isJoin ? 'people in' : 'roles filled'}</Text>
                <Text style={{ color: c.mu, fontSize: 14, marginTop: 1 }}>{line}</Text>
              </View>
            </View>
            <View style={{ marginTop: 16 }}>
              {isJoin ? (
                <View style={styles.seats}>
                  {Array.from({ length: Math.min(st.total, 10) }, (_, i) => {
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
                        <Text style={{ color: c.ink, fontSize: 14, fontWeight: '800', marginTop: 8 }}>{s.role}</Text>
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
              <Text style={{ color: c.mu, fontSize: 14 }}>Closes {fmtShortDate(plan.deadline)}, 6 pm</Text>
            </View>
          </Card>

          {!isJoin && !mine && !st.happening && target ? (
            <Say size={27} style={{ marginTop: 22 }}>
              I’m in as <Tile icon={ROLE[target].icon} />
              <B>the {target}</B> from <Cal month={MON[new Date(plan.span.from).getUTCMonth()]} day={dayNum(plan.span.from)} />
              <B>{fmtShortDate(plan.span.from)}</B> to <Cal month={MON[new Date(plan.span.to).getUTCMonth()]} day={dayNum(plan.span.to)} />
              <B>{fmtShortDate(plan.span.to)}.</B>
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
              I want <Pic k={meta.thumb} />
              <B>{plan.title}</B> on <Tile icon="cal" />
              <B>{fmtShortDate(plan.span.from)}</B> for up to <Tile icon="gbp" />
              <B>{money(plan.pay.priceMinor)}</B> if <B>{st.total}</B> join.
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
                      <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700' }}>{s.role}</Text>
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
          {st.happening ? (
            <ReasonBox copy={{ tone: 'ok', t: 'It’s happening. Every slot is filled.', s: 'Next: say you’re in, book the handover, then vouch.' }} />
          ) : mine ? (
            <ReasonBox copy={{ tone: 'info', t: `You’re the ${mine.role === 'Joiner' ? 'newest one in' : mine.role}.`, s: `It happens when ${word(st.total - st.filled)} more ${isJoin ? 'join' : 'roles fill'}.` }} />
          ) : null}

          <View style={[styles.money, { backgroundColor: c.sf }]}>
            <Icon name="lock" size={18} color={c.mu} />
            <Text style={{ color: c.mu, fontSize: 13.5, lineHeight: 19, flex: 1 }}>
              Nothing is taken until it happens. Money sits with a payment partner, never with Enough.
              {plan.pay.swap ? ' Cash or a swap is fine too.' : ''}
            </Text>
          </View>
          {!isJoin ? (
            <View style={[styles.money, { backgroundColor: c.sf, marginTop: 8 }]}>
              <Icon name="camera" size={18} color={c.mu} />
              <Text style={{ color: c.mu, fontSize: 13.5, lineHeight: 19, flex: 1 }}>Everyone shows ID before they join. Photos of what is inside at every handover.</Text>
            </View>
          ) : null}
        </View>
      </Animated.ScrollView>

      <View style={[styles.dock, { paddingBottom: insets.bottom + 14, backgroundColor: c.cv }]}>
        <LinearGradient colors={[alpha(c.cv, 0), c.cv]} style={styles.dockFade} pointerEvents="none" />
        {st.happening && mine ? (
          <Btn label="Open the crew room" onPress={room} />
        ) : mine ? (
          <Btn label={isJoin ? 'Share it with neighbours' : 'Open the crew room'} kind="dark" onPress={isJoin ? () => router.replace('/') : room} />
        ) : st.happening || !target ? (
          <Btn label="Back to plans" kind="ghost" onPress={() => router.replace('/')} />
        ) : (
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <View style={[styles.pay, { backgroundColor: c.sf, borderColor: c.ln }]}>
              <Text style={{ color: c.ink, fontSize: 16, fontWeight: '800' }}>{money(plan.pay.priceMinor)}</Text>
              {plan.pay.swap ? <Text style={{ color: c.mu, fontSize: 12 }}>or a swap</Text> : null}
            </View>
            <View style={{ flex: 1 }}>
              <Btn label={isJoin ? 'I’m in' : `Take the ${target} slot`} onPress={take} />
            </View>
          </View>
        )}
        {!mine && reason && reason.code !== 'OK' ? (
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
