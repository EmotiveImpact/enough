import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { faces } from '@/assets';
import { useMenu } from '@/components/Menu';
import { brand, night, useTheme } from '@/theme';
import { Icon } from './Icon';

// An iOS nav bar. At rest it is the screen colour with no line. Once the page
// scrolls under it, it turns a see-through material and a hairline shows.
//   Home:   your photo (opens the menu) · "Enough." · bell
//   Inner:  blue chevron + the screen you came from · small title on scroll · bell

const BAR = 44;

export function alpha(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

type Props = {
  scrollY?: Animated.Value;
  /** Left: your photo that opens the menu, or go back. */
  lead: 'menu' | 'back';
  /** Name of the screen "back" goes to. */
  back?: string;
  /** Small centred title. */
  title?: string;
  /** Scroll offset at which the small title shows (when the big one has gone). 0 = always. */
  titleAt?: number;
  /** Always-dark page. */
  still?: boolean;
};

export function Header({ scrollY, lead, back = 'Back', title, titleAt = 0, still }: Props) {
  const { c: themed } = useTheme();
  const c = still ? night : themed;
  const insets = useSafeAreaInsets();
  const menu = useMenu();
  const [fallback] = useState(() => new Animated.Value(0));
  const y = scrollY ?? fallback;
  const under = y.interpolate({ inputRange: [0, 6], outputRange: [0, 1], extrapolate: 'clamp' });
  const small = titleAt > 0 ? y.interpolate({ inputRange: [titleAt - 20, titleAt], outputRange: [0, 1], extrapolate: 'clamp' }) : 1;

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <>
      <StatusBar style={c.dark ? 'light' : 'dark'} animated />
      <View style={[styles.wrap, { paddingTop: insets.top }]} pointerEvents="box-none">
        {/* at rest: the screen colour. scrolled: material and a hairline */}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: c.cv }]} />
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: under }]}>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: alpha(c.cv, 0.92), backdropFilter: 'blur(20px) saturate(180%)' } as object]} />
          <View style={[styles.hair, { backgroundColor: c.dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.14)' }]} />
        </Animated.View>
        <View style={styles.bar}>
          {title || lead === 'menu' ? (
            <Animated.View style={[styles.centre, { opacity: lead === 'menu' ? 1 : small }]} pointerEvents="none">
              {lead === 'menu' ? (
                <Text style={[styles.wm, { color: c.ink }]}>
                  Enough<Text style={{ color: brand.dot }}>.</Text>
                </Text>
              ) : (
                <Text numberOfLines={1} style={[styles.title, { color: c.ink }]}>
                  {title}
                </Text>
              )}
            </Animated.View>
          ) : null}
          {lead === 'menu' ? (
            <Pressable testID="menu-button" accessibilityRole="button" accessibilityLabel="Open menu" onPress={menu.open} style={({ pressed }) => [styles.tap, pressed && styles.pressed]}>
              <Image source={faces.edem} style={styles.me} contentFit="cover" />
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel={`Back to ${back}`} onPress={goBack} style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}>
              {back === 'Cancel' ? null : (
                <View style={{ marginLeft: -6 }}>
                  <Icon name="back" size={26} color={still ? '#8C9BFF' : c.aci} />
                </View>
              )}
              <Text numberOfLines={1} style={{ color: still ? '#8C9BFF' : c.aci, fontSize: 17, maxWidth: 110 }}>
                {back}
              </Text>
            </Pressable>
          )}
          <Pressable accessibilityRole="button" accessibilityLabel="Notifications, 2 new" onPress={() => router.push('/happening')} style={({ pressed }) => [styles.tap, pressed && styles.pressed]}>
            <Icon name="bell" size={23} color={c.ink} />
            <View style={[styles.badge, { borderColor: c.cv }]}>
              <Text style={styles.badgeText}>2</Text>
            </View>
          </Pressable>
        </View>
      </View>
    </>
  );
}

/** Space the page content should leave for the bar. */
export function useHeaderSpace() {
  const insets = useSafeAreaInsets();
  return insets.top + BAR + 14;
}

/** Height of the bar itself, for pages whose photo starts right below it. */
export function useBarHeight() {
  const insets = useSafeAreaInsets();
  return insets.top + BAR;
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', zIndex: 20, left: 0, right: 0, top: 0 },
  bar: { height: BAR, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  centre: { position: 'absolute', left: 120, right: 120, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  wm: { fontSize: 20, fontWeight: '800', letterSpacing: -0.8 },
  title: { fontSize: 17, fontWeight: '600', letterSpacing: -0.4 },
  tap: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  backBtn: { height: 44, flexDirection: 'row', alignItems: 'center', paddingRight: 8, borderRadius: 10 },
  me: { width: 32, height: 32, borderRadius: 16 },
  pressed: { opacity: 0.5 },
  badge: {
    position: 'absolute',
    top: 7,
    right: 7,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1.5,
    backgroundColor: brand.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 9.5, fontWeight: '800' },
  hair: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1 },
});
