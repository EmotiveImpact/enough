import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { faces } from '@/assets';
import { brand, useTheme } from '@/theme';
import { Icon } from './Icon';

// One floating capsule: logo, back, bell. It stays put. As the page moves up
// it turns dark, and on plan pages a small count drops into it.

const CAP = 58;

export function alpha(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

type Props = {
  scrollY?: Animated.Value;
  lead: 'mark' | 'back';
  /** Page starts with a full-bleed photo under the header. */
  photo?: boolean;
  /** Always-dark page (no scroll change). */
  still?: boolean;
  /** Scroll range over which the capsule turns dark. */
  darkAt?: [number, number];
  loc?: string;
  count?: { ks: string[]; label: string; at: [number, number] };
};

export function Header({ scrollY, lead, photo, still, darkAt = [10, 90], loc, count }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const y = scrollY ?? new Animated.Value(0);
  const fade = (a: number, b: number) => y.interpolate({ inputRange: [a, b], outputRange: [0, 1], extrapolate: 'clamp' });

  // The clock sits on the photo (white) until the photo has scrolled away.
  const photoGoneAt = 180;
  const [pastPhoto, setPastPhoto] = useState(false);
  useEffect(() => {
    if (!photo || !scrollY) return;
    const id = scrollY.addListener(({ value }) => setPastPhoto(value > photoGoneAt));
    return () => scrollY.removeListener(id);
  }, [photo, scrollY]);
  const statusStyle = still ? 'light' : photo && !pastPhoto ? 'light' : c.dark ? 'light' : 'dark';

  const scrimH = insets.top + 4 + CAP + 28;
  const darkOn = still ? 1 : fade(darkAt[0], darkAt[1]);
  const scrimOn = still ? 0 : photo ? fade(photoGoneAt - 30, photoGoneAt + 25) : fade(0, 70);
  const cnt = count ? fade(count.at[0], count.at[1]) : null;

  const baseBg = still ? 'rgba(255,255,255,0.08)' : c.dark ? 'rgba(30,32,39,0.9)' : 'rgba(255,255,255,0.92)';
  const baseInk = still || c.dark ? '#F2F1EC' : '#202435';

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const row = (ink: string, live: boolean) => (
    <View style={styles.row} pointerEvents={live ? 'auto' : 'none'}>
      {lead === 'mark' ? (
        <LinearGradient colors={[brand.blueLight, brand.blue, '#2A39B8']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.mark}>
          <Text style={styles.markText}>
            E<Text style={{ color: '#C5CCFF' }}>.</Text>
          </Text>
        </LinearGradient>
      ) : (
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} style={[styles.ib, { backgroundColor: alpha(ink, 0.08) }]}>
          <Icon name="back" size={20} color={ink} />
        </Pressable>
      )}
      <Text style={[styles.wm, { color: ink }]}>
        Enough<Text style={{ color: brand.dot }}>.</Text>
      </Text>
      <View style={{ flex: 1 }} />
      {loc ? (
        <View style={[styles.loc, { opacity: 0.72 }]}>
          <Icon name="pin" size={14} color={ink} />
          <Text style={{ color: ink, fontSize: 13.5, fontWeight: '600' }}>{loc}</Text>
        </View>
      ) : null}
      {count && !live && cnt ? (
        <Animated.View
          style={[
            styles.cnt,
            { opacity: cnt, transform: [{ translateY: cnt.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] },
          ]}
        >
          <View style={{ flexDirection: 'row' }}>
            {count.ks.map((k, i) => (
              <Image key={k} source={faces[k]} style={[styles.cntFace, i > 0 && { marginLeft: -7 }]} />
            ))}
          </View>
          <Text style={{ color: '#F2F1EC', fontSize: 14.5, fontWeight: '800' }}>{count.label}</Text>
        </Animated.View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Notifications, 2 new"
        onPress={() => router.push('/happening')}
        style={[styles.ib, { backgroundColor: alpha(ink, 0.08) }]}
      >
        <Icon name="bell" size={20} color={ink} />
        <View style={styles.badge}>
          <Text style={styles.badgeText}>2</Text>
        </View>
      </Pressable>
    </View>
  );

  return (
    <>
      <StatusBar style={statusStyle} animated />
      <View style={[styles.wrap, { paddingTop: insets.top + 4 }]} pointerEvents="box-none">
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: scrimH, opacity: scrimOn }}>
          <LinearGradient colors={[c.cv, alpha(c.cv, 0.92), alpha(c.cv, 0)]} locations={[0, 0.5, 1]} style={{ flex: 1 }} />
        </Animated.View>
        <View style={[styles.cap, { backgroundColor: baseBg }, !c.dark && !still && styles.capLight]}>
          {row(baseInk, true)}
          {still ? null : (
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.capDark, { opacity: darkOn }]}>
              {row('#F2F1EC', false)}
            </Animated.View>
          )}
        </View>
      </View>
    </>
  );
}

/** Space the page content should leave for the header. */
export function useHeaderSpace() {
  const insets = useSafeAreaInsets();
  return insets.top + 4 + CAP + 18;
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', zIndex: 20, left: 0, right: 0, top: 0, paddingHorizontal: 14 },
  cap: {
    height: CAP,
    borderRadius: CAP / 2,
    shadowColor: '#0A0C1E',
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  capLight: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' },
  capDark: { borderRadius: CAP / 2, backgroundColor: 'rgba(24,25,31,0.94)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, padding: 6 },
  mark: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  markText: { color: '#fff', fontSize: 24, fontWeight: '800', letterSpacing: -1.4 },
  wm: { fontSize: 23, fontWeight: '800', letterSpacing: -1, paddingLeft: 8, paddingRight: 6 },
  loc: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8 },
  ib: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 3,
    right: 2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 9,
    backgroundColor: brand.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 10.5, fontWeight: '800' },
  cnt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    marginRight: 4,
    paddingLeft: 4,
    paddingRight: 11,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  cntFace: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: '#18191F' },
});
