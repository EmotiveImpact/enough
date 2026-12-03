import { useRef } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Header, useHeaderSpace } from '@/components/Header';
import { B, Open, Pic, Say, Stack, Tile } from '@/components/Sentence';
import { Card, Eyebrow, Faces, Segs, Tag } from '@/components/ui';
import { faceFor, photos } from '@/assets';
import { IDEAS, META, fmtShortDate, money, word } from '@/lib/demo';
import { YOU } from '@/lib/match';
import { usePlan } from '@/lib/store';
import { useTheme } from '@/theme';

const TRIMS = 'sunday-trims-brixton';
const VEG = 'veg-box-our-street';

type PlanView = NonNullable<ReturnType<typeof usePlan>>;

function facesOf(p: PlanView, max: number) {
  return p.agg.pledges
    .filter((x) => x.status === 'active' && x.participantId !== YOU && faceFor(x.name))
    .slice(0, max)
    .map((x) => x.name!.toLowerCase());
}

const shortOf = (p: PlanView) => Math.max(0, p.saved.minimum - p.saved.matched);

function PlanCard({ p, slug, title, line1, line2, foot }: { p: PlanView; slug: string; title: string; line1: string; line2: string; foot: string }) {
  const { c } = useTheme();
  const s = p.saved;
  const short = shortOf(p);
  const shown = facesOf(p, s.minimum > 12 ? 5 : 7);
  const more = s.interested - shown.length - (p.mine ? 1 : 0);
  const tag = p.reservation ? 'You’re confirmed' : s.ready ? 'Enough match' : `Needs ${word(short)} more`;
  return (
    <Pressable onPress={() => router.push({ pathname: '/plan/[slug]', params: { slug } })} style={({ pressed }) => pressed && { opacity: 0.9 }}>
      <Card style={{ marginTop: 12 }}>
        <View style={styles.top}>
          <Image source={photos[META[slug].thumb]} style={styles.thumb} contentFit="cover" />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.tt, { color: c.ink }]}>{title}</Text>
            <Text numberOfLines={1} style={[styles.pl, { color: c.mu }]}>{line1}</Text>
            <Text numberOfLines={1} style={[styles.pl, { color: c.mu }]}>{line2}</Text>
          </View>
          <View style={[styles.price, { backgroundColor: c.cv }]}>
            <Text style={{ color: c.ink, fontSize: 15, fontWeight: '700' }}>{money(p.agg.offer!.priceMinor)}</Text>
          </View>
        </View>
        <View style={styles.mid}>
          <Faces ks={shown} more={more > 0 ? more : undefined} you={!!p.mine} />
          <Tag ok={s.ready || !!p.reservation}>{tag}</Tag>
        </View>
        <Segs total={s.minimum} on={Math.min(s.matched, s.minimum)} ok={s.ready} />
        <View style={styles.foot}>
          <Text style={{ color: c.mu, fontSize: 14 }}>
            <Text style={{ color: c.ink, fontWeight: '700' }}>
              {s.matched} of {s.minimum}
            </Text>{' '}
            matched
          </Text>
          <Text style={{ color: c.mu, fontSize: 14 }}>{foot}</Text>
        </View>
      </Card>
    </Pressable>
  );
}

function IdeaCard({ idea }: { idea: (typeof IDEAS)[number] }) {
  const { c } = useTheme();
  const ok = idea.n >= idea.m;
  return (
    <Card style={{ width: 286, padding: 10, paddingBottom: 16 }}>
      <View style={{ height: 150, borderRadius: 20, overflow: 'hidden' }}>
        <Image source={photos[idea.photo]} style={{ flex: 1 }} contentFit="cover" />
        <View style={[styles.price, styles.priceOnPhoto]}>
          <Text style={{ color: '#202435', fontSize: 15, fontWeight: '700' }}>{idea.price}</Text>
        </View>
      </View>
      <View style={{ paddingHorizontal: 8, paddingTop: 14 }}>
        <Text style={[styles.tt, { color: c.ink, fontSize: 17 }]}>{idea.title}</Text>
        <Text style={[styles.pl, { color: c.mu }]}>{idea.place}</Text>
        <Say size={20} style={{ marginTop: 12, minHeight: 81 }}>
          I’m in for <Pic k={idea.photo} />
          <B>{idea.item}</B> at <Tile icon="clock" />
          <B>{idea.when}</B> for up to <Tile icon="gbp" />
          <B>{idea.budget}</B>.
        </Say>
        <View style={styles.mid}>
          <Faces ks={idea.faces} size={28} more={idea.n - idea.faces.length} />
          <Tag ok={ok}>{ok ? 'Enough match' : `Needs ${word(idea.m - idea.n)} more`}</Tag>
        </View>
        <Segs total={idea.m} on={idea.n} ok={ok} />
      </View>
    </Card>
  );
}

export default function Home() {
  const { c } = useTheme();
  const top = useHeaderSpace();
  const y = useRef(new Animated.Value(0)).current;
  const trims = usePlan(TRIMS);
  const veg = usePlan(VEG);
  if (!trims || !veg) return null;

  const st = shortOf(trims);
  const sv = shortOf(veg);
  const people = trims.saved.interested + veg.saved.interested;
  const firstTrim = trims.agg.windows[0];
  const vegDay = veg.agg.windows.find((w) => w.id === 'w-sat') ?? veg.agg.windows[0];

  return (
    <View style={{ flex: 1, backgroundColor: c.cv }}>
      <Animated.ScrollView
        testID="home-scroll"
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: top, paddingBottom: 48 }}
      >
        <View style={{ paddingHorizontal: 20 }}>
          <Say size={30}>
            <Stack ks={['ada', 'bola', 'chen']} />
            <B>{people} neighbours</B> want <Pic k="barber3" />
            <B>Sunday trims</B> and <Pic k="veg3" />
            <B>a veg box. </B>
            {st > 0 && sv > 0 ? (
              <>
                Both need <Open />
                <B>{word(Math.min(st, sv))} more.</B>
              </>
            ) : st === 0 && sv === 0 ? (
              <B>Both are happening.</B>
            ) : (
              <>
                {st === 0 ? 'Trims are on. The box needs ' : 'The box is on. Trims need '}
                <Open />
                <B>{word(Math.max(st, sv))} more.</B>
              </>
            )}
          </Say>

          <Eyebrow style={{ marginTop: 34 }}>Near you</Eyebrow>
          <PlanCard
            p={trims}
            slug={TRIMS}
            title="Sunday trims"
            line1="Kemi's Barbers, Brixton"
            line2={`${fmtShortDate(firstTrim.startsAt)} · 9 am – 1 pm`}
            foot={`${trims.agg.slots.length} appointments`}
          />
          <PlanCard
            p={veg}
            slug={VEG}
            title="A veg box"
            line1="Loughborough Farm"
            line2={`${fmtShortDate(vegDay.startsAt)} · Herne Hill`}
            foot="Herne Hill pickup"
          />
        </View>

        <Eyebrow style={{ marginTop: 30, marginBottom: 12, paddingHorizontal: 20 }}>More plans neighbours could make</Eyebrow>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
          {IDEAS.map((idea) => (
            <IdeaCard key={idea.title} idea={idea} />
          ))}
        </ScrollView>

        <View style={[styles.dash, { borderColor: c.ln }]}>
          <Text style={{ color: c.mu, fontSize: 15 }}>Propose something for your street</Text>
          <Text style={{ color: c.mu, fontSize: 13, marginTop: 2 }}>Coming in the neighbourhood pilot</Text>
        </View>
      </Animated.ScrollView>
      <Header scrollY={y} lead="mark" loc="South London" darkAt={[10, 90]} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  thumb: { width: 74, height: 74, borderRadius: 20 },
  tt: { fontSize: 19, fontWeight: '700', letterSpacing: -0.4 },
  pl: { fontSize: 14, marginTop: 4 },
  price: { alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 7 },
  priceOnPhoto: { position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(255,255,255,0.92)' },
  mid: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 16 },
  foot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  dash: { marginTop: 24, marginHorizontal: 20, borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 28, padding: 18 },
});
