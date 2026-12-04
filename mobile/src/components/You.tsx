import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { faces, photos } from '@/assets';
import { Header, useHeaderSpace } from '@/components/Header';
import { TAB_SPACE, UNREAD } from '@/components/TabBar';
import { fmtShortDate, money } from '@/lib/demo';
import { HAVES, ROLE, VOUCH_TAGS, metaFor, person, spanWords } from '@/lib/crews';
import { YOU, planStatus } from '@/lib/match';
import { useStore } from '@/lib/store';
import { useTheme } from '@/theme';
import { Icon, type IconName } from './Icon';

// The You tab. Full screen, with the bottom bar. Each row pushes a page in
// from the right (route /you/[k]) with "< You" to come back; deeper pages
// hide the bottom bar.

export type Page =
  | { k: 'root' }
  | { k: 'profile' }
  | { k: 'messages' }
  | { k: 'plans' }
  | { k: 'crews' }
  | { k: 'crew'; id: string }
  | { k: 'role'; id: string; slot: string }
  | { k: 'money' }
  | { k: 'payouts' }
  | { k: 'bank' }
  | { k: 'vouches' }
  | { k: 'settings' }
  | { k: 'appearance' }
  | { k: 'help' };

export const PAGE_KEYS: Page['k'][] = ['profile', 'messages', 'plans', 'crews', 'crew', 'role', 'money', 'payouts', 'bank', 'vouches', 'settings', 'appearance', 'help'];

const TITLES: Record<Page['k'], string> = {
  root: 'You', profile: 'Profile', messages: 'Messages', plans: 'Your plans', crews: 'Your crews', crew: 'Crew', role: 'Role',
  money: 'Money', payouts: 'Payouts', bank: 'Bank account', vouches: 'Vouches', settings: 'Settings',
  appearance: 'Appearance', help: 'Help and safety',
};

type Thread = { name: string; last: string; when: string; unread?: number; faces?: string[]; photo?: string; go?: () => void };
const THREADS: Thread[] = [
  { name: 'Toy drive crew', last: 'Tunde: On my way with the boxes', when: '16:41', unread: 2, faces: ['grace', 'tunde'], go: () => router.push({ pathname: '/room/[id]', params: { id: 'toy-drive' } }) },
  { name: 'Kemi’s Barbers', last: 'See you Sunday at 12.30 pm', when: '14:02', unread: 1, faces: ['kemi'], go: () => router.push({ pathname: '/plan/[slug]', params: { slug: 'sunday-trims-brixton' } }) },
  { name: 'Van run crew', last: 'Kofi: Who can lift on Saturday?', when: 'Tue', photo: 'c_van', go: () => router.push({ pathname: '/crew/[id]', params: { id: 'van-run-croydon' } }) },
  { name: 'Lola', last: 'Could you hold the stall kit on Friday?', when: 'Mon', faces: ['lola'] },
  { name: 'Veg box · Herne Hill', last: 'Farm: One more and we deliver', when: 'Mon', photo: 'veg3', go: () => router.push({ pathname: '/plan/[slug]', params: { slug: 'veg-box-our-street' } }) },
  { name: 'Priya', last: 'Thanks for the vouch!', when: 'Sun', faces: ['priya'] },
];

function titleOf(page: Page, plans: ReturnType<typeof useStore>['plans']) {
  if (page.k === 'crew') return `${metaFor(plans[page.id]).short} crew`;
  if (page.k === 'role') return `${plans[page.id]?.slots.find((s) => s.id === page.slot)?.role ?? 'Role'} role`;
  return TITLES[page.k];
}

/** Push a deeper page; its back button names the page you are on. */
function goFrom(from: string) {
  return (p: Page) => {
    const params: Record<string, string> = { k: p.k, back: from };
    if ('id' in p) params.id = p.id;
    if ('slot' in p) params.slot = p.slot;
    router.push({ pathname: '/you/[k]', params });
  };
}

export function YouScreen({ page, back }: { page: Page; back?: string }) {
  const { c } = useTheme();
  const { plans } = useStore();
  const top = useHeaderSpace();
  const y = useRef(new Animated.Value(0)).current;
  const { width } = useWindowDimensions();
  const root = page.k === 'root';
  const title = titleOf(page, plans);

  // Native stacks slide pages in by themselves; on the web, do it here.
  const slide = useRef(new Animated.Value(root || Platform.OS !== 'web' ? 0 : 1)).current;
  useEffect(() => {
    Animated.timing(slide, { toValue: 0, duration: 300, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [slide]);

  return (
    <View style={{ flex: 1, backgroundColor: c.cv, overflow: 'hidden' }}>
      <Animated.View style={{ flex: 1, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, width] }) }] }}>
        <Animated.ScrollView
          testID={root ? 'you-scroll' : `you-${page.k}-scroll`}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })}
          scrollEventThrottle={16}
          contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: root ? TAB_SPACE + 20 : 60 }}
        >
          <Text style={[styles.h1, { color: c.ink }]}>{title}</Text>
          <Body page={page} go={goFrom(title)} />
        </Animated.ScrollView>
        <Header scrollY={y} lead={root ? 'home' : 'back'} back={back ?? 'You'} title={root ? undefined : title} titleAt={root ? 0 : 44} />
      </Animated.View>
    </View>
  );
}

function Body({ page, go }: { page: Page; go: (p: Page) => void }) {
  const { c, mode, setMode } = useTheme();
  const { me, plans, order, now } = useStore();
  const all = order.map((id) => plans[id]).filter(Boolean);
  const myCrews = all.filter((p) => p.mode === 'crew' && (p.ownerId === YOU || p.slots.some((s) => s.filledBy.includes(YOU))));
  const crewList = myCrews.length ? myCrews : all.filter((p) => p.mode === 'crew');

  const Row = ({ icon, label, sub, right, badge, onPress, testID }: { icon: IconName; label: string; sub?: string; right?: string; badge?: string; onPress?: () => void; testID?: string }) => (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, pressed && { backgroundColor: c.ch }]}>
      <View style={[styles.rowIc, { backgroundColor: c.cv }]}>
        <Icon name={icon} size={20} color={c.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.ink, fontSize: 16.5, fontWeight: '600' }}>{label}</Text>
        {sub ? <Text numberOfLines={1} style={{ color: c.mu, fontSize: 13, marginTop: 1 }}>{sub}</Text> : null}
      </View>
      {right ? <Text style={{ color: c.mu, fontSize: 14, marginRight: 4 }}>{right}</Text> : null}
      {badge ? (
        <View style={styles.red}>
          <Text style={styles.redText}>{badge}</Text>
        </View>
      ) : null}
      {onPress ? (
        <View style={{ transform: [{ rotate: '180deg' }] }}>
          <Icon name="back" size={16} color={c.fa} />
        </View>
      ) : null}
    </Pressable>
  );
  const Group = ({ children }: { children: ReactNode }) => <View style={[styles.group, { backgroundColor: c.sf }]}>{children}</View>;
  const Note = ({ children }: { children: ReactNode }) => <Text style={{ color: c.mu, fontSize: 13.5, lineHeight: 19, marginHorizontal: 6, marginTop: 10 }}>{children}</Text>;

  switch (page.k) {
    case 'root':
      return (
        <>
          <Pressable testID="you-profile" accessibilityRole="button" onPress={() => go({ k: 'profile' })} style={[styles.me, { backgroundColor: c.sf }]}>
            <Image source={faces.edem} style={styles.meFace} contentFit="cover" />
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.ink, fontSize: 21, fontWeight: '800', letterSpacing: -0.5 }}>{me.name}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <View style={[styles.badge, { backgroundColor: me.idChecked ? c.okb : c.wnb }]}>
                  <Icon name="shield" size={12} color={me.idChecked ? c.oki : c.wni} />
                  <Text style={{ color: me.idChecked ? c.oki : c.wni, fontSize: 12, fontWeight: '800' }}>{me.idChecked ? 'ID checked' : 'ID not checked'}</Text>
                </View>
                <View style={[styles.badge, { backgroundColor: c.ch }]}>
                  <Icon name="star" size={12} color={c.ink} />
                  <Text style={{ color: c.ink, fontSize: 12, fontWeight: '700' }}>{person(YOU).vouches} vouches</Text>
                </View>
              </View>
            </View>
          </Pressable>
          <Group>
            <Row testID="you-messages" icon="chat" label="Messages" sub="Tunde: On my way with the boxes" badge={String(UNREAD)} onPress={() => go({ k: 'messages' })} />
          </Group>
          <Group>
            <Row
              testID="you-plans"
              icon="cal"
              label="Your plans"
              sub={`${all.filter((p) => p.mode === 'join').length + 2} open · Sunday trims`}
              right={String(all.filter((p) => p.mode === 'join').length + 2)}
              onPress={() => go({ k: 'plans' })}
            />
            <Row testID="you-crews" icon="swap" label="Your crews" sub={crewList.map((p) => metaFor(p).short).join(' · ')} right={String(crewList.length)} onPress={() => go({ k: 'crews' })} />
            <Row testID="you-money" icon="gbp" label="Money" sub="£60 on its way" onPress={() => go({ k: 'money' })} />
            <Row icon="star" label="Vouches" sub={`${person(YOU).vouches} from neighbours`} onPress={() => go({ k: 'vouches' })} />
            <Row testID="you-settings" icon="wrench" label="Settings" sub="Appearance, alerts, area" onPress={() => go({ k: 'settings' })} />
            <Row icon="shield" label="Help and safety" sub="House rules, report a problem" onPress={() => go({ k: 'help' })} />
          </Group>
        </>
      );
    case 'messages':
      return (
        <View style={[styles.group, { backgroundColor: c.sf, paddingHorizontal: 14 }]}>
          {THREADS.map((t, i) => (
            <Pressable
              key={t.name}
              testID={`thread-${i}`}
              accessibilityRole="button"
              onPress={t.go}
              style={({ pressed }) => [styles.thread, i > 0 && { borderTopWidth: 1, borderTopColor: c.ln }, pressed && t.go && { opacity: 0.6 }]}
            >
              {t.photo ? (
                <Image source={photos[t.photo]} style={[styles.av, { borderRadius: 15 }]} contentFit="cover" />
              ) : t.faces && t.faces.length > 1 ? (
                <View style={styles.av}>
                  <Image source={faces[t.faces[0]]} style={[styles.two, { left: 0, top: 0, borderColor: c.sf }]} contentFit="cover" />
                  <Image source={faces[t.faces[1]]} style={[styles.two, { right: 0, bottom: 0, borderColor: c.sf }]} contentFit="cover" />
                </View>
              ) : (
                <Image source={faces[t.faces?.[0] ?? 'ada']} style={styles.av} contentFit="cover" />
              )}
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <Text numberOfLines={1} style={{ flex: 1, color: c.ink, fontSize: 16, fontWeight: '700' }}>{t.name}</Text>
                  <Text style={{ color: c.mu, fontSize: 12.5 }}>{t.when}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
                  <Text numberOfLines={1} style={{ flex: 1, color: t.unread ? c.ink : c.mu, fontSize: 14, fontWeight: t.unread ? '600' : '400' }}>{t.last}</Text>
                  {t.unread ? (
                    <View style={styles.red}>
                      <Text style={styles.redText}>{t.unread}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </Pressable>
          ))}
        </View>
      );
    case 'profile':
      return (
        <>
          <View style={{ alignItems: 'center', marginTop: 8 }}>
            <Image source={faces.edem} style={{ width: 96, height: 96, borderRadius: 48 }} />
            <Text style={{ color: c.ink, fontSize: 24, fontWeight: '800', marginTop: 12 }}>{me.name}</Text>
            <Text style={{ color: c.mu, fontSize: 14, marginTop: 2 }}>Camberwell · South London</Text>
          </View>
          <Group>
            <Row icon="home" label="Has" sub={HAVES.filter((h) => me.haves.includes(h.key)).map((h) => h.label).join(', ') || 'Nothing yet'} onPress={() => router.push('/got')} />
            <Row icon="star" label={`${person(YOU).vouches} vouches`} sub="On time · Careful with stuff" />
          </Group>
          <Note>Neighbours see your first name, role and area. Never your ID or your address.</Note>
        </>
      );
    case 'plans':
      return (
        <Group>
          <Row icon="users" label="Sunday trims" sub="Kemi’s Barbers · Sun 13 Dec" onPress={() => router.push({ pathname: '/plan/[slug]', params: { slug: 'sunday-trims-brixton' } })} />
          <Row icon="box" label="A veg box" sub="Loughborough Farm · Sat 12 Dec" onPress={() => router.push({ pathname: '/plan/[slug]', params: { slug: 'veg-box-our-street' } })} />
          {all
            .filter((p) => p.mode === 'join')
            .map((p) => (
              <Row key={p.id} icon="users" label={p.title} sub={spanWords(p)} onPress={() => router.push({ pathname: '/crew/[id]', params: { id: p.id } })} />
            ))}
        </Group>
      );
    case 'crews':
      return (
        <Group>
          {crewList.map((p) => {
            const st = planStatus(p, now);
            return <Row key={p.id} testID={`you-crew-${p.id}`} icon="swap" label={`${metaFor(p).short} crew`} sub={`${st.filled} of ${st.total} roles · ${spanWords(p)}`} onPress={() => go({ k: 'crew', id: p.id })} />;
          })}
        </Group>
      );
    case 'crew': {
      const p = plans[page.id];
      if (!p) return null;
      return (
        <>
          <Image source={photos[metaFor(p).hero]} style={styles.hero} contentFit="cover" />
          <Text style={{ color: c.ink, fontSize: 18, fontWeight: '800', marginHorizontal: 6, marginTop: 12 }}>{p.title}</Text>
          <Text style={{ color: c.mu, fontSize: 13.5, marginHorizontal: 6, marginTop: 2 }}>
            {spanWords(p)} · {money(p.pay.priceMinor)}
            {p.pay.swap ? ' or a swap' : ''}
          </Text>
          <Group>
            {p.slots.map((s) => {
              const who = s.filledBy[0];
              return (
                <Row
                  key={s.id}
                  testID={`you-role-${s.role}`}
                  icon={ROLE[s.role].icon}
                  label={s.role}
                  sub={who ? (who === YOU ? 'You' : person(who).full) : 'Open'}
                  onPress={() => go({ k: 'role', id: p.id, slot: s.id })}
                />
              );
            })}
          </Group>
          <Group>
            <Row icon="chat" label="Crew room" sub="2 new messages" onPress={() => router.push({ pathname: '/room/[id]', params: { id: p.id } })} />
            <Row icon="clock" label="Handover" sub={`${fmtShortDate(p.span.from)} · drop-off`} onPress={() => router.push({ pathname: '/handover/[id]', params: { id: p.id } })} />
            <Row icon="lock" label="Money" sub={`${money(p.pay.priceMinor)} held by our payment partner`} onPress={() => go({ k: 'money' })} />
            <Row icon="arrow" label="See the plan" onPress={() => router.push({ pathname: '/crew/[id]', params: { id: p.id } })} />
          </Group>
        </>
      );
    }
    case 'role': {
      const p = plans[page.id];
      const s = p?.slots.find((x) => x.id === page.slot);
      if (!p || !s) return null;
      const who = s.filledBy[0];
      return (
        <>
          <View style={[styles.roleHead, { backgroundColor: c.sf }]}>
            <View style={[styles.roleIc, { backgroundColor: c.so }]}>
              <Icon name={ROLE[s.role].icon} size={28} color={c.aci} />
            </View>
            <Text style={{ color: c.ink, fontSize: 22, fontWeight: '800', marginTop: 10 }}>{s.role}</Text>
            <Text style={{ color: c.mu, fontSize: 14, marginTop: 2, textAlign: 'center' }}>{metaFor(p).roleNote[s.role] ?? ROLE[s.role].does}</Text>
          </View>
          <Group>
            <Row icon="users" label={who ? (who === YOU ? 'You' : person(who).full) : 'Nobody yet'} sub={who ? 'In this role' : 'Open'} />
            <Row icon="cal" label={spanWords(p)} sub={`Closes ${fmtShortDate(p.deadline)}`} />
            <Row icon="gbp" label={money(p.pay.priceMinor)} sub={p.pay.swap ? 'Or a swap' : 'Cash'} />
          </Group>
          <Note>One person per slot. Money is held by our payment partner and only moves at the handover.</Note>
        </>
      );
    }
    case 'money':
      return (
        <>
          <View style={[styles.roleHead, { backgroundColor: c.sf }]}>
            <Text style={{ color: c.mu, fontSize: 13.5 }}>On its way</Text>
            <Text style={{ color: c.ink, fontSize: 40, fontWeight: '800', letterSpacing: -1.5 }}>£60</Text>
            <Text style={{ color: c.mu, fontSize: 13.5 }}>From the toy drive · when the boxes leave</Text>
          </View>
          <Group>
            <Row testID="you-payouts" icon="arrow" label="Payouts" sub="Where your money goes" onPress={() => go({ k: 'payouts' })} />
            <Row icon="lock" label="Held for your plans" sub="Sunday trims · £18" right="£18" />
            <Row icon="swap" label="Swaps" sub="Nothing open" />
          </Group>
          <Note>Nothing is taken until a plan happens. Money is held by our payment partner, never by Enough.</Note>
        </>
      );
    case 'payouts':
      return (
        <>
          <Group>
            <Row testID="you-bank" icon="lock" label="Bank account" sub="Monzo ••41" onPress={() => go({ k: 'bank' })} />
          </Group>
          <Group>
            <Row icon="check" label="Bike repair crew" sub="Paid · Sat 28 Nov" right="£15" />
            <Row icon="check" label="Sofa move" sub="Paid · Sun 15 Nov" right="£20" />
          </Group>
        </>
      );
    case 'bank':
      return (
        <>
          <Group>
            <Row icon="lock" label="Monzo" sub="Sort code ••-••-12 · account ••41" />
            <Row icon="check" label="Checked" sub="Name matches your ID" />
          </Group>
          <Note>Your bank details are held by our payment partner. Enough never sees or stores them.</Note>
        </>
      );
    case 'vouches':
      return (
        <Group>
          {VOUCH_TAGS.slice(0, 3).map((t, i) => (
            <Row key={t} icon="star" label={t} right={String(3 - i)} />
          ))}
        </Group>
      );
    case 'settings':
      return (
        <Group>
          <Row testID="you-appearance" icon={c.dark ? 'moon' : 'sun'} label="Appearance" right={mode === 'system' ? 'System' : mode === 'dark' ? 'Dark' : 'Light'} onPress={() => go({ k: 'appearance' })} />
          <Row icon="bell" label="Notifications" right="On" />
          <Row icon="pin" label="Area" right="South London" />
        </Group>
      );
    case 'appearance':
      return (
        <Group>
          {(['light', 'dark', 'system'] as const).map((m) => (
            <Pressable key={m} testID={`appearance-${m}`} accessibilityRole="radio" accessibilityState={{ checked: mode === m }} onPress={() => setMode(m)} style={styles.row}>
              <View style={[styles.rowIc, { backgroundColor: c.cv }]}>
                <Icon name={m === 'light' ? 'sun' : m === 'dark' ? 'moon' : 'wrench'} size={20} color={c.ink} />
              </View>
              <Text style={{ flex: 1, color: c.ink, fontSize: 16.5, fontWeight: '600' }}>{m === 'light' ? 'Light' : m === 'dark' ? 'Dark' : 'System'}</Text>
              {mode === m ? <Icon name="check" size={18} color={c.aci} /> : null}
            </Pressable>
          ))}
        </Group>
      );
    case 'help':
      return (
        <>
          <Group>
            <Row icon="shield" label="Everyone shows ID" sub="Before they join a crew" />
            <Row icon="camera" label="Photos at handover" sub="Of what is inside every box" />
            <Row icon="lock" label="Money is held safely" sub="By our payment partner, never by Enough" />
          </Group>
          <Group>
            <Row icon="alert" label="Report a problem" sub="We reply within the hour" />
          </Group>
        </>
      );
  }
}

const styles = StyleSheet.create({
  h1: { fontSize: 32, fontWeight: '800', letterSpacing: -1, marginHorizontal: 4, marginBottom: 4 },
  red: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: '#E5484D', alignItems: 'center', justifyContent: 'center', marginRight: 4 },
  redText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  me: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 24, padding: 14, marginTop: 10 },
  meFace: { width: 60, height: 60, borderRadius: 30 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 22, paddingHorizontal: 7, borderRadius: 7 },
  group: { borderRadius: 22, marginTop: 14, overflow: 'hidden', paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingHorizontal: 12, paddingVertical: 6 },
  rowIc: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  thread: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  av: { width: 50, height: 50, borderRadius: 25 },
  two: { position: 'absolute', width: 36, height: 36, borderRadius: 18, borderWidth: 2.5 },
  hero: { height: 150, borderRadius: 20, marginTop: 10 },
  roleHead: { alignItems: 'center', borderRadius: 22, padding: 20, marginTop: 10 },
  roleIc: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
