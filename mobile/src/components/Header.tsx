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

// One floating capsule: a button on the left, "Enough." in the centre, the
// bell on the right. It stays put. As the page moves up it turns dark. On plan
// pages, once the count card has scrolled away, the count takes the logo's place.

const CAP = 58;
const INK_DARK = '#F2F1EC';

export function alpha(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

type Props = {
  scrollY?: Animated.Value;
  /** Left button: go back, or switch light and dark. */
  lead: 'back' | 'theme';
  /** The page starts with a full-bleed photo under the header. */
  photo?: boolean;
  /** Always-dark page. No change on scroll. */
  still?: boolean;
  /** Scroll range over which the capsule turns dark. */
  darkAt?: [number, number];
  count?: { ks: string[]; label: string; at: [number, number] };
};

export function Header({ scrollY, lead, photo, still, darkAt = [10, 90], count }: Props) {
  const { c, setMode } = useTheme();
  const insets = useSafeAreaInsets();
  const [fallback] = useState(() => new Animated.Value(0));
  const y = scrollY ?? fallback;
  const fade = (a: number, b: number) => y.interpolate({ inputRange: [a, b], outputRange: [0, 1], extrapolate: 'clamp' });

  // On photo pages the clock is white until the photo has scrolled away.
  const photoGoneAt = 180;
  const [pastPhoto, setPastPhoto] = useState(false);
  useEffect(() => {
    if (!photo || !scrollY) return;
    const id = scrollY.addListener(({ value }) => setPastPhoto(value > photoGoneAt));
    return () => scrollY.removeListener(id);
  }, [photo, scrollY]);
  const statusStyle = still || (photo && !pastPhoto) || c.dark ? 'light' : 'dark';

  const darkOn = fade(darkAt[0], darkAt[1]);
  const scrimOn = photo ? fade(photoGoneAt - 30, photoGoneAt + 25) : fade(0, 70);
  const cnt = count ? fade(count.at[0], count.at[1]) : null;
  const logoOn = cnt ? cnt.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) : 1;

  const baseBg = still ? 'rgba(255,255,255,0.08)' : c.dark ? 'rgba(30,32,39,0.92)' : 'rgba(255,255,255,0.94)';
  const baseInk = still || c.dark ? INK_DARK : '#202435';

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const leadIcon = lead === 'back' ? 'back' : c.dark ? 'sun' : 'moon';
  const leadPress = lead === 'back' ? goBack : () => setMode(c.dark ? 'light' : 'dark');
  const leadLabel = lead === 'back' ? 'Back' : c.dark ? 'Use light mode' : 'Use dark mode';

  const Logo = ({ ink }: { ink: string }) => (
    <Text style={[styles.wm, { color: ink }]}>
      Enough<Text style={{ color: brand.dot }}>.</Text>
    </Text>
  );

  // Drawn twice: light ink on the base layer, white ink on the dark layer.
  const face = (ink: string, dark: boolean) => (
    <>
      <View style={styles.row} pointerEvents="none">
        <View style={[styles.ib, { backgroundColor: alpha(ink, 0.08) }]}>
          <Icon name={leadIcon} size={20} color={ink} />
        </View>
        <View style={[styles.ib, { backgroundColor: alpha(ink, 0.08) }]}>
          <Icon name="bell" size={20} color={ink} />
          <View style={styles.badge}>
            <Text style={styles.badgeText}>2</Text>
          </View>
        </View>
      </View>
      <View style={styles.centre} pointerEvents="none">
        <Animated.View style={{ opacity: dark ? logoOn : 1 }}>
          <Logo ink={ink} />
        </Animated.View>
        {dark && count && cnt ? (
          <Animated.View
            style={[
              styles.centre,
              { opacity: cnt, transform: [{ translateY: cnt.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] },
            ]}
          >
            <View style={styles.cnt}>
              <View style={{ flexDirection: 'row' }}>
                {count.ks.map((k, i) => (
                  <Image key={k} source={faces[k]} style={[styles.cntFace, i > 0 && { marginLeft: -7 }]} />
                ))}
              </View>
              <Text style={{ color: INK_DARK, fontSize: 15, fontWeight: '800' }}>{count.label}</Text>
              <Text style={{ color: 'rgba(242,241,236,0.6)', fontSize: 13, fontWeight: '600' }}>in</Text>
            </View>
          </Animated.View>
        ) : null}
      </View>
    </>
  );

  return (
    <>
      <StatusBar style={statusStyle} animated />
      <View style={[styles.wrap, { paddingTop: insets.top + 4 }]} pointerEvents="box-none">
        {still ? null : (
          <Animated.View
            pointerEvents="none"
            style={{ position: 'absolute', left: 0, right: 0, top: 0, height: insets.top + 4 + CAP + 28, opacity: scrimOn }}
          >
            <LinearGradient colors={[c.cv, alpha(c.cv, 0.92), alpha(c.cv, 0)]} locations={[0, 0.5, 1]} style={{ flex: 1 }} />
          </Animated.View>
        )}
        <View style={[styles.cap, { backgroundColor: baseBg }, !c.dark && !still && styles.capLight]}>
          {face(baseInk, false)}
          {still ? null : (
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.capDark, { opacity: darkOn }]}>
              {face(INK_DARK, true)}
            </Animated.View>
          )}
          {/* touch targets sit on top of both layers */}
          <View style={styles.row} pointerEvents="box-none">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={leadLabel}
              onPress={leadPress}
              style={({ pressed }) => [styles.ib, pressed && styles.pressed]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Notifications, 2 new"
              onPress={() => router.push('/happening')}
              style={({ pressed }) => [styles.ib, pressed && styles.pressed]}
            />
          </View>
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
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  capLight: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.75)' },
  capDark: { borderRadius: CAP / 2, backgroundColor: 'rgba(24,25,31,0.95)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  row: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6 },
  centre: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  wm: { fontSize: 23, fontWeight: '800', letterSpacing: -1 },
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
  pressed: { backgroundColor: 'rgba(120,120,130,0.18)' },
  cnt: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 38, paddingLeft: 5, paddingRight: 13, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.1)' },
  cntFace: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: '#18191F' },
});
