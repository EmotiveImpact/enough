import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, useHeaderSpace } from '@/components/Header';
import { Icon, type IconName } from '@/components/Icon';
import { B, Cal, Face, Pic, Say, Stack, Tile } from '@/components/Sentence';
import { Btn, Faces, Steps } from '@/components/ui';
import { faceFor, photos } from '@/assets';
import { META, daysFromNow, dayNum, fmtLongDate, fmtShortDate, fmtTime, fmtWeekday, money, slotById, winById, winLong, word } from '@/lib/demo';
import { metaFor, person } from '@/lib/crews';
import { YOU } from '@/lib/match';
import { useCrew, usePlan, useStore } from '@/lib/store';
import { light, night } from '@/theme';

// The moment a plan gets enough people. Always dark, so it feels like an event.

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function Row({ left, title, sub, right, pill }: { left: ReactNode; title: string; sub: string; right?: string; pill?: string }) {
  return (
    <View style={styles.li}>
      {left}
      <View style={{ flex: 1 }}>
        <Text style={{ color: light.ink, fontSize: 16.5, fontWeight: '700' }}>{title}</Text>
        <Text style={{ color: light.mu, fontSize: 13.5, marginTop: 1 }}>{sub}</Text>
      </View>
      {pill ? (
        <View style={{ backgroundColor: light.okb, borderRadius: 9, paddingHorizontal: 9, paddingVertical: 5 }}>
          <Text style={{ color: light.oki, fontSize: 12.5, fontWeight: '800' }}>{pill}</Text>
        </View>
      ) : right ? (
        <Text style={{ color: light.mu, fontSize: 15 }}>{right}</Text>
      ) : null}
    </View>
  );
}

const IconBox = ({ name }: { name: IconName }) => (
  <View style={styles.ic}>
    <Icon name={name} size={19} color={light.ink} />
  </View>
);

// The same moment for a crew: every role is filled.
function CrewHappening({ id }: { id: string }) {
  const crew = useCrew(id);
  const insets = useSafeAreaInsets();
  const top = useHeaderSpace();
  if (!crew) return null;
  const { plan, status } = crew;
  const meta = metaFor(plan);
  const owner = person(plan.ownerId);
  const people = plan.slots.flatMap((s) => s.filledBy);
  const faceKs = people.filter((p) => p !== YOU).map((p) => person(p).face).filter((k): k is string => !!k);
  const from = plan.span.from;
  return (
    <View style={{ flex: 1, backgroundColor: night.cv }}>
      <View style={{ paddingTop: top, paddingHorizontal: 16 }}>
        <View style={styles.hcard}>
          <Image source={photos[meta.hero]} style={StyleSheet.absoluteFill} contentFit="cover" />
          <LinearGradient
            colors={['rgba(8,9,12,0.25)', 'rgba(8,9,12,0)', 'rgba(8,9,12,0.15)', 'rgba(8,9,12,0.9)']}
            locations={[0, 0.34, 0.55, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.hpill}>
            <View style={styles.hdot} />
            <Text style={{ color: '#A6EBC6', fontSize: 13, fontWeight: '700' }}>Every role filled</Text>
          </View>
          <View style={styles.hfoot}>
            <Faces ks={faceKs} size={32} you={people.includes(YOU)} ring="#15161B" />
            <View>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800' }}>
                {status.filled} of {status.total} roles
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.72)', fontSize: 13, marginTop: 2 }}>{plan.slots.map((s) => s.role).join(' · ')}</Text>
            </View>
          </View>
        </View>

        <Say size={25} palette={night} style={{ marginTop: 18, marginHorizontal: 4 }}>
          It’s happening. {owner.face ? <Face k={owner.face} /> : null}
          <B>{plan.ownerId === YOU ? 'Your plan' : `${owner.name}’s ${meta.short.toLowerCase()}`}</B> has its crew. It starts <Cal month={MONTHS[new Date(from).getUTCMonth()]} day={dayNum(from)} />
          <B>{fmtWeekday(from)}.</B>
        </Say>
      </View>

      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.grab} />
        <Steps at={1} palette={light} style={{ marginTop: 4, marginBottom: 6 }} />
        <Row
          left={
            <View style={styles.cal}>
              <Text style={styles.calTop}>{fmtWeekday(from).slice(0, 3).toUpperCase()}</Text>
              <Text style={styles.calDay}>{dayNum(from)}</Text>
            </View>
          }
          title={fmtLongDate(from)}
          sub={`Until ${fmtShortDate(plan.span.to)}`}
          pill={daysFromNow(from) <= 1 ? 'Tomorrow' : `In ${daysFromNow(from)} days`}
        />
        <Row left={<IconBox name="pin" />} title={meta.place} sub={plan.area} right={meta.distance} />
        <Row left={<IconBox name="swap" />} title="Cash or a swap" sub="Nothing is taken until the handover" right={money(plan.pay.priceMinor)} />
        <View style={{ marginTop: 12 }}>
          <Btn label="Open the crew room" palette={light} onPress={() => router.replace({ pathname: '/room/[id]', params: { id } })} />
        </View>
        <Text style={styles.fine}>Money sits with a payment partner, never with Enough.</Text>
      </View>
      <Header lead="back" back={meta.short} title="It’s happening" still />
    </View>
  );
}

export default function Happening() {
  const { crew } = useLocalSearchParams<{ crew?: string }>();
  return crew ? <CrewHappening id={String(crew)} /> : <JoinHappening />;
}

function JoinHappening() {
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
  const mySlot = s.alloc.get(YOU);
  const others = agg.pledges.filter((p) => p.status === 'active' && p.participantId !== YOU && faceFor(p.name));
  const hostChip = meta.hostFace ? <Face k={meta.hostFace} /> : <Pic k={meta.hostPhoto} />;

  // Not happening yet: say what is missing and send them to the plan.
  if (!s.ready || !mySlot) {
    const short = Math.max(0, s.minimum - s.matched);
    return (
      <View style={{ flex: 1, backgroundColor: night.cv }}>
        <View style={{ paddingTop: top, paddingHorizontal: 20 }}>
          <Say size={30} palette={night}>
            <Stack ks={others.slice(0, 3).map((p) => p.name!.toLowerCase())} />
            <B>{s.matched} of {s.minimum}</B> are in. {hostChip}
            <B>{meta.host}</B> needs <B>{word(short)} more</B> to say yes.
          </Say>
          <Text style={{ color: night.mu, fontSize: 15, marginTop: 16 }}>Nothing has happened yet. Your terms could be the last place.</Text>
        </View>
        <View style={[styles.dockDark, { paddingBottom: insets.bottom + 14 }]}>
          <Btn label="Open the plan" palette={night} onPress={() => router.replace({ pathname: '/plan/[slug]', params: { slug } })} />
        </View>
        <Header lead="back" back={slug === 'veg-box-our-street' ? 'Veg box' : 'Trims'} title="It’s happening" still />
      </View>
    );
  }

  const w = winById(agg, slotById(agg, mySlot).windowId);
  const days = daysFromNow(w.startsAt);
  const when = days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`;
  const month = MONTHS[new Date(w.startsAt).getUTCMonth()];

  const confirm = () => {
    if (reservation || store.confirm(slug)) router.replace({ pathname: '/place', params: { slug } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: night.cv }}>
      <View style={{ paddingTop: top, paddingHorizontal: 16 }}>
        <View style={styles.hcard}>
          <Image source={photos[meta.hostPhoto]} style={StyleSheet.absoluteFill} contentFit="cover" />
          <LinearGradient
            colors={['rgba(8,9,12,0.25)', 'rgba(8,9,12,0)', 'rgba(8,9,12,0.15)', 'rgba(8,9,12,0.9)']}
            locations={[0, 0.34, 0.55, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.hpill}>
            <View style={styles.hdot} />
            <Text style={{ color: '#A6EBC6', fontSize: 13, fontWeight: '700' }}>Enough matched</Text>
          </View>
          <View style={styles.hfoot}>
            <Faces ks={others.slice(0, 7).map((p) => p.name!.toLowerCase())} size={32} you ring="#15161B" />
            <View>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800' }}>
                {s.matched} of {s.minimum} in
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.72)', fontSize: 13, marginTop: 2 }}>All {meta.host === 'Kemi' ? 'Kemi needs' : 'the farm needs'}</Text>
            </View>
          </View>
        </View>

        <Say size={25} palette={night} style={{ marginTop: 18, marginHorizontal: 4 }}>
          It’s happening. {hostChip}
          <B>{meta.host}</B> {meta.verb} on <Cal month={month} day={dayNum(w.startsAt)} />
          <B>{fmtWeekday(w.startsAt)}.</B> {P.kind === 'group' ? 'Your pickup is ' : 'You’re in at '}
          <Tile icon="clock" />
          <B>{P.kind === 'group' ? winLong(agg, w) : fmtTime(w.startsAt)}.</B>
        </Say>
      </View>

      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.grab} />
        <Row
          left={
            <View style={styles.cal}>
              <Text style={styles.calTop}>{fmtWeekday(w.startsAt).slice(0, 3).toUpperCase()}</Text>
              <Text style={styles.calDay}>{dayNum(w.startsAt)}</Text>
            </View>
          }
          title={fmtLongDate(w.startsAt)}
          sub={winLong(agg, w)}
          pill={when}
        />
        <Row left={<IconBox name="pin" />} title={P.providerName} sub={P.where} right={meta.distance} />
        <Row left={<IconBox name="gbp" />} title={meta.pay} sub="Nothing is taken now" right={money(agg.offer!.priceMinor)} />
        <View style={{ marginTop: 12 }}>
          <Btn label={reservation ? 'See your place' : 'Confirm my place'} palette={light} onPress={confirm} />
        </View>
        <Text style={styles.fine}>Confirm by {fmtShortDate(agg.offer!.closesAt)}, 6 pm</Text>
      </View>

      <Header lead="back" back={slug === 'veg-box-our-street' ? 'Veg box' : 'Trims'} title="It’s happening" still />
    </View>
  );
}

const styles = StyleSheet.create({
  hcard: {
    height: 222,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  hpill: {
    position: 'absolute',
    top: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 30,
    paddingLeft: 10,
    paddingRight: 12,
    borderRadius: 15,
    backgroundColor: 'rgba(10,30,20,0.78)',
  },
  hdot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#2DBE76', borderWidth: 0 },
  hfoot: { position: 'absolute', left: 14, right: 14, bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingHorizontal: 22,
    paddingTop: 12,
  },
  grab: { width: 38, height: 5, borderRadius: 3, backgroundColor: '#E7E5DC', alignSelf: 'center', marginBottom: 10 },
  li: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#EFEDE5' },
  ic: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#F6F5EF', alignItems: 'center', justifyContent: 'center' },
  cal: { width: 38, height: 38, borderRadius: 10, overflow: 'hidden', borderWidth: 1.5, borderColor: '#E7E5DC', backgroundColor: '#fff' },
  calTop: { backgroundColor: '#3346D5', color: '#fff', fontSize: 8.5, lineHeight: 12, fontWeight: '800', letterSpacing: 0.8, textAlign: 'center' },
  calDay: { color: '#202435', fontSize: 16, lineHeight: 23, fontWeight: '800', textAlign: 'center' },
  fine: { textAlign: 'center', fontSize: 13, color: '#62677A', marginTop: 10 },
  dockDark: { position: 'absolute', left: 20, right: 20, bottom: 0 },
});
