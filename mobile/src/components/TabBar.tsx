import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { faces, photos } from '@/assets';
import { B, Pic, Say, Tile } from '@/components/Sentence';
import { brand, useTheme } from '@/theme';
import { Icon, type IconName } from './Icon';

// The bottom bar (option C3): one floating pill with Home, Search, a black
// round "+", Crews and You (your photo). It shows on the four main screens
// only; deeper pages hide it. The tab you are on is dark with a filled icon.
// "+" opens the Start something sheet.

/** Space a main screen leaves at the bottom so nothing hides under the bar. */
export const TAB_SPACE = 120;

/** New messages, shown on the You photo and the Messages row. */
export const UNREAD = 3;

const TABS = [
  { key: 'home', path: '/', label: 'Home' },
  { key: 'search', path: '/search', label: 'Search' },
  { key: 'crews', path: '/crews', label: 'Crews' },
  { key: 'you', path: '/you', label: 'You' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

/** The tab icons, drawn here so each has a filled form. */
function TabIcon({ k, on, color, cut }: { k: Exclude<TabKey, 'you'>; on: boolean; color: string; cut: string }) {
  const p = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: on ? color : 'none' };
  return (
    <Svg width={25} height={25} viewBox="0 0 24 24">
      {k === 'home' && (
        <>
          <Path d="M3.5 10.4 12 3.6l8.5 6.8V19a1.6 1.6 0 0 1-1.6 1.6H5.1A1.6 1.6 0 0 1 3.5 19z" {...p} />
          <Path d="M9.6 16.2h4.8" {...p} stroke={on ? cut : color} fill="none" strokeWidth={2.4} />
        </>
      )}
      {k === 'search' && (
        // a filled lens reads as a blob, so active Search gets a bolder line instead
        <>
          <Circle cx={11} cy={11} r={6.6} {...p} fill="none" strokeWidth={on ? 2.8 : 2} />
          <Path d="m20.4 20.4-4.6-4.6" {...p} fill="none" strokeWidth={on ? 2.8 : 2} />
        </>
      )}
      {k === 'crews' && (
        <>
          <Circle cx={8.5} cy={8} r={3.6} {...p} />
          <Circle cx={16.6} cy={9.2} r={2.8} {...p} />
          <Path d="M2.6 19.6c0-3.3 2.6-5.6 5.9-5.6s5.9 2.3 5.9 5.6z" {...p} />
          <Path d="M15.4 19.6h6c0-2.8-2-4.8-4.8-4.8-.9 0-1.7.2-2.4.6" {...p} />
        </>
      )}
    </Svg>
  );
}

export function TabBar() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const [sheet, setSheet] = useState(false);
  const at = TABS.find((t) => t.path === path)?.key;
  if (!at) return null;

  const bar = c.dark ? 'rgba(34,36,44,0.92)' : 'rgba(255,255,255,0.92)';
  const cut = c.dark ? '#22242C' : '#FFFFFF';
  const on = c.dark ? '#F6F5F0' : '#15161C';
  const idle = c.dark ? '#9A9EAD' : '#8C8E9E';
  const go = (p: string) => {
    if (p !== path) router.replace(p as '/');
  };

  const tab = (t: (typeof TABS)[number]) => {
    const active = t.key === at;
    return (
      <Pressable
        key={t.key}
        testID={`tab-${t.key}`}
        accessibilityRole="tab"
        accessibilityLabel={t.key === 'you' ? `You, ${UNREAD} new messages` : t.label}
        accessibilityState={{ selected: active }}
        onPress={() => go(t.path)}
        style={({ pressed }) => [styles.cell, pressed && { opacity: 0.6 }]}
      >
        {t.key === 'you' ? (
          <View>
            <View style={[styles.meRing, { borderColor: active ? on : 'transparent' }]}>
              <Image source={faces.edem} style={styles.me} contentFit="cover" />
            </View>
            <View style={[styles.badge, { borderColor: cut }]}>
              <Text style={styles.badgeText}>{UNREAD}</Text>
            </View>
          </View>
        ) : (
          <TabIcon k={t.key} on={active} color={active ? on : idle} cut={cut} />
        )}
      </Pressable>
    );
  };

  return (
    <>
      <View
        style={[
          styles.bar,
          { bottom: insets.bottom ? insets.bottom - 6 : 14, backgroundColor: bar, borderColor: c.dark ? 'rgba(255,255,255,0.14)' : '#DDDCE2' },
          { backdropFilter: 'saturate(180%) blur(20px)' } as object,
        ]}
        accessibilityRole="tablist"
      >
        {tab(TABS[0])}
        {tab(TABS[1])}
        <View style={styles.cell}>
          <Pressable
            testID="tab-plus"
            accessibilityRole="button"
            accessibilityLabel="Start something"
            onPress={() => setSheet(true)}
            style={({ pressed }) => [styles.plus, { backgroundColor: c.dark ? '#F6F5F0' : '#15161C' }, pressed && { opacity: 0.8 }]}
          >
            <Icon name="plus" size={24} color={c.dark ? '#15161C' : '#FFFFFF'} />
          </Pressable>
        </View>
        {tab(TABS[2])}
        {tab(TABS[3])}
      </View>
      <StartSheet open={sheet} onClose={() => setSheet(false)} />
    </>
  );
}

const OPTIONS: { verb: string; word: string; mode: string; icon: IconName; photo: string; sub: string }[] = [
  { verb: 'want', word: 'I want…', mode: 'Join', icon: 'users', photo: 'yoga2', sub: 'Get enough people in' },
  { verb: 'need', word: 'I need…', mode: 'Crew', icon: 'swap', photo: 'c_load', sub: 'Build a crew, role by role' },
  { verb: 'got', word: 'I’ve got…', mode: 'Join or Crew', icon: 'home', photo: 'c_garage', sub: 'Get matched, or open slots' },
];

function StartSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const v = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(open);

  useEffect(() => {
    if (open) setShown(true);
    Animated.timing(v, { toValue: open ? 1 : 0, duration: open ? 320 : 220, useNativeDriver: true }).start(({ finished }) => {
      if (finished && !open) setShown(false);
    });
  }, [open, v]);

  if (!shown) return null;
  const pick = (verb: string) => {
    onClose();
    router.push({ pathname: '/start', params: { verb } });
  };

  return (
    // above the bar, which it covers while open
    <View style={[StyleSheet.absoluteFill, { zIndex: 40, elevation: 20 }]} pointerEvents="box-none">
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8,10,20,0.42)', opacity: v }]}>
        <Pressable testID="sheet-scrim" accessibilityLabel="Close" style={{ flex: 1 }} onPress={onClose} />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        style={[
          styles.sheet,
          { backgroundColor: c.sf, paddingBottom: insets.bottom + 18 },
          { transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [520, 0] }) }] },
        ]}
      >
        <View style={[styles.grab, { backgroundColor: c.ln }]} />
        <View style={styles.head}>
          <Text style={{ color: c.ink, fontSize: 24, fontWeight: '800', letterSpacing: -0.7 }}>Start something</Text>
          <Pressable testID="sheet-close" accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={styles.x}>
            <Icon name="close" size={22} color={c.mu} />
          </Pressable>
        </View>
        <Text style={{ color: c.mu, fontSize: 14.5, marginTop: 2, marginBottom: 6 }}>Say it as a sentence. The first word picks the mode.</Text>
        {OPTIONS.map((o) => (
          <Pressable
            key={o.verb}
            testID={`start-${o.verb}`}
            accessibilityRole="button"
            accessibilityLabel={`${o.word} ${o.sub}`}
            onPress={() => pick(o.verb)}
            style={({ pressed }) => [styles.opt, { backgroundColor: c.cv }, pressed && { opacity: 0.85 }]}
          >
            <Image source={photos[o.photo]} style={styles.ph} contentFit="cover" />
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <Text style={{ color: c.aci, fontSize: 19, fontWeight: '800', letterSpacing: -0.4 }}>{o.word}</Text>
                <View style={[styles.mode, { backgroundColor: c.so }]}>
                  <Icon name={o.icon} size={12} color={c.aci} />
                  <Text style={{ color: c.aci, fontSize: 11.5, fontWeight: '800' }}>{o.mode}</Text>
                </View>
              </View>
              <Say size={15.5} leading={1.5} style={{ marginTop: 3 }}>
                {o.verb === 'want' ? (
                  <>
                    <Pic k="yoga2" />
                    <B>sunset yoga,</B> if <B>12</B> join
                  </>
                ) : o.verb === 'need' ? (
                  <>
                    <Tile icon="home" />
                    <B>some space</B> and <Tile icon="truck" />
                    <B>a van</B>
                  </>
                ) : (
                  <>
                    <Pic k="c_garage" />
                    <B>a garage</B> and <B>free days</B>
                  </>
                )}
              </Say>
              <Text style={{ color: c.mu, fontSize: 12.5, marginTop: 2 }}>{o.sub}</Text>
            </View>
            <View style={{ transform: [{ rotate: '180deg' }] }}>
              <Icon name="back" size={16} color={c.fa} />
            </View>
          </Pressable>
        ))}
        <View style={styles.fine}>
          <Icon name="lock" size={14} color={c.mu} />
          <Text style={{ color: c.mu, fontSize: 13 }}>Nothing is taken until it happens.</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    zIndex: 30,
    left: 14,
    right: 14,
    height: 66,
    borderRadius: 33,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    shadowColor: '#141628',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  cell: { flex: 1, height: 58, alignItems: 'center', justifyContent: 'center' },
  plus: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 6 } },
  meRing: { width: 33, height: 33, borderRadius: 17, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  me: { width: 27, height: 27, borderRadius: 14 },
  badge: {
    position: 'absolute',
    top: -5,
    right: -9,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    backgroundColor: brand.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  sheet: { position: 'absolute', zIndex: 41, left: 0, right: 0, bottom: 0, borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingHorizontal: 18, paddingTop: 10 },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: 12 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  x: { width: 40, height: 40, marginRight: -10, alignItems: 'center', justifyContent: 'center' },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 12, marginTop: 8, borderRadius: 22 },
  ph: { width: 58, height: 58, borderRadius: 17 },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 22, paddingHorizontal: 8, borderRadius: 11 },
  fine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 14 },
});
