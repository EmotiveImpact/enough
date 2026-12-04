import { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, useHeaderSpace } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { B, Say, Tile } from '@/components/Sentence';
import { Btn, Card, Eyebrow } from '@/components/ui';
import { photos } from '@/assets';
import { listAnd } from '@/lib/demo';
import { HAVES, ROLE, metaFor, roleMix } from '@/lib/crews';
import { planStatus } from '@/lib/match';
import { useStore } from '@/lib/store';
import { useTheme } from '@/theme';

export default function WhatHaveYouGot() {
  const { c } = useTheme();
  const top = useHeaderSpace();
  const y = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  const store = useStore();
  const { me, plans, order, now } = store;
  const mix = roleMix(me.haves);
  const max = Math.max(1, ...mix.map((m) => m.n));
  const roles = new Set(mix.map((m) => m.role));
  const fitting = order
    .map((id) => plans[id])
    .filter((p) => p && p.mode === 'crew' && planStatus(p, now).missing.some((m) => roles.has(m.role)) && !p.slots.some((s) => s.filledBy.includes(me.id)));

  const toggle = (k: (typeof HAVES)[number]['key']) =>
    store.setHaves(me.haves.includes(k) ? me.haves.filter((x) => x !== k) : [...me.haves, k]);

  return (
    <View style={{ flex: 1, backgroundColor: c.cv }}>
      <Animated.ScrollView testID="got-scroll" onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 120 + insets.bottom }}>
        <Say size={29}>
          What have <B>you</B> got? <Tile icon="home" />
          <B>Tap all that fit.</B>
        </Say>

        <View style={styles.grid}>
          {HAVES.map((h) => {
            const on = me.haves.includes(h.key);
            return (
              <Pressable
                key={h.key}
                testID={`have-${h.key}`}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => toggle(h.key)}
                style={({ pressed }) => [styles.tile, { backgroundColor: on ? c.so : c.sf, borderColor: on ? c.ac : c.sf }, pressed && { opacity: 0.85 }]}
              >
                <View style={[styles.tileIc, { backgroundColor: on ? c.ac : c.cv }]}>
                  <Icon name={h.icon} size={22} color={on ? '#fff' : c.ink} />
                </View>
                <Text style={{ color: on ? c.soi : c.ink, fontSize: 16, fontWeight: '700', marginTop: 12 }}>{h.label}</Text>
                <Text style={{ color: on ? c.soi : c.mu, opacity: on ? 0.8 : 1, fontSize: 13, marginTop: 2 }}>{h.sub}</Text>
                {on ? (
                  <View style={[styles.on, { backgroundColor: c.ac }]}>
                    <Icon name="check" size={12} color="#fff" />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>

        <Eyebrow style={{ marginTop: 26 }}>Your role mix</Eyebrow>
        <Card style={{ marginTop: 10 }}>
          {mix.length ? (
            <>
              <Text style={{ color: c.ink, fontSize: 17, fontWeight: '700', marginBottom: 6 }}>
                You can be {listAnd(mix.map((m) => `a ${m.role}`))}.
              </Text>
              {mix.map((m) => (
                <View key={m.role} style={styles.mixRow}>
                  <View style={[styles.mixIc, { backgroundColor: c.cv }]}>
                    <Icon name={ROLE[m.role].icon} size={17} color={c.ink} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ color: c.ink, fontSize: 15, fontWeight: '700' }}>{m.role}</Text>
                      <Text style={{ color: c.mu, fontSize: 13 }}>{ROLE[m.role].does}</Text>
                    </View>
                    <View style={[styles.track, { backgroundColor: c.ch }]}>
                      <View style={{ width: `${(m.n / max) * 100}%`, height: '100%', borderRadius: 4, backgroundColor: c.ac }} />
                    </View>
                  </View>
                </View>
              ))}
            </>
          ) : (
            <Text style={{ color: c.mu, fontSize: 15 }}>Tap a tile to see which roles you can fill.</Text>
          )}
        </Card>

        {fitting.length ? (
          <>
            <Eyebrow style={{ marginTop: 26 }}>Crews this fits</Eyebrow>
            {fitting.map((p) => {
              const need = planStatus(p, now).missing.find((m) => roles.has(m.role))!.role;
              return (
                <Pressable key={p.id} onPress={() => router.push({ pathname: '/crew/[id]', params: { id: p.id } })}>
                  <Card style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
                    <Image source={photos[metaFor(p).thumb]} style={{ width: 52, height: 52, borderRadius: 16 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.ink, fontSize: 15.5, fontWeight: '700' }} numberOfLines={1}>
                        {p.title}
                      </Text>
                      <Text style={{ color: c.aci, fontSize: 13.5, fontWeight: '700', marginTop: 2 }}>Needs a {need} · fits you</Text>
                    </View>
                    <Icon name="arrow" size={18} color={c.mu} />
                  </Card>
                </Pressable>
              );
            })}
          </>
        ) : null}
      </Animated.ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + 14, backgroundColor: c.cv }]}>
        <Btn label="Done" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </View>
      <Header lead="back" scrollY={y} />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 20 },
  tile: { width: '48.5%', borderRadius: 24, borderWidth: 2, padding: 14 },
  tileIc: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  on: { position: 'absolute', top: 12, right: 12, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  mixRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  mixIc: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  track: { height: 8, borderRadius: 4, marginTop: 6, overflow: 'hidden' },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12 },
});
