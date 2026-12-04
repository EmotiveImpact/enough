import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { faces } from '@/assets';
import { useTheme, type Palette } from '@/theme';
import type { Copy } from '@/lib/demo';
import { Icon } from './Icon';

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const { c } = useTheme();
  return <View style={[{ backgroundColor: c.sf, borderRadius: 28, padding: 16 }, style]}>{children}</View>;
}

export function Eyebrow({ children, style, color }: { children: ReactNode; style?: object; color?: string }) {
  const { c } = useTheme();
  return (
    <Text style={[{ fontSize: 12.5, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', color: color ?? c.mu }, style]}>
      {children}
    </Text>
  );
}

export function DemoPill({ label = 'Demo · sample neighbours' }: { label?: string }) {
  const { c } = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: c.wnb }]}>
      <View style={[styles.pillDot, { backgroundColor: c.wn }]} />
      <Text style={{ color: c.wni, fontSize: 13, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

export function Tag({ ok, children }: { ok?: boolean; children: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ backgroundColor: ok ? c.okb : c.wnb, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 }}>
      <Text style={{ color: ok ? c.oki : c.wni, fontSize: 13, fontWeight: '700' }}>{children}</Text>
    </View>
  );
}

/** One bar per place needed. Filled = matched, striped blue = "if you save". */
export function Segs({ total, on, extra = 0, ok, style }: { total: number; on: number; extra?: number; ok?: boolean; style?: ViewStyle }) {
  const { c } = useTheme();
  const dense = total > 12;
  return (
    <View style={[{ flexDirection: 'row', gap: dense ? 2 : 4, marginTop: 14 }, style]}>
      {Array.from({ length: total }, (_, i) => {
        const filled = i < on;
        const proj = !filled && i < on + extra;
        return (
          <View
            key={i}
            style={{
              flex: 1,
              height: 8,
              borderRadius: dense ? 2 : 4,
              backgroundColor: filled ? (ok ? c.ok : c.ink) : proj ? c.so : c.ch,
              borderWidth: proj ? 1.5 : 0,
              borderColor: c.ac,
            }}
          />
        );
      })}
    </View>
  );
}

/** A row of overlapping faces, with an optional "+14" or "You" at the end. */
export function Faces({ ks, size = 32, more, you, ring }: { ks: string[]; size?: number; more?: number; you?: boolean; ring?: string }) {
  const { c } = useTheme();
  const r = ring ?? c.sf;
  const overlap = size * 0.28;
  const dot = (i: number, child: ReactNode, bg?: string) => (
    <View
      key={i}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        marginLeft: i === 0 ? 0 : -overlap,
        borderWidth: 2.5,
        borderColor: r,
        backgroundColor: bg ?? c.ch,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {child}
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {ks.map((k, i) => dot(i, <Image source={faces[k]} style={{ width: '100%', height: '100%' }} contentFit="cover" />))}
      {more ? dot(ks.length, <Text style={{ fontSize: size * 0.36, fontWeight: '700', color: c.mu }}>+{more}</Text>) : null}
      {you ? dot(ks.length + (more ? 1 : 0), <Text style={{ fontSize: size * 0.32, fontWeight: '800', color: '#fff' }}>You</Text>, c.ac) : null}
    </View>
  );
}

export function Btn({
  label,
  onPress,
  kind = 'primary',
  palette,
}: {
  label: string;
  onPress?: () => void;
  kind?: 'primary' | 'dark' | 'ghost';
  palette?: Palette;
}) {
  const { c: themed } = useTheme();
  const c = palette ?? themed;
  const bg = kind === 'primary' ? c.ac : kind === 'dark' ? c.ink : 'transparent';
  const fg = kind === 'primary' ? '#fff' : kind === 'dark' ? c.cv : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        { height: kind === 'ghost' ? 46 : 58, borderRadius: 20, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', marginTop: kind === 'ghost' ? 4 : 0 },
        pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] },
      ]}
    >
      <Text style={{ color: fg, fontSize: kind === 'ghost' ? 15.5 : 17, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

/** The "why" box under the sentence: warn, info, ok or off. */
export function ReasonBox({ copy, whoFace }: { copy: Copy; whoFace?: string }) {
  const { c } = useTheme();
  const tone = {
    warn: { bg: c.wnb, fg: c.wni, dot: c.wn, icon: 'alert' as const, ink: '#2B1B00' },
    ok: { bg: c.okb, fg: c.oki, dot: c.ok, icon: 'check' as const, ink: '#06200F' },
    info: { bg: c.so, fg: c.soi, dot: c.ac, icon: 'arrow' as const, ink: '#FFFFFF' },
    off: { bg: c.ch, fg: c.ink, dot: c.fa, icon: 'alert' as const, ink: c.cv },
  }[copy.tone];
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', borderRadius: 20, padding: 14, marginTop: 20, backgroundColor: tone.bg }}>
      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: tone.dot, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={tone.icon} size={16} color={tone.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
          <Text style={{ color: tone.fg, fontSize: 16, fontWeight: '600', lineHeight: 22 }}>{copy.t}</Text>
          {copy.who ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 5 }}>
              {whoFace ? <Image source={faces[whoFace]} style={{ width: 20, height: 20, borderRadius: 10, marginRight: 4 }} /> : null}
              <Text style={{ color: tone.fg, fontSize: 16, fontWeight: '700', lineHeight: 22 }}>{copy.who}.</Text>
            </View>
          ) : null}
        </View>
        {copy.s ? <Text style={{ color: tone.fg, opacity: 0.9, fontSize: 14.5, lineHeight: 20, marginTop: 2 }}>{copy.s}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, paddingHorizontal: 11, borderRadius: 15, alignSelf: 'flex-start' },
  pillDot: { width: 7, height: 7, borderRadius: 4 },
});

const STEP_WORDS = ['I’m in', 'Happening', 'Confirm', 'Handover', 'Vouch'];

/** The shared steps, the same in both modes. `at` is the step you are on (0 to 4). */
export function Steps({ at, palette, style }: { at: number; palette?: Palette; style?: ViewStyle }) {
  const { c: themed } = useTheme();
  const c = palette ?? themed;
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'flex-start' }, style]}>
      {STEP_WORDS.map((w, i) => {
        const done = i < at;
        const now = i === at;
        return (
          <View key={w} style={{ flex: 1, alignItems: 'center' }}>
            {/* the line runs right, under the next circle, which is drawn later and so sits on top */}
            {i < STEP_WORDS.length - 1 ? <View style={{ position: 'absolute', top: 10, left: '50%', right: '-50%', height: 2, backgroundColor: i < at ? c.ok : c.ln }} /> : null}
            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: 11,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: done ? c.ok : c.sf,
                borderWidth: 2,
                borderColor: done ? c.ok : now ? c.ac : c.ln,
              }}
            >
              {done ? <Icon name="check" size={14} color="#fff" /> : now ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.ac }} /> : null}
            </View>
            <Text style={{ color: now ? c.ink : c.mu, fontSize: 11.5, fontWeight: now ? '800' : '600', marginTop: 6 }}>{w}</Text>
          </View>
        );
      })}
    </View>
  );
}
