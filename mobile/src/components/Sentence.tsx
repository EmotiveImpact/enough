import { Children, Fragment, createContext, isValidElement, useContext, type ReactElement, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { faces, photos } from '@/assets';
import { useTheme, type Palette } from '@/theme';
import { Icon, type IconName } from './Icon';

// A big sentence with small live things inside it: faces, photos, icon tiles.
// Grey words are filler; <B> words are the ones that matter.
//
// Layout: every word and chip is its own box in a wrapping row, and each line
// centres its boxes. So a chip always sits on the middle of its line, on iOS,
// Android and web alike. A chip written right before a word (no space) stays
// on the same line as that word.

type SayCtx = { size: number; c: Palette };
const Ctx = createContext<SayCtx | null>(null);
const useSay = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('Chips must sit inside <Say>');
  return v;
};

type Tone = 'bad' | 'changed';

/** Marks the words that matter. Only meaningful inside <Say>. */
export function B(_: { children: ReactNode }) {
  return null;
}

/** A word you can tap to change, like the time or the budget. Only inside <Say>. */
export function Tok(_: { children: ReactNode; onPress?: () => void; tone?: Tone }) {
  return null;
}

const textOf = (children: ReactNode) =>
  Children.toArray(children)
    .map((x) => (typeof x === 'string' || typeof x === 'number' ? String(x) : ''))
    .join('');

type Item = { key: string; kind: 'word' | 'chip' | 'br'; space: boolean; node: ReactNode };

export function Say({
  size = 30,
  leading = 1.34,
  palette,
  align,
  style,
  children,
}: {
  size?: number;
  leading?: number;
  palette?: Palette;
  align?: 'left' | 'center';
  style?: ViewStyle;
  children: ReactNode;
}) {
  const { c: themed } = useTheme();
  const c = palette ?? themed;
  const base: TextStyle = { fontSize: size, lineHeight: Math.round(size * leading), fontWeight: '600', letterSpacing: -size * 0.028 };

  const items: Item[] = [];
  let pending = false;
  let n = 0;

  const words = (text: string, color: string) => {
    for (const part of text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        if (part.includes('\n')) items.push({ key: `br${n++}`, kind: 'br', space: true, node: null });
        pending = true;
        continue;
      }
      items.push({ key: `w${n++}`, kind: 'word', space: pending, node: <Text style={[base, { color }]}>{part}</Text> });
      pending = false;
    }
  };

  const walk = (node: ReactNode): void => {
    if (node == null || typeof node === 'boolean') return;
    if (typeof node === 'string' || typeof node === 'number') return words(String(node), c.fa);
    if (Array.isArray(node)) return node.forEach(walk);
    if (!isValidElement(node)) return;
    const el = node as ReactElement<{ children?: ReactNode; onPress?: () => void; tone?: Tone }>;
    if (el.type === Fragment) return walk(el.props.children);
    if (el.type === B) return words(textOf(el.props.children), c.ink);
    if (el.type === Tok) {
      const { tone, onPress } = el.props;
      const line = tone === 'bad' ? c.wn : tone === 'changed' ? c.aci : c.fa;
      items.push({
        key: `t${n++}`,
        kind: 'word',
        space: pending,
        node: (
          <Text
            onPress={onPress}
            suppressHighlighting
            accessibilityRole={onPress ? 'button' : undefined}
            style={[
              base,
              {
                color: tone === 'changed' ? c.aci : c.ink,
                textDecorationLine: 'underline',
                textDecorationColor: line,
                textDecorationStyle: Platform.OS === 'android' ? 'solid' : 'dotted',
              },
            ]}
          >
            {textOf(el.props.children)}
          </Text>
        ),
      });
      pending = false;
      return;
    }
    items.push({ key: `c${n++}`, kind: 'chip', space: pending, node: el });
    pending = false;
  };
  walk(children);

  // An item with no space before it joins the box before it.
  const groups: Item[][] = [];
  for (const it of items) {
    const last = groups[groups.length - 1];
    if (it.kind !== 'br' && !it.space && last && last[0].kind !== 'br') last.push(it);
    else groups.push([it]);
  }

  return (
    <Ctx.Provider value={{ size, c }}>
      <View
        style={[
          {
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: align === 'center' ? 'center' : 'flex-start',
            columnGap: size * 0.25,
          },
          style,
        ]}
      >
        {groups.map((g) =>
          g[0].kind === 'br' ? (
            <View key={g[0].key} style={{ width: '100%', height: 0 }} />
          ) : (
            <View key={g[0].key} style={{ flexDirection: 'row', alignItems: 'center' }}>
              {g.map((it, j) => (
                <View key={it.key} style={it.kind === 'chip' && j < g.length - 1 ? { marginRight: size * 0.17 } : undefined}>
                  {it.node}
                </View>
              ))}
            </View>
          ),
        )}
      </View>
    </Ctx.Provider>
  );
}

export function Face({ k }: { k: string }) {
  const { size, c } = useSay();
  const d = Math.round(size * 1.2);
  const ring = Math.max(2, size * 0.085);
  return (
    <View style={[styles.shadow, { width: d, height: d, borderRadius: d / 2, backgroundColor: c.ring, padding: ring }]}>
      <Image source={faces[k]} style={{ flex: 1, borderRadius: d / 2 }} contentFit="cover" />
    </View>
  );
}

export function Pic({ k }: { k: string }) {
  const { size, c } = useSay();
  const d = Math.round(size * 1.36);
  const ring = Math.max(2, size * 0.085);
  return (
    <View style={[styles.shadow, { width: d, height: d, borderRadius: d * 0.24, backgroundColor: c.ring, padding: ring }]}>
      <Image source={photos[k]} style={{ flex: 1, borderRadius: d * 0.2 }} contentFit="cover" />
    </View>
  );
}

export function Tile({ icon }: { icon: IconName }) {
  const { size, c } = useSay();
  const d = Math.round(size * 1.2);
  return (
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
      <Icon name={icon} size={Math.round(size * 0.62)} color={c.ink} />
    </View>
  );
}

/** A tiny tear-off calendar: month on a blue band, day below. */
export function Cal({ month, day }: { month: string; day: number }) {
  const { size, c } = useSay();
  const w = Math.round(size * 1.18);
  const h = Math.round(size * 1.3);
  return (
    <View style={[styles.shadow, { width: w, height: h, borderRadius: size * 0.24, overflow: 'hidden', backgroundColor: '#fff', borderWidth: 1.5, borderColor: c.ring }]}>
      <Text style={{ backgroundColor: '#3346D5', color: '#fff', fontSize: size * 0.24, lineHeight: size * 0.42, fontWeight: '800', letterSpacing: 1, textAlign: 'center' }}>
        {month}
      </Text>
      <Text style={{ color: '#202435', fontSize: size * 0.56, lineHeight: size * 0.8, fontWeight: '700', textAlign: 'center', letterSpacing: -1 }}>{day}</Text>
    </View>
  );
}

/** Overlapping faces, for "26 neighbours". */
export function Stack({ ks }: { ks: string[] }) {
  const { size, c } = useSay();
  const d = Math.round(size * 1.2);
  const step = d * 0.7;
  return (
    <View style={{ width: d + step * (ks.length - 1), height: d }}>
      {ks.map((k, i) => (
        <View
          key={k}
          style={{ position: 'absolute', left: i * step, width: d, height: d, borderRadius: d / 2, backgroundColor: c.ring, padding: Math.max(2, size * 0.07) }}
        >
          <Image source={faces[k]} style={{ flex: 1, borderRadius: d / 2 }} contentFit="cover" />
        </View>
      ))}
    </View>
  );
}

/** An empty dashed seat: "one more". */
export function Open() {
  const { size, c } = useSay();
  const d = Math.round(size * 1.1);
  return <View style={{ width: d, height: d, borderRadius: d / 2, borderWidth: Math.max(2, size * 0.085), borderStyle: 'dashed', borderColor: c.fa }} />;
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
