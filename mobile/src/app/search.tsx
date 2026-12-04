import { useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { photos } from '@/assets';
import { Header, useHeaderSpace } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { TAB_SPACE } from '@/components/TabBar';
import { Eyebrow } from '@/components/ui';
import { IDEAS, META } from '@/lib/demo';
import { metaFor, spanWords } from '@/lib/crews';
import { planStatus } from '@/lib/match';
import { usePlan, useStore } from '@/lib/store';
import { useTheme } from '@/theme';

// The Search tab: plans, crews and ideas near you, filtered as you type.

const TRY = ['Trims', 'Veg box', 'Van', 'Boxes', 'Yoga', 'Bike'];

type Hit = { key: string; thumb: string; title: string; sub: string; mode: 'Join' | 'Crew' | 'Idea'; count: string; go?: () => void };

export default function Search() {
  const { c } = useTheme();
  const top = useHeaderSpace();
  const y = useRef(new Animated.Value(0)).current;
  const [q, setQ] = useState('');
  const { plans, order, now } = useStore();
  const trims = usePlan('sunday-trims-brixton');
  const veg = usePlan('veg-box-our-street');

  const hits: Hit[] = [];
  if (trims)
    hits.push({ key: 'trims', thumb: META['sunday-trims-brixton'].thumb, title: 'Sunday trims', sub: 'Kemi’s Barbers', mode: 'Join', count: `${trims.saved.matched} of ${trims.saved.minimum}`, go: () => router.push({ pathname: '/plan/[slug]', params: { slug: 'sunday-trims-brixton' } }) });
  for (const id of order) {
    const p = plans[id];
    if (!p) continue;
    const st = planStatus(p, now);
    hits.push({
      key: p.id,
      thumb: metaFor(p).thumb,
      title: p.title,
      sub: p.place ? `${spanWords(p)} · ${p.place}` : spanWords(p),
      mode: p.mode === 'crew' ? 'Crew' : 'Join',
      count: p.mode === 'crew' ? `${st.filled} of ${st.total} roles` : `${st.filled} of ${st.total}`,
      go: () => router.push({ pathname: '/crew/[id]', params: { id: p.id } }),
    });
  }
  if (veg)
    hits.push({ key: 'veg', thumb: META['veg-box-our-street'].thumb, title: 'A veg box', sub: 'Loughborough Farm', mode: 'Join', count: `${veg.saved.matched} of ${veg.saved.minimum}`, go: () => router.push({ pathname: '/plan/[slug]', params: { slug: 'veg-box-our-street' } }) });
  for (const i of IDEAS) hits.push({ key: i.title, thumb: i.photo, title: i.title, sub: i.place, mode: 'Idea', count: `${i.n} of ${i.m}` });

  const words = q.trim().toLowerCase();
  const shown = words ? hits.filter((h) => `${h.title} ${h.sub} ${h.mode}`.toLowerCase().includes(words)) : hits;

  return (
    <View style={{ flex: 1, backgroundColor: c.cv }}>
      <Animated.ScrollView
        testID="search-scroll"
        keyboardShouldPersistTaps="handled"
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: TAB_SPACE }}
      >
        <Text style={[styles.h1, { color: c.ink }]}>Search</Text>
        <View style={[styles.box, { backgroundColor: c.sf }]}>
          <Icon name="search" size={18} color={c.mu} />
          <TextInput
            testID="search-input"
            value={q}
            onChangeText={setQ}
            placeholder="Plans, crews, people"
            placeholderTextColor={c.mu}
            returnKeyType="search"
            style={[styles.input, { color: c.ink }, { outlineStyle: 'none' } as object]}
          />
          {q ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear" onPress={() => setQ('')} hitSlop={10}>
              <Icon name="close" size={16} color={c.mu} />
            </Pressable>
          ) : null}
        </View>

        <Eyebrow style={{ marginTop: 22 }}>Try</Eyebrow>
        <View style={styles.chips}>
          {TRY.map((t) => (
            <Pressable key={t} accessibilityRole="button" onPress={() => setQ(t)} style={({ pressed }) => [styles.chip, { backgroundColor: c.sf, borderColor: c.ln }, pressed && { opacity: 0.7 }]}>
              <Text style={{ color: c.ink, fontSize: 14.5, fontWeight: '600' }}>{t}</Text>
            </Pressable>
          ))}
        </View>

        <Eyebrow style={{ marginTop: 24 }}>{words ? `${shown.length} found` : 'Near you · South London'}</Eyebrow>
        <View style={[styles.list, { backgroundColor: c.sf }]}>
          {shown.length ? (
            shown.map((h, i) => (
              <Pressable key={h.key} accessibilityRole="button" onPress={h.go} style={({ pressed }) => [styles.hit, i > 0 && { borderTopWidth: 1, borderTopColor: c.ln }, pressed && h.go && { opacity: 0.6 }]}>
                <Image source={photos[h.thumb]} style={styles.thumb} contentFit="cover" />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <Text numberOfLines={1} style={{ flex: 1, color: c.ink, fontSize: 16, fontWeight: '700' }}>{h.title}</Text>
                    <View style={[styles.mode, { backgroundColor: h.mode === 'Idea' ? c.ch : c.so }]}>
                      <Icon name={h.mode === 'Crew' ? 'swap' : h.mode === 'Join' ? 'users' : 'star'} size={11} color={h.mode === 'Idea' ? c.mu : c.aci} />
                      <Text style={{ color: h.mode === 'Idea' ? c.mu : c.aci, fontSize: 11, fontWeight: '800' }}>{h.mode}</Text>
                    </View>
                  </View>
                  <Text numberOfLines={1} style={{ color: c.mu, fontSize: 14, marginTop: 2 }}>
                    {h.sub} · <Text style={{ color: c.ink, fontWeight: '700' }}>{h.count}</Text>
                  </Text>
                </View>
              </Pressable>
            ))
          ) : (
            <Pressable
              testID="search-start-it"
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/start', params: { verb: 'want', q: q.trim() } })}
              style={({ pressed }) => [styles.hit, pressed && { opacity: 0.6 }]}
            >
              <View style={[styles.thumb, { backgroundColor: c.so, alignItems: 'center', justifyContent: 'center' }]}>
                <Icon name="plus" size={20} color={c.aci} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700' }}>Nothing found. Start it</Text>
                <Text numberOfLines={1} style={{ color: c.mu, fontSize: 14, marginTop: 2 }}>“{q.trim()}”, with your own terms</Text>
              </View>
              <Icon name="arrow" size={18} color={c.mu} />
            </Pressable>
          )}
        </View>
      </Animated.ScrollView>
      <Header scrollY={y} lead="home" />
    </View>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 32, fontWeight: '800', letterSpacing: -1, marginHorizontal: 4 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 12, borderRadius: 13, marginTop: 14 },
  input: { flex: 1, fontSize: 16, height: 44 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { height: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, justifyContent: 'center' },
  list: { borderRadius: 24, paddingHorizontal: 14, paddingVertical: 2, marginTop: 10 },
  hit: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  thumb: { width: 50, height: 50, borderRadius: 15 },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 22, paddingHorizontal: 7, borderRadius: 11 },
});
