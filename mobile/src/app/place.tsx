import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, useHeaderSpace } from '@/components/Header';
import { B, Face, Pic, Say } from '@/components/Sentence';
import { Btn, Card, Eyebrow, Faces } from '@/components/ui';
import { faceFor } from '@/assets';
import { META, fmtLongDate, slotById, winById, winLong } from '@/lib/demo';
import { YOU } from '@/lib/match';
import { usePlan, useStore } from '@/lib/store';
import { useTheme } from '@/theme';

export default function Place() {
  const { c } = useTheme();
  const params = useLocalSearchParams<{ slug?: string }>();
  const slug = params.slug && META[params.slug] ? params.slug : 'sunday-trims-brixton';
  const plan = usePlan(slug);
  const store = useStore();
  const insets = useSafeAreaInsets();
  const top = useHeaderSpace();
  if (!plan) return null;
  const meta = META[slug];
  const { agg, saved: s, reservation } = plan;
  const P = agg.proposal;

  if (!reservation) {
    return (
      <View style={{ flex: 1, backgroundColor: c.cv, paddingTop: top, paddingHorizontal: 20 }}>
        <Text style={[styles.title, { color: c.ink }]}>No place yet.</Text>
        <Text style={{ color: c.mu, fontSize: 16, marginTop: 10 }}>Save your terms on the plan, then confirm your place.</Text>
        <View style={{ marginTop: 20 }}>
          <Btn label="Open the plan" onPress={() => router.replace({ pathname: '/plan/[slug]', params: { slug } })} />
        </View>
        <Header lead="back" back="Plan" title="Your place" />
      </View>
    );
  }

  const w = winById(agg, slotById(agg, reservation.slotId).windowId);
  const others = agg.pledges.filter((p) => p.status === 'active' && p.participantId !== YOU && faceFor(p.name));

  return (
    <View style={{ flex: 1, backgroundColor: c.cv }}>
      <View style={{ paddingTop: top, paddingHorizontal: 20 }}>
        <Text style={[styles.title, { color: c.ink }]}>Your place is confirmed.</Text>
        <View style={[styles.rim, { backgroundColor: c.ch }]}>
          <View style={[styles.inv, { backgroundColor: c.sf }]}>
            <View style={[styles.wmk, { borderColor: c.fa }]}>
              <Text style={{ color: c.fa, fontSize: 10.5, fontWeight: '800', letterSpacing: 1 }}>DEMO</Text>
            </View>
            <Say size={25} align="center" leading={1.44}>
              {meta.hostFace ? <Face k={meta.hostFace} /> : <Pic k={meta.hostPhoto} />}
              <B>{meta.hostFace ? meta.host : P.providerName}</B>
              {'\n'}
              {P.kind === 'group' ? 'has a box for you:' : 'is expecting you for:'}
              {'\n'}
              <B>{P.kind === 'group' ? 'One veg box ' : 'A Sunday trim '}</B>
              <Pic k={meta.thumb} />
            </Say>
            <View style={[styles.meta, { borderTopColor: c.ln }]}>
              <Text style={[styles.metaT, { color: c.mu }]}>{fmtLongDate(w.startsAt)}</Text>
              <Text style={[styles.metaT, { color: c.mu }]}>{winLong(agg, w)}</Text>
              <Text style={[styles.metaT, { color: c.mu }]}>
                {P.providerName}, {P.area}
              </Text>
            </View>
          </View>
        </View>

        <Card style={{ marginTop: 14 }}>
          <Eyebrow style={{ fontSize: 11.5 }}>Group</Eyebrow>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 }}>
            <Faces ks={others.slice(0, 5).map((p) => p.name!.toLowerCase())} size={30} you />
            <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700', flexShrink: 1 }}>
              {s.matched} of {s.minimum} matched · {s.confirmed} confirmed
            </Text>
          </View>
          <Text style={{ color: c.mu, fontSize: 14, marginTop: 10, lineHeight: 19 }}>
            In a live run, {P.providerName} locks the plan once {s.minimum} {P.groupNoun} confirm. Until then this place is conditional. No money
            moves in this demo.
          </Text>
        </Card>
      </View>

      <View style={[styles.dock, { paddingBottom: insets.bottom + 14 }]}>
        <Btn label="Back to proposals" onPress={() => router.replace('/')} />
        <Btn
          label="Reset this example"
          kind="ghost"
          onPress={() => {
            store.reset(slug);
            router.replace('/');
          }}
        />
      </View>
      <Header lead="back" back="Plan" title="Your place" />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 31, lineHeight: 35, fontWeight: '800', letterSpacing: -1 },
  rim: { marginTop: 22, padding: 10, borderRadius: 46 },
  inv: {
    paddingTop: 34,
    paddingBottom: 26,
    paddingHorizontal: 18,
    borderRadius: 37,
    alignItems: 'center',
    shadowColor: '#14162A',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  wmk: { position: 'absolute', top: 16, right: 16, borderWidth: 1.5, borderRadius: 7, paddingHorizontal: 6, paddingVertical: 2 },
  meta: { alignSelf: 'stretch', marginTop: 18, paddingTop: 16, borderTopWidth: 1, alignItems: 'center' },
  metaT: { fontSize: 18, lineHeight: 29 },
  dock: { position: 'absolute', left: 20, right: 20, bottom: 0 },
});
