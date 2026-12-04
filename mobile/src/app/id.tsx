import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, useHeaderSpace } from '@/components/Header';
import { Icon, type IconName } from '@/components/Icon';
import { B, Say, Tile } from '@/components/Sentence';
import { Btn, Card } from '@/components/ui';
import { takeWords } from '@/lib/crews';
import type { Role } from '@/lib/match';
import { useCrew, useStore } from '@/lib/store';
import { brand, useTheme } from '@/theme';

// ID check before you join a crew. A demo: nothing is sent anywhere.

const STEPS: { key: string; icon: IconName; t: string; s: string }[] = [
  { key: 'photo', icon: 'shield', t: 'Photo ID', s: 'Passport or driving licence' },
  { key: 'face', icon: 'camera', t: 'A quick selfie', s: 'So the ID is yours' },
  { key: 'street', icon: 'pin', t: 'Your street', s: 'Confirms you live near Camberwell, SE5' },
];

export default function IdCheck() {
  const { c } = useTheme();
  const top = useHeaderSpace();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string; role?: string }>();
  const store = useStore();
  const crew = useCrew(String(params.id ?? ''));
  const [done, setDone] = useState<string[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const all = done.length === STEPS.length;

  const finish = () => {
    store.checkId();
    if (!crew || !params.role) return router.back();
    const role = params.role as Role;
    const open = crew.plan.slots.filter((s) => s.filledBy.length < s.need);
    const r = store.take(crew.plan.id, role);
    if (r.code !== 'OK') return setMsg(takeWords(r));
    if (open.length === 1) router.replace({ pathname: '/happening', params: { crew: crew.plan.id } });
    else router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.cv }}>
      <View style={{ paddingTop: top, paddingHorizontal: 20 }}>
        <Say size={28}>
          One check, then <Tile icon="shield" />
          <B>you can join any crew.</B>
        </Say>
        <Card style={{ marginTop: 20, paddingVertical: 4 }}>
          {STEPS.map((s, i) => {
            const on = done.includes(s.key);
            return (
              <Pressable
                key={s.key}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => setDone(on ? done.filter((k) => k !== s.key) : [...done, s.key])}
                style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: c.ln }]}
              >
                <View style={[styles.ic, { backgroundColor: c.cv }]}>
                  <Icon name={s.icon} size={20} color={c.ink} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700' }}>{s.t}</Text>
                  <Text style={{ color: c.mu, fontSize: 13.5, marginTop: 1 }}>{s.s}</Text>
                </View>
                <View style={[styles.check, { borderColor: on ? c.ok : c.fa, backgroundColor: on ? c.ok : 'transparent' }]}>
                  {on ? <Icon name="check" size={14} color="#fff" /> : null}
                </View>
              </Pressable>
            );
          })}
        </Card>
        <View style={[styles.why, { backgroundColor: brand.blue }]}>
          <View style={styles.whyIc}>
            <Icon name="shield" size={20} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Why everyone is checked</Text>
            <Text style={{ color: 'rgba(255,255,255,0.86)', fontSize: 14, lineHeight: 20, marginTop: 4 }}>
              Every crew mate shows real ID. Boxes are opened and photographed at every handover. It keeps people safe.
            </Text>
          </View>
        </View>
        <Text style={{ color: c.mu, fontSize: 13, lineHeight: 18, marginTop: 14 }}>
          Neighbours see your first name, role and area. Never your ID or your address.
        </Text>
        {msg ? <Text style={{ color: c.wni, marginTop: 10 }}>{msg}</Text> : null}
      </View>
      <View style={[styles.dock, { paddingBottom: insets.bottom + 14 }]}>
        <Btn label={all ? (params.role ? `Done. Take the ${params.role} slot` : 'Done') : 'Tick all three to go on'} kind={all ? 'primary' : 'ghost'} onPress={all ? finish : undefined} />
      </View>
      <Header lead="back" back="Crew" title="ID check" />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  ic: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  why: { flexDirection: 'row', gap: 12, borderRadius: 24, padding: 16, marginTop: 14 },
  whyIc: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  dock: { position: 'absolute', left: 20, right: 20, bottom: 0 },
});
