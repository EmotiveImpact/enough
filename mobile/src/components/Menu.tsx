import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, PanResponder, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { faces, photos } from '@/assets';
import { fmtShortDate, money } from '@/lib/demo';
import { HAVES, ROLE, VOUCH_TAGS, metaFor, person, spanWords } from '@/lib/crews';
import { YOU, planStatus } from '@/lib/match';
import { useStore } from '@/lib/store';
import { useTheme } from '@/theme';
import { Icon, type IconName } from './Icon';

// The left menu. Opens from your photo on Home, closes with a swipe left or a
// tap on the dimmed page. Rows go deeper: each pushes a page inside the menu,
// with "< Menu" (or the page before) to come back.

type Page =
  | { k: 'root' }
  | { k: 'profile' }
  | { k: 'plans' }
  | { k: 'crews' }
  | { k: 'crew'; id: string }
  | { k: 'role'; id: string; slot: string }
  | { k: 'got' }
  | { k: 'money' }
  | { k: 'payouts' }
  | { k: 'bank' }
  | { k: 'vouches' }
  | { k: 'messages' }
  | { k: 'settings' }
  | { k: 'appearance' }
  | { k: 'help' };

const Ctx = createContext<{ open: () => void; close: () => void }>({ open: () => {}, close: () => {} });
export const useMenu = () => useContext(Ctx);

export function MenuProvider({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const W = Math.round(width * 0.84);
  const x = useRef(new Animated.Value(0)).current; // 0 shut, 1 open
  const [shown, setShown] = useState(false);
  const [pages, setPages] = useState<Page[]>([{ k: 'root' }]);

  const open = useCallback(() => {
    setPages([{ k: 'root' }]);
    setShown(true);
    Animated.timing(x, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [x]);
  const close = useCallback(() => {
    Animated.timing(x, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => setShown(false));
  }, [x]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderMove: (_, g) => x.setValue(Math.max(0, Math.min(1, 1 + g.dx / W))),
        onPanResponderRelease: (_, g) => (g.dx < -W * 0.25 || g.vx < -0.5 ? close() : open()),
      }),
    [W, x, close, open],
  );

  const go = (p: Page) => setPages((s) => [...s, p]);
  const pop = () => setPages((s) => (s.length > 1 ? s.slice(0, -1) : s));
  const nav = (fn: () => void) => {
    close();
    fn();
  };

  const value = useMemo(() => ({ open, close }), [open, close]);
  return (
    <Ctx.Provider value={value}>
      {children}
      {shown ? (
        <View style={StyleSheet.absoluteFill} {...pan.panHandlers}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.dim, { opacity: x }]}>
            <Pressable testID="menu-dim" accessibilityLabel="Close menu" style={{ flex: 1 }} onPress={close} />
          </Animated.View>
          <Animated.View style={[styles.panel, { width: W, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-W, 0] }) }] }]}>
            <MenuPage page={pages[pages.length - 1]} prev={pages[pages.length - 2]} go={go} pop={pop} nav={nav} />
          </Animated.View>
        </View>
      ) : null}
    </Ctx.Provider>
  );
}

const TITLES: Record<Page['k'], string> = {
  root: 'Menu', profile: 'Profile', plans: 'Your plans', crews: 'Your crews', crew: 'Crew', role: 'Role', got: 'What I’ve got',
  money: 'Money', payouts: 'Payouts', bank: 'Bank account', vouches: 'Vouches', messages: 'Messages', settings: 'Settings',
  appearance: 'Appearance', help: 'Help and safety',
};

type PageProps = { page: Page; prev?: Page; go: (p: Page) => void; pop: () => void; nav: (fn: () => void) => void };

function MenuPage({ page, prev, go, pop, nav }: PageProps) {
  const { c, mode, setMode } = useTheme();
  const insets = useSafeAreaInsets();
  const store = useStore();
  const menu = useMenu();
  const { me, plans, order, now } = store;
  const all = order.map((id) => plans[id]).filter(Boolean);
  const myCrews = all.filter((p) => p.mode === 'crew' && (p.ownerId === YOU || p.slots.some((s) => s.filledBy.includes(YOU))));
  const crewList = myCrews.length ? myCrews : all.filter((p) => p.mode === 'crew');
  const title = page.k === 'crew' ? `${metaFor(plans[page.id]).short} crew` : page.k === 'role' ? `${plans[page.id]?.slots.find((s) => s.id === page.slot)?.role} role` : TITLES[page.k];
  const prevTitle = prev ? (prev.k === 'crew' ? `${metaFor(plans[prev.id]).short} crew` : TITLES[prev.k]) : '';

  const Row = ({ icon, label, sub, right, badge, onPress, testID }: { icon: IconName; label: string; sub?: string; right?: string; badge?: string; onPress?: () => void; testID?: string }) => (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, pressed && { backgroundColor: c.ch }]}>
      <View style={[styles.rowIc, { backgroundColor: c.cv }]}>
        <Icon name={icon} size={20} color={c.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.ink, fontSize: 16.5, fontWeight: '600' }}>{label}</Text>
        {sub ? <Text style={{ color: c.mu, fontSize: 13, marginTop: 1 }}>{sub}</Text> : null}
      </View>
      {right ? <Text style={{ color: c.mu, fontSize: 14, marginRight: 4 }}>{right}</Text> : null}
      {badge ? (
        <View style={styles.red}>
          <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{badge}</Text>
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

  let body: ReactNode;
  switch (page.k) {
    case 'root':
      body = (
        <>
          <Pressable testID="menu-profile" onPress={() => go({ k: 'profile' })} style={[styles.me, { backgroundColor: c.sf }]}>
            <Image source={faces.edem} style={styles.meFace} contentFit="cover" />
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.ink, fontSize: 21, fontWeight: '800', letterSpacing: -0.5 }}>{me.name}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <View style={[styles.badge, { backgroundColor: me.idChecked ? c.okb : c.wnb }]}>
                  <Icon name="shield" size={12} color={me.idChecked ? c.oki : c.wni} />
                  <Text style={{ color: me.idChecked ? c.oki : c.wni, fontSize: 12, fontWeight: '800' }}>{me.idChecked ? 'ID checked' : 'ID not checked'}</Text>
                </View>
                <Text style={{ color: c.mu, fontSize: 13 }}>{person(YOU).vouches} vouches</Text>
              </View>
            </View>
          </Pressable>
          <Group>
            <Row icon="users" label="View profile" sub="South London · since Oct" onPress={() => go({ k: 'profile' })} />
          </Group>
          <Group>
            <Row
              testID="menu-plans"
              icon="cal"
              label="Your plans"
              sub={`${all.filter((p) => p.mode === 'join').length + 2} open · Sunday trims`}
              right={String(all.filter((p) => p.mode === 'join').length + 2)}
              onPress={() => go({ k: 'plans' })}
            />
            <Row
              testID="menu-crews"
              icon="swap"
              label="Your crews"
              sub={crewList.map((p) => metaFor(p).short).join(' · ')}
              right={String(crewList.length)}
              onPress={() => go({ k: 'crews' })}
            />
            <Row testID="menu-got" icon="home" label="What I’ve got" sub={HAVES.filter((h) => me.haves.includes(h.key)).map((h) => h.label).join(', ') || 'Nothing yet'} onPress={() => go({ k: 'got' })} />
            <Row testID="menu-money" icon="gbp" label="Money" sub="£60 on its way" onPress={() => go({ k: 'money' })} />
            <Row icon="star" label="Vouches" sub={`${person(YOU).vouches} from neighbours`} onPress={() => go({ k: 'vouches' })} />
            <Row icon="chat" label="Messages" sub="Grace: Boxes are in the hall" badge="2" onPress={() => go({ k: 'messages' })} />
            <Row testID="menu-settings" icon="wrench" label="Settings" sub="Appearance, alerts, area" onPress={() => go({ k: 'settings' })} />
            <Row icon="shield" label="Help and safety" sub="House rules, report a problem" onPress={() => go({ k: 'help' })} />
          </Group>
        </>
      );
      break;
    case 'profile':
      body = (
        <>
          <View style={{ alignItems: 'center', marginTop: 8 }}>
            <Image source={faces.edem} style={{ width: 96, height: 96, borderRadius: 48 }} />
            <Text style={{ color: c.ink, fontSize: 24, fontWeight: '800', marginTop: 12 }}>{me.name}</Text>
            <Text style={{ color: c.mu, fontSize: 14, marginTop: 2 }}>Camberwell · South London</Text>
          </View>
          <Group>
            <Row icon="home" label="Has" sub={HAVES.filter((h) => me.haves.includes(h.key)).map((h) => h.label).join(', ') || 'Nothing yet'} />
            <Row icon="star" label={`${person(YOU).vouches} vouches`} sub="On time · Careful with stuff" />
          </Group>
          <Note>Neighbours see your first name, role and area. Never your ID or your address.</Note>
        </>
      );
      break;
    case 'plans':
      body = (
        <Group>
          <Row icon="users" label="Sunday trims" sub="Kemi’s Barbers · Sun 13 Dec" onPress={() => nav(() => router.push({ pathname: '/plan/[slug]', params: { slug: 'sunday-trims-brixton' } }))} />
          <Row icon="box" label="A veg box" sub="Loughborough Farm · Sat 12 Dec" onPress={() => nav(() => router.push({ pathname: '/plan/[slug]', params: { slug: 'veg-box-our-street' } }))} />
          {all
            .filter((p) => p.mode === 'join')
            .map((p) => (
              <Row key={p.id} icon="users" label={p.title} sub={spanWords(p)} onPress={() => nav(() => router.push({ pathname: '/crew/[id]', params: { id: p.id } }))} />
            ))}
        </Group>
      );
      break;
    case 'crews':
      body = (
        <Group>
          {crewList.map((p) => {
            const st = planStatus(p, now);
            return <Row key={p.id} testID={`menu-crew-${p.id}`} icon="swap" label={`${metaFor(p).short} crew`} sub={`${st.filled} of ${st.total} roles · ${spanWords(p)}`} onPress={() => go({ k: 'crew', id: p.id })} />;
          })}
        </Group>
      );
      break;
    case 'crew': {
      const p = plans[page.id];
      body = (
        <>
          <Image source={photos[metaFor(p).hero]} style={styles.hero} contentFit="cover" />
          <Text style={{ color: c.ink, fontSize: 18, fontWeight: '800', marginHorizontal: 6, marginTop: 12 }}>{p.title}</Text>
          <Text style={{ color: c.mu, fontSize: 13.5, marginHorizontal: 6, marginTop: 2 }}>{spanWords(p)} · {money(p.pay.priceMinor)}{p.pay.swap ? ' or a swap' : ''}</Text>
          <Group>
            {p.slots.map((s) => {
              const who = s.filledBy[0];
              return (
                <Row
                  key={s.id}
                  testID={`menu-role-${s.role}`}
                  icon={ROLE[s.role].icon}
                  label={s.role}
                  sub={who ? (who === YOU ? 'You' : person(who).full) : 'Open'}
                  onPress={() => go({ k: 'role', id: p.id, slot: s.id })}
                />
              );
            })}
          </Group>
          <Group>
            <Row icon="chat" label="Crew room" sub="2 new messages" onPress={() => nav(() => router.push({ pathname: '/room/[id]', params: { id: p.id } }))} />
            <Row icon="clock" label="Handover" sub={`${fmtShortDate(p.span.from)} · drop-off`} onPress={() => nav(() => router.push({ pathname: '/handover/[id]', params: { id: p.id } }))} />
            <Row icon="lock" label="Money" sub={`${money(p.pay.priceMinor)} held by our payment partner`} onPress={() => go({ k: 'money' })} />
            <Row icon="arrow" label="See the plan" onPress={() => nav(() => router.push({ pathname: '/crew/[id]', params: { id: p.id } }))} />
          </Group>
        </>
      );
      break;
    }
    case 'role': {
      const p = plans[page.id];
      const s = p.slots.find((x) => x.id === page.slot)!;
      const who = s.filledBy[0];
      const meta = metaFor(p);
      body = (
        <>
          <View style={[styles.roleHead, { backgroundColor: c.sf }]}>
            <View style={[styles.roleIc, { backgroundColor: c.so }]}>
              <Icon name={ROLE[s.role].icon} size={28} color={c.aci} />
            </View>
            <Text style={{ color: c.ink, fontSize: 22, fontWeight: '800', marginTop: 10 }}>{s.role}</Text>
            <Text style={{ color: c.mu, fontSize: 14, marginTop: 2, textAlign: 'center' }}>{meta.roleNote[s.role] ?? ROLE[s.role].does}</Text>
          </View>
          <Group>
            <Row icon="users" label={who ? (who === YOU ? 'You' : person(who).full) : 'Nobody yet'} sub={who ? 'In this role' : 'Open'} />
            <Row icon="cal" label={spanWords(p)} sub={`Closes ${fmtShortDate(p.deadline)}`} />
            <Row icon="gbp" label={money(p.pay.priceMinor)} sub={p.pay.swap ? 'Or a swap' : 'Cash'} />
          </Group>
          <Note>One person per slot. Money is held by our payment partner and only moves at the handover.</Note>
        </>
      );
      break;
    }
    case 'got':
      body = (
        <>
          <Group>
            {HAVES.filter((h) => me.haves.includes(h.key)).map((h) => (
              <Row key={h.key} icon={h.icon} label={h.label} sub={`${h.sub} · makes you a ${h.role}`} />
            ))}
          </Group>
          <Group>
            <Row icon="plus" label="Change what I’ve got" onPress={() => nav(() => router.push('/got'))} />
          </Group>
        </>
      );
      break;
    case 'money':
      body = (
        <>
          <View style={[styles.roleHead, { backgroundColor: c.sf }]}>
            <Text style={{ color: c.mu, fontSize: 13.5 }}>On its way</Text>
            <Text style={{ color: c.ink, fontSize: 40, fontWeight: '800', letterSpacing: -1.5 }}>£60</Text>
            <Text style={{ color: c.mu, fontSize: 13.5 }}>From the toy drive · when the boxes leave</Text>
          </View>
          <Group>
            <Row testID="menu-payouts" icon="arrow" label="Payouts" sub="Where your money goes" onPress={() => go({ k: 'payouts' })} />
            <Row icon="lock" label="Held for your plans" sub="Sunday trims · £18" right="£18" />
            <Row icon="swap" label="Swaps" sub="Nothing open" />
          </Group>
          <Note>Nothing is taken until a plan happens. Money is held by our payment partner, never by Enough.</Note>
        </>
      );
      break;
    case 'payouts':
      body = (
        <>
          <Group>
            <Row testID="menu-bank" icon="lock" label="Bank account" sub="Monzo ••41" onPress={() => go({ k: 'bank' })} />
          </Group>
          <Group>
            <Row icon="check" label="Bike repair crew" sub="Paid · Sat 28 Nov" right="£15" />
            <Row icon="check" label="Sofa move" sub="Paid · Sun 15 Nov" right="£20" />
          </Group>
        </>
      );
      break;
    case 'bank':
      body = (
        <>
          <Group>
            <Row icon="lock" label="Monzo" sub="Sort code ••-••-12 · account ••41" />
            <Row icon="check" label="Checked" sub="Name matches your ID" />
          </Group>
          <Note>Your bank details are held by our payment partner. Enough never sees or stores them.</Note>
        </>
      );
      break;
    case 'vouches':
      body = (
        <Group>
          {VOUCH_TAGS.slice(0, 3).map((t, i) => (
            <Row key={t} icon="star" label={t} right={String(3 - i)} />
          ))}
        </Group>
      );
      break;
    case 'messages':
      body = (
        <Group>
          {crewList.map((p) => (
            <Row key={p.id} icon="chat" label={`${metaFor(p).short} crew`} sub={metaFor(p).note.text} onPress={() => nav(() => router.push({ pathname: '/room/[id]', params: { id: p.id } }))} />
          ))}
        </Group>
      );
      break;
    case 'settings':
      body = (
        <Group>
          <Row testID="menu-appearance" icon={c.dark ? 'moon' : 'sun'} label="Appearance" right={mode === 'system' ? 'System' : mode === 'dark' ? 'Dark' : 'Light'} onPress={() => go({ k: 'appearance' })} />
          <Row icon="bell" label="Notifications" right="On" />
          <Row icon="pin" label="Area" right="South London" />
        </Group>
      );
      break;
    case 'appearance':
      body = (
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
      break;
    case 'help':
      body = (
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
      break;
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.cv, paddingTop: insets.top }}>
      <View style={styles.top}>
        {page.k === 'root' ? (
          <Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>Menu</Text>
        ) : (
          <Pressable testID="menu-back" accessibilityRole="button" accessibilityLabel={`Back to ${prevTitle}`} onPress={pop} style={styles.back}>
            <View style={{ marginLeft: -6 }}>
              <Icon name="back" size={26} color={c.aci} />
            </View>
            <Text style={{ color: c.aci, fontSize: 17 }}>{prevTitle}</Text>
          </Pressable>
        )}
        <Pressable testID="menu-close" accessibilityRole="button" accessibilityLabel="Close menu" onPress={menu.close} style={styles.close}>
          <Icon name="close" size={22} color={c.mu} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: insets.bottom + 100 }}>
        {page.k !== 'root' ? <Text style={[styles.h1, { color: c.ink }]}>{title}</Text> : null}
        {body}
      </ScrollView>
      {page.k === 'root' ? (
        <View style={[styles.dock, { paddingBottom: insets.bottom + 14, backgroundColor: c.cv }]}>
          <Pressable accessibilityRole="button" onPress={() => nav(() => router.push('/start'))} style={({ pressed }) => [styles.start, { backgroundColor: c.ac }, pressed && { opacity: 0.85 }]}>
            <Icon name="plus" size={20} color="#fff" />
            <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700' }}>Start something</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { backgroundColor: 'rgba(10,12,20,0.45)' },
  red: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: '#E5484D', alignItems: 'center', justifyContent: 'center', marginRight: 4 },
  close: { position: 'absolute', right: 6, top: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  panel: { position: 'absolute', left: 0, top: 0, bottom: 0, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 20, shadowOffset: { width: 6, height: 0 }, elevation: 16 },
  top: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  back: { height: 44, flexDirection: 'row', alignItems: 'center' },
  h1: { fontSize: 30, fontWeight: '800', letterSpacing: -0.9, marginHorizontal: 6, marginTop: 4, marginBottom: 4 },
  me: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 22, padding: 14, marginTop: 8 },
  meFace: { width: 60, height: 60, borderRadius: 30 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 22, paddingHorizontal: 7, borderRadius: 7 },
  group: { borderRadius: 20, marginTop: 14, overflow: 'hidden', paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 12, paddingVertical: 6 },
  rowIc: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  hero: { height: 150, borderRadius: 20, marginTop: 10 },
  roleHead: { alignItems: 'center', borderRadius: 22, padding: 20, marginTop: 10 },
  roleIc: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 14, paddingTop: 10 },
  start: { height: 54, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
