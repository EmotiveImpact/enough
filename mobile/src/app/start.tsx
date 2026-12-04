import { useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, useHeaderSpace } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { RoleSeats } from '@/components/PlanCard';
import { B, Pic, Say, Tile, Tok } from '@/components/Sentence';
import { Btn, Card, Faces, Segs } from '@/components/ui';
import { fmtShortDate, money } from '@/lib/demo';
import { HAVES, type Have } from '@/lib/crews';
import type { Role } from '@/lib/match';
import { usePlan, useStore } from '@/lib/store';
import { useTheme } from '@/theme';

// The composer: one sentence whose first word picks the mode.
//   I want…    start (or join) a Join plan
//   I need…    start a Crew
//   I've got…  say what you have; a business opens a Join plan this way

type Verb = 'want' | 'need' | 'got';
const VERBS: Verb[] = ['want', 'need', 'got'];
const VERB_WORD: Record<Verb, string> = { want: 'I want', need: 'I need', got: 'I’ve got' };
const VERB_SUB: Record<Verb, string> = { want: 'Get enough people in', need: 'Build a crew', got: 'Offer what you have' };

const day = (d: number, h = 9) => new Date(Date.UTC(2026, 11, d, h)).toISOString();
const DAYS = [12, 13, 19, 20];

const WANT = [
  { label: 'a yoga class', photo: 'yoga2', title: 'Sunset yoga' },
  { label: 'a trim', photo: 'barber3', title: 'Sunday trims' },
  { label: 'a bread drop', photo: 'bread1', title: 'Friday bread drop' },
  { label: 'a bike check', photo: 'bike1', title: 'Bike repair morning' },
];
const NEED: { label: string; role: Role; icon: 'home' | 'truck' | 'wrench' }[] = [
  { label: 'some space', role: 'Holder', icon: 'home' },
  { label: 'a van', role: 'Mover', icon: 'truck' },
  { label: 'a fixer', role: 'Maker', icon: 'wrench' },
];
const FOR = ['40 boxes', 'a sofa', '12 bags'];
const EXTRAS: { label: string; role: Role }[] = [
  { label: 'a van', role: 'Mover' },
  { label: 'a backer', role: 'Backer' },
  { label: 'a fixer', role: 'Maker' },
];
const GOT: { label: string; have?: Have; business?: boolean; photo: string }[] = [
  { label: 'a garage', have: 'space', photo: 'c_garage2' },
  { label: 'a van', have: 'wheels', photo: 'c_van' },
  { label: 'free days', have: 'days', photo: 'c_vols' },
  { label: '8 chairs', business: true, photo: 'barber2' },
];
const WHEN_GOT = ['at weekends', 'in the evenings', 'most days'];
const PRICES = [500, 800, 1000, 1500, 1800];
const COUNTS = [8, 10, 12, 20];
const PAYS = [2000, 4000, 6000, -1]; // -1 = a swap

const next = <T,>(a: T[], i: number) => (i + 1) % a.length;

export default function Start() {
  const { c } = useTheme();
  const top = useHeaderSpace();
  const y = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  const store = useStore();
  const trims = usePlan('sunday-trims-brixton');
  const params = useLocalSearchParams<{ verb?: string }>();
  const [verb, setVerb] = useState<Verb>(VERBS.includes(params.verb as Verb) ? (params.verb as Verb) : 'want');
  const [w, setW] = useState(0);
  const [d, setD] = useState(2);
  const [p, setP] = useState(1);
  const [n, setN] = useState(1);
  const [need, setNeed] = useState(0);
  const [what, setWhat] = useState(0);
  const [from, setFrom] = useState(0);
  const [to, setTo] = useState(3);
  const [pay, setPay] = useState(2);
  const [extras, setExtras] = useState<Role[]>([]);
  const [g, setG] = useState(0);
  const [gw, setGw] = useState(0);

  const toDays = DAYS.filter((x) => x >= DAYS[from]);
  const toDay = toDays[Math.min(to, toDays.length - 1)];
  const got = GOT[g];
  const crewRoles: Role[] = [NEED[need].role, ...extras.filter((r) => r !== NEED[need].role)];

  const save = () => {
    if (verb === 'want') {
      const id = store.create({
        mode: 'join', title: WANT[w].title, span: { from: day(DAYS[d]), to: day(DAYS[d], 13) },
        priceMinor: PRICES[p], swap: false, count: COUNTS[n], roles: [], youJoin: true,
      });
      router.replace({ pathname: '/crew/[id]', params: { id } });
    } else if (verb === 'need') {
      const lbl = NEED[need].label;
      const id = store.create({
        mode: 'crew', title: `${lbl[0].toUpperCase()}${lbl.slice(1)} for ${FOR[what]}`, span: { from: day(DAYS[from]), to: day(toDay, 18) },
        priceMinor: PAYS[pay] < 0 ? 0 : PAYS[pay], swap: PAYS[pay] < 0, count: 0, roles: crewRoles, youJoin: false,
      });
      router.replace({ pathname: '/crew/[id]', params: { id } });
    } else if (got.business) {
      const id = store.create({
        mode: 'join', title: '8 chairs on Sunday', span: { from: day(13), to: day(13, 13) },
        priceMinor: PRICES[p], swap: false, count: 8, roles: [], youJoin: false,
      });
      router.replace({ pathname: '/crew/[id]', params: { id } });
    } else {
      if (got.have && !store.me.haves.includes(got.have)) store.setHaves([...store.me.haves, got.have]);
      router.replace('/got');
    }
  };

  const label =
    verb === 'want' ? 'Start this plan' : verb === 'need' ? 'Find my crew' : got.business ? 'Open it to neighbours' : 'Save what I’ve got';

  return (
    <View style={{ flex: 1, backgroundColor: c.cv }}>
      <Animated.ScrollView testID="start-scroll" onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 150 + insets.bottom }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {VERBS.map((v) => {
            const on = v === verb;
            return (
              <Pressable
                key={v}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => setVerb(v)}
                style={[styles.tab, { backgroundColor: on ? c.so : c.sf, borderColor: on ? c.ac : c.ln }]}
              >
                <Text style={{ color: on ? c.soi : c.ink, fontSize: 15, fontWeight: '800' }}>{VERB_WORD[v]}</Text>
                <Text style={{ color: on ? c.soi : c.mu, fontSize: 12, marginTop: 2 }}>{VERB_SUB[v]}</Text>
              </Pressable>
            );
          })}
        </View>
        <Say size={30} style={{ marginTop: 18 }}>
          <Pressable
            testID="verb-pill"
            accessibilityRole="button"
            accessibilityLabel={`${VERB_WORD[verb]}. Tap to switch`}
            onPress={() => setVerb(VERBS[next(VERBS, VERBS.indexOf(verb))])}
            style={[styles.pill, { backgroundColor: c.ac }]}
          >
            <Text style={{ color: '#fff', fontSize: 28, fontWeight: '700', letterSpacing: -0.8 }}>{VERB_WORD[verb]}</Text>
            <View style={{ transform: [{ rotate: '-90deg' }] }}>
              <Icon name="back" size={16} color="#fff" />
            </View>
          </Pressable>{' '}
          {verb === 'want' ? (
            <>
              <Pic k={WANT[w].photo} />
              <Tok onPress={() => setW(next(WANT, w))}>{WANT[w].label}</Tok> on <Tile icon="cal" />
              <Tok onPress={() => setD(next(DAYS, d))}>{fmtShortDate(day(DAYS[d]))}</Tok> for up to <Tile icon="gbp" />
              <Tok onPress={() => setP(next(PRICES, p))}>{money(PRICES[p])}</Tok> if <Tok onPress={() => setN(next(COUNTS, n))}>{String(COUNTS[n])}</Tok> join.
            </>
          ) : verb === 'need' ? (
            <>
              <Tile icon={NEED[need].icon} />
              <Tok onPress={() => setNeed(next(NEED, need))}>{NEED[need].label}</Tok> for <Tok onPress={() => setWhat(next(FOR, what))}>{FOR[what]}</Tok> from <Tile icon="cal" />
              <Tok onPress={() => setFrom(next(DAYS, from))}>{fmtShortDate(day(DAYS[from]))}</Tok> to <Tok onPress={() => setTo(next(toDays, Math.min(to, toDays.length - 1)))}>{fmtShortDate(day(toDay))}</Tok>, and I can pay <Tile icon={PAYS[pay] < 0 ? 'swap' : 'gbp'} />
              <Tok onPress={() => setPay(next(PAYS, pay))}>{PAYS[pay] < 0 ? 'a swap' : money(PAYS[pay])}</Tok>.
            </>
          ) : (
            <>
              <Pic k={got.photo} />
              <Tok onPress={() => setG(next(GOT, g))}>{got.label}</Tok>{' '}
              {got.business ? (
                <>
                  on <Tile icon="cal" />
                  <B>{fmtShortDate(day(13))}</B> at <Tile icon="gbp" />
                  <Tok onPress={() => setP(next(PRICES, p))}>{money(PRICES[p])}</Tok> each if <B>8</B> join.
                </>
              ) : (
                <>
                  free <Tok onPress={() => setGw(next(WHEN_GOT, gw))}>{WHEN_GOT[gw]}</Tok>.
                </>
              )}
            </>
          )}
        </Say>

        {verb === 'need' ? (
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 18 }}>
            {EXTRAS.filter((x) => x.role !== NEED[need].role).map((x) => {
              const on = extras.includes(x.role);
              return (
                <Pressable
                  key={x.role}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => setExtras(on ? extras.filter((r) => r !== x.role) : [...extras, x.role])}
                  style={[styles.extra, { borderColor: on ? c.ac : c.fa, backgroundColor: on ? c.so : 'transparent' }]}
                >
                  <Icon name={on ? 'check' : 'plus'} size={14} color={on ? c.aci : c.ink} />
                  <Text style={{ color: on ? c.soi : c.ink, fontSize: 14.5, fontWeight: '700' }}>{x.label}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {/* what this sentence makes: the same card shell, before it exists */}
        <Card style={{ marginTop: 22 }}>
          {verb === 'need' ? (
            <>
              <View style={styles.cardHead}>
                <Text style={{ color: c.ink, fontSize: 16, fontWeight: '800' }}>Your crew</Text>
                <Text style={{ color: c.mu, fontSize: 13 }}>
                  {crewRoles.length} slot{crewRoles.length === 1 ? '' : 's'} to fill
                </Text>
              </View>
              <View style={{ marginTop: 14 }}>
                <RoleSeats labels size={52} seats={[{ role: 'Connector', you: true }, ...crewRoles.map((role) => ({ role }))]} />
              </View>
              <Segs total={crewRoles.length + 1} on={1} />
              <Text style={{ color: c.mu, fontSize: 13.5, lineHeight: 19, marginTop: 12 }}>
                Goes to neighbours within a mile who have {crewRoles.map((r) => HAVES.find((h) => h.role === r)?.label.toLowerCase() ?? r).join(' or ')}.
              </Text>
            </>
          ) : verb === 'want' || got.business ? (
            <>
              <View style={styles.cardHead}>
                <Text style={{ color: c.ink, fontSize: 16, fontWeight: '800' }}>{verb === 'want' ? 'Your Join plan' : 'Your offer'}</Text>
                <Text style={{ color: c.mu, fontSize: 13 }}>
                  {verb === 'want' ? 1 : 0} of {verb === 'want' ? COUNTS[n] : 8} in
                </Text>
              </View>
              <View style={{ marginTop: 14 }}>
                <Faces ks={[]} you={verb === 'want'} more={undefined} />
              </View>
              <Segs total={verb === 'want' ? COUNTS[n] : 8} on={verb === 'want' ? 1 : 0} />
              <Text style={{ color: c.mu, fontSize: 13.5, lineHeight: 19, marginTop: 12 }}>
                {verb === 'want' ? 'It happens when enough neighbours join. Nothing is taken until then.' : 'Neighbours join at your price. You only open if all 8 chairs fill.'}
              </Text>
            </>
          ) : (
            <>
              <Text style={{ color: c.ink, fontSize: 16, fontWeight: '800' }}>You’d be a {HAVES.find((h) => h.key === got.have)?.role}</Text>
              <Text style={{ color: c.mu, fontSize: 13.5, lineHeight: 19, marginTop: 6 }}>We match you into crews near you that need one. You choose which to join.</Text>
            </>
          )}
        </Card>

        {verb === 'want' && w === 1 && trims ? (
          <Pressable onPress={() => router.replace({ pathname: '/plan/[slug]', params: { slug: 'sunday-trims-brixton' } })}>
            <Card style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.so }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.soi, fontSize: 15.5, fontWeight: '800' }}>
                  Kemi’s Barbers has {trims.saved.matched} of {trims.saved.minimum} already
                </Text>
                <Text style={{ color: c.soi, fontSize: 13.5, marginTop: 2 }}>Join that plan instead of starting a new one.</Text>
              </View>
              <Icon name="arrow" size={18} color={c.soi} />
            </Card>
          </Pressable>
        ) : null}

        <Text style={{ color: c.mu, fontSize: 13, marginTop: 14 }}>Tap the first word to switch. Tap any dotted word to change it.</Text>
        <View style={[styles.note, { backgroundColor: c.sf }]}>
          <Icon name="lock" size={17} color={c.mu} />
          <Text style={{ color: c.mu, fontSize: 13.5, lineHeight: 19, flex: 1 }}>Nothing is taken until it happens. Money sits with a payment partner, never with Enough.</Text>
        </View>
      </Animated.ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + 14, backgroundColor: c.cv }]}>
        <Btn label={label} onPress={save} />
      </View>
      <Header lead="back" back="Cancel" title="Start something" scrollY={y} />
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 44, paddingLeft: 12, paddingRight: 9, borderRadius: 13 },
  tab: { flex: 1, borderRadius: 18, borderWidth: 1.5, paddingHorizontal: 11, paddingVertical: 10 },
  extra: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1.5, borderStyle: 'dashed' },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  note: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', borderRadius: 18, padding: 14, marginTop: 16 },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12 },
});
