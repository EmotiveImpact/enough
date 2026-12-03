import { createContext, useContext, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, View, type TextStyle } from 'react-native';
import { Image } from 'expo-image';
import { faces, photos } from '@/assets';
import { useTheme, type Palette } from '@/theme';
import { Icon, type IconName } from './Icon';

// A big sentence with small live things inside it: faces, photos, icon tiles.
// Grey words are filler; <B> words are the ones that matter.
// Each chip is centred on the capital letters, the same as the HTML mock-up.

type SayCtx = { size: number; c: Palette };
const Ctx = createContext<SayCtx | null>(null);
const useSay = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('Chips must sit inside <Say>');
  return v;
};

/** Word joiner: stops a line from breaking between a chip and its word. */
const WJ = '\u2060';

export function Say({
  size = 30,
  palette,
  align,
  style,
  children,
}: {
  size?: number;
  palette?: Palette;
  align?: 'left' | 'center';
  style?: TextStyle;
  children: ReactNode;
}) {
  const { c: themed } = useTheme();
  const c = palette ?? themed;
  return (
    <Ctx.Provider value={{ size, c }}>
      <Text
        style={[
          {
            fontSize: size,
            lineHeight: Math.round(size * 1.34),
            fontWeight: '600',
            letterSpacing: -size * 0.028,
            color: c.fa,
            textAlign: align ?? 'left',
          },
          style,
        ]}
      >
        {children}
      </Text>
    </Ctx.Provider>
  );
}

export function B({ children }: { children: ReactNode }) {
  const { c } = useSay();
  return <Text style={{ color: c.ink }}>{children}</Text>;
}

/** A word you can tap to change, like the time or the budget. */
export function Tok({ children, onPress, tone }: { children: ReactNode; onPress?: () => void; tone?: 'bad' | 'changed' }) {
  const { c } = useSay();
  const line = tone === 'bad' ? c.wn : tone === 'changed' ? c.aci : c.fa;
  return (
    <Text
      onPress={onPress}
      suppressHighlighting
      style={{
        color: tone === 'changed' ? c.aci : c.ink,
        textDecorationLine: 'underline',
        textDecorationColor: line,
        textDecorationStyle: Platform.OS === 'ios' ? 'dotted' : 'solid',
      }}
    >
      {children}
    </Text>
  );
}

/**
 * Inline chip frame. Inline views sit on the text baseline, so we nudge them
 * down until their middle lines up with the middle of the capital letters.
 */
function Inline({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  const { size } = useSay();
  const gap = size * 0.17;
  const drop = h / 2 - size * 0.35;
  return (
    <>
      <View style={{ width: w + gap, height: h, transform: [{ translateY: drop }] }}>{children}</View>
      {WJ}
    </>
  );
}

export function Face({ k }: { k: string }) {
  const { size, c } = useSay();
  const d = size * 1.2;
  const ring = Math.max(2, size * 0.085);
  return (
    <Inline w={d} h={d}>
      <View style={[styles.shadow, { width: d, height: d, borderRadius: d / 2, backgroundColor: c.ring, padding: ring }]}>
        <Image source={faces[k]} style={{ flex: 1, borderRadius: d / 2 }} contentFit="cover" />
      </View>
    </Inline>
  );
}

export function Pic({ k }: { k: string }) {
  const { size, c } = useSay();
  const d = size * 1.36;
  const ring = Math.max(2, size * 0.085);
  return (
    <Inline w={d} h={d}>
      <View style={[styles.shadow, { width: d, height: d, borderRadius: d * 0.24, backgroundColor: c.ring, padding: ring }]}>
        <Image source={photos[k]} style={{ flex: 1, borderRadius: d * 0.2 }} contentFit="cover" />
      </View>
    </Inline>
  );
}

export function Tile({ icon }: { icon: IconName }) {
  const { size, c } = useSay();
  const d = size * 1.2;
  return (
    <Inline w={d} h={d}>
      <View
        style={{
          width: d,
          height: d,
          borderRadius: d * 0.25,
          backgroundColor: c.dark ? '#22242B' : c.sf,
          borderWidth: 1.5,
          borderColor: c.dark ? '#30333C' : c.ln,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={size * 0.62} color={c.ink} />
      </View>
    </Inline>
  );
}

/** A tiny tear-off calendar: month on a blue band, day below. */
export function Cal({ month, day }: { month: string; day: number }) {
  const { size, c } = useSay();
  const w = size * 1.18;
  const h = size * 1.3;
  return (
    <Inline w={w} h={h}>
      <View
        style={[
          styles.shadow,
          { width: w, height: h, borderRadius: size * 0.24, overflow: 'hidden', backgroundColor: '#fff', borderWidth: 1.5, borderColor: c.ring },
        ]}
      >
        <Text style={{ backgroundColor: '#3346D5', color: '#fff', fontSize: size * 0.24, lineHeight: size * 0.42, fontWeight: '800', letterSpacing: 1, textAlign: 'center' }}>
          {month}
        </Text>
        <Text style={{ color: '#202435', fontSize: size * 0.56, lineHeight: size * 0.8, fontWeight: '700', textAlign: 'center', letterSpacing: -1 }}>
          {day}
        </Text>
      </View>
    </Inline>
  );
}

/** Overlapping faces, for "26 neighbours". */
export function Stack({ ks }: { ks: string[] }) {
  const { size, c } = useSay();
  const d = size * 1.2;
  const step = d * 0.7;
  const w = d + step * (ks.length - 1);
  return (
    <Inline w={w} h={d}>
      {ks.map((k, i) => (
        <View
          key={k}
          style={{ position: 'absolute', left: i * step, width: d, height: d, borderRadius: d / 2, backgroundColor: c.ring, padding: Math.max(2, size * 0.07) }}
        >
          <Image source={faces[k]} style={{ flex: 1, borderRadius: d / 2 }} contentFit="cover" />
        </View>
      ))}
    </Inline>
  );
}

/** An empty dashed seat: "one more". */
export function Open() {
  const { size, c } = useSay();
  const d = size * 1.1;
  return (
    <Inline w={d} h={d}>
      <View style={{ width: d, height: d, borderRadius: d / 2, borderWidth: Math.max(2, size * 0.085), borderStyle: 'dashed', borderColor: c.fa }} />
    </Inline>
  );
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: '#14162A',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
});
