import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, useHeaderSpace } from '@/components/Header';
import { LinearGradient } from 'expo-linear-gradient';
import { B, Say, Tile } from '@/components/Sentence';
import { Btn, Faces, Steps } from '@/components/ui';
import { faces, photos } from '@/assets';
import { fmtShortDate, money } from '@/lib/demo';
import { VOUCH_TAGS, metaFor, person } from '@/lib/crews';
import { YOU } from '@/lib/match';
import { useCrew, useStore } from '@/lib/store';
import { night, useTheme } from '@/theme';

export default function Vouch() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const crew = useCrew(String(id));
  const store = useStore();
  const { c } = useTheme();
  const top = useHeaderSpace();
  const insets = useSafeAreaInsets();
  if (!crew) return null;
  const { plan, room, mine } = crew;
  const meta = metaFor(plan);
  const mates = plan.slots.filter((s) => s.filledBy[0] && s.filledBy[0] !== YOU);
  const given = Object.values(room.vouches).reduce((n, t) => n + t.length, 0);
  const finished = plan.stage === 'done';

  const toggle = (pid: string, tag: string) =>
    store.room(plan.id, (r) => {
      const cur = r.vouches[pid] ?? [];
      return { ...r, vouches: { ...r.vouches, [pid]: cur.includes(tag) ? cur.filter((t) => t !== tag) : [...cur, tag] } };
    });
  const done = () => {
    store.step(plan.id, 'done');
    router.replace('/');
  };

  return (
    <View style={{ flex: 1, backgroundColor: night.cv }}>
      <ScrollView testID="vouch-scroll" style={{ marginTop: top - 8 }} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ paddingTop: 12, paddingHorizontal: 16, paddingBottom: 26 }}>
          <View style={styles.hcard}>
            <Image source={photos[meta.hero]} style={StyleSheet.absoluteFill} contentFit="cover" />
            <LinearGradient colors={['rgba(8,9,12,0.2)', 'rgba(8,9,12,0)', 'rgba(8,9,12,0.88)']} locations={[0, 0.4, 1]} style={StyleSheet.absoluteFill} />
            <View style={styles.hpill}>
              <View style={styles.hdot} />
              <Text style={{ color: '#A6EBC6', fontSize: 13, fontWeight: '700' }}>Handed over{room.handover ? ` · ${room.handover.time}` : ''}</Text>
            </View>
            <View style={styles.hfoot}>
              <Faces ks={mates.map((s) => person(s.filledBy[0]).face).filter((k): k is string => !!k)} size={32} you={!!mine} ring="#15161B" />
              <View>
                <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800' }}>
                  {plan.slots.length} of {plan.slots.length} done
                </Text>
                <Text style={{ color: 'rgba(255,255,255,0.72)', fontSize: 13, marginTop: 2 }}>{meta.what} · photo-checked</Text>
              </View>
            </View>
          </View>
          <Say size={25} palette={night} style={{ marginTop: 18, marginHorizontal: 4 }}>
            Done. <Tile icon="box" />
            <B>{meta.what}</B> {mine?.role === 'Holder' ? 'are safe in your garage.' : 'are where they need to be.'} <Tile icon="gbp" />
            <B>{money(plan.pay.priceMinor)}</B> is yours when they leave on <B>{fmtShortDate(plan.span.to)}.</B>
          </Say>
        </View>

        <View style={[styles.sheet, { backgroundColor: c.cv, paddingBottom: 130 + insets.bottom }]}>
          <View style={[styles.grab, { backgroundColor: c.ln }]} />
          <Steps at={4} style={{ marginBottom: 18 }} />
          <Text style={{ color: c.ink, fontSize: 22, fontWeight: '800', letterSpacing: -0.5 }}>{finished ? 'Thanks for vouching' : 'Vouch for your crew'}</Text>
          <Text style={{ color: c.mu, fontSize: 14, marginTop: 4, marginBottom: 6 }}>Tap what was true. It is how neighbours decide who to trust.</Text>
          {mates.map((s) => {
            const pid = s.filledBy[0];
            const p = person(pid);
            const mineTags = room.vouches[pid] ?? [];
            return (
              <View key={s.id} style={[styles.card, { backgroundColor: c.sf }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  {p.face ? <Image source={faces[p.face]} style={styles.face} /> : <View style={styles.face} />}
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.ink, fontSize: 16.5, fontWeight: '700' }}>{p.full}</Text>
                    <Text style={{ color: c.mu, fontSize: 13.5, marginTop: 1 }}>
                      {s.role} · {p.has}
                    </Text>
                  </View>
                  <Text style={{ color: c.mu, fontSize: 13 }}>{p.vouches + (mineTags.length ? 1 : 0)} vouches</Text>
                </View>
                <View style={styles.tags}>
                  {VOUCH_TAGS.map((t) => {
                    const on = mineTags.includes(t);
                    return (
                      <Pressable
                        key={t}
                        testID={`vouch-${pid}-${t}`}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: on }}
                        onPress={() => toggle(pid, t)}
                        style={[styles.tag, { backgroundColor: on ? c.ac : c.cv, borderColor: on ? c.ac : c.ln }]}
                      >
                        <Text style={{ color: on ? '#fff' : c.ink, fontSize: 14, fontWeight: '700' }}>{on ? `✓ ${t}` : t}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + 14, backgroundColor: c.cv }]}>
        <Btn label={given ? `Send ${given} vouch${given === 1 ? '' : 'es'} and finish` : 'Finish without vouching'} kind={given ? 'primary' : 'ghost'} onPress={done} />
      </View>
      <Header lead="back" back="Crew room" title="Vouch" still />
    </View>
  );
}

const styles = StyleSheet.create({
  hcard: { height: 200, borderRadius: 30, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  hpill: { position: 'absolute', top: 14, left: 14, flexDirection: 'row', alignItems: 'center', gap: 8, height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: 'rgba(10,30,20,0.78)' },
  hdot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#2DBE76' },
  hfoot: { position: 'absolute', left: 14, right: 14, bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  sheet: { flexGrow: 1, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 18, paddingTop: 12 },
  grab: { width: 38, height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: 14 },
  card: { borderRadius: 24, padding: 14, marginTop: 12 },
  face: { width: 42, height: 42, borderRadius: 21 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tag: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 9 },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12 },
});
