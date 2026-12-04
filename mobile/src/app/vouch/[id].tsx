import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, useHeaderSpace } from '@/components/Header';
import { Btn } from '@/components/ui';
import { faces } from '@/assets';
import { fmtShortDate, money } from '@/lib/demo';
import { VOUCH_TAGS, metaFor, person } from '@/lib/crews';
import { YOU } from '@/lib/match';
import { useCrew, useStore } from '@/lib/store';
import { brand, useTheme } from '@/theme';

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
    <View style={{ flex: 1, backgroundColor: brand.blue }}>
      <ScrollView testID="vouch-scroll" style={{ marginTop: top - 8 }} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ paddingTop: 12, paddingHorizontal: 22, paddingBottom: 30 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={styles.dot} />
            <Text style={{ color: 'rgba(255,255,255,0.86)', fontSize: 13.5, fontWeight: '700' }}>Handover done · {meta.what} checked</Text>
          </View>
          <Text style={styles.big}>{money(plan.pay.priceMinor)}</Text>
          <Text style={styles.lead}>
            is yours <Text style={{ color: '#fff' }}>when the boxes leave on {fmtShortDate(plan.span.to)}.</Text> The payment partner holds it until then.
          </Text>
          <View style={styles.meta}>
            <Text style={styles.metaT}>{mine ? `You were the ${mine.role}` : 'Crew'}</Text>
            <Text style={styles.metaT}>Or take a swap instead</Text>
          </View>
        </View>

        <View style={[styles.sheet, { backgroundColor: c.cv, paddingBottom: 130 + insets.bottom }]}>
          <View style={[styles.grab, { backgroundColor: c.ln }]} />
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
      <Header lead="back" still />
    </View>
  );
}

const styles = StyleSheet.create({
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF8A3D' },
  big: { color: '#fff', fontSize: 64, fontWeight: '800', letterSpacing: -2.5, marginTop: 10 },
  lead: { color: 'rgba(255,255,255,0.7)', fontSize: 23, lineHeight: 30, fontWeight: '600', letterSpacing: -0.6 },
  meta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.18)' },
  metaT: { color: 'rgba(255,255,255,0.75)', fontSize: 13, fontWeight: '600' },
  sheet: { flexGrow: 1, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 18, paddingTop: 12 },
  grab: { width: 38, height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: 14 },
  card: { borderRadius: 24, padding: 14, marginTop: 12 },
  face: { width: 42, height: 42, borderRadius: 21 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tag: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 9 },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12 },
});
