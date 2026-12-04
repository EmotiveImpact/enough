import { useRef } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Header, useHeaderSpace } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { PlanCard, type RoleSeat } from '@/components/PlanCard';
import { B, Open, Pic, Say, Stack, Tile } from '@/components/Sentence';
import { Card, Eyebrow, Faces, Segs, Tag } from '@/components/ui';
import { faceFor, photos } from '@/assets';
import { IDEAS, META, fmtShortDate, fmtTime, fmtWeekday, money, word } from '@/lib/demo';
import { HAVES, metaFor, payWords, person, rolesFor, spanWords } from '@/lib/crews';
import { YOU, planStatus, type Plan } from '@/lib/match';
import { usePlan, useStore } from '@/lib/store';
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

function JoinCard({ p, slug, title, line1, line2, foot }: { p: PlanView; slug: string; title: string; line1: string; line2: string; foot: string }) {
  const s = p.saved;
  const shown = facesOf(p, s.minimum > 12 ? 5 : 7);
  const more = s.interested - shown.length - (p.mine ? 1 : 0);
  return (
    <PlanCard
      thumb={META[slug].thumb}
      title={title}
      line1={line1}
      line2={line2}
      price={money(p.agg.offer!.priceMinor)}
      row={{ kind: 'faces', ks: shown, more: more > 0 ? more : undefined, you: !!p.mine }}
      filled={s.matched}
      total={s.minimum}
      ok={s.ready || !!p.reservation}
      tag={p.reservation ? 'You’re confirmed' : s.ready ? 'Enough match' : `Needs ${word(shortOf(p))} more`}
      foot={foot}
      mode="join"
      closes={`Closes ${fmtWeekday(p.agg.offer!.closesAt).slice(0, 3)} ${fmtTime(p.agg.offer!.closesAt)}`}
      onPress={() => router.push({ pathname: '/plan/[slug]', params: { slug } })}
    />
  );
}

/** A crew, or a plan you started, in the same card shell. */
function StoreCard({ plan }: { plan: Plan }) {
  const { now, me } = useStore();
  const st = planStatus(plan, now);
  const meta = metaFor(plan);
  const fits = rolesFor(me.haves);
  const owner = person(plan.ownerId);
  const youIn = plan.slots.some((s) => s.filledBy.includes(YOU));
  const missing = st.missing.map((m) => m.role);
  const fitsYou = !youIn && missing.some((r) => fits.has(r));
  const tag = st.happening ? 'It’s happening' : youIn ? 'You’re in' : `Needs a ${fitsYou ? missing.find((r) => fits.has(r)) : missing[0]}`;
  const go = () => router.push({ pathname: '/crew/[id]', params: { id: plan.id } });
  const closes = `Closes ${fmtWeekday(plan.deadline).slice(0, 3)} ${fmtTime(plan.deadline)}`;
  if (plan.mode === 'join') {
    const ids = plan.slots[0]?.filledBy ?? [];
    return (
      <PlanCard
        testID={`card-${plan.id}`}
        thumb={meta.thumb}
        title={plan.title}
        line1={plan.ownerId === YOU ? 'Started by you' : owner.full}
        line2={`${spanWords(plan)} · ${plan.area}`}
        price={money(plan.pay.priceMinor)}
        row={{ kind: 'faces', ks: [], you: ids.includes(YOU), more: ids.filter((x) => x !== YOU).length || undefined }}
        filled={st.filled}
        total={st.total}
        ok={st.happening}
        tag={st.happening ? 'Enough match' : `Needs ${word(st.total - st.filled)} more`}
        foot={ids.includes(YOU) ? 'You’re in' : 'Join plan'}
        mode="join"
        closes={closes}
        onPress={go}
      />
    );
  }
  const seats: RoleSeat[] = plan.slots.map((s) => {
    const who = s.filledBy[0];
    return { role: s.role, you: who === YOU, face: who && who !== YOU ? person(who).face : undefined, fits: !who && fits.has(s.role) };
  });
  return (
    <PlanCard
      testID={`card-${plan.id}`}
      thumb={meta.thumb}
      title={plan.title}
      line1={`${owner.name === 'You' ? 'You' : owner.full} · Connector`}
      line2={spanWords(plan)}
      price={money(plan.pay.priceMinor)}
      row={{ kind: 'roles', seats }}
      filled={st.filled}
      total={st.total}
      ok={st.happening || youIn}
      tag={tag}
      foot={fitsYou ? `Fits you · ${missing.find((r) => fits.has(r))}` : plan.pay.swap ? 'Cash or a swap' : 'Cash'}
      accent={fitsYou}
      mode="crew"
      closes={closes}
      onPress={go}
    />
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

/** The composer, folded: one sentence start per mode. */
function Starter() {
  const { c } = useTheme();
  const go = (verb: string) => router.push({ pathname: '/start', params: { verb } });
  const chip = (verb: string, label: string, sub: string, icon: 'users' | 'star' | 'home') => (
    <Pressable
      key={verb}
      accessibilityRole="button"
      onPress={() => go(verb)}
      style={({ pressed }) => [styles.verb, { backgroundColor: c.sf, borderColor: c.ln }, pressed && { opacity: 0.85 }]}
    >
      <View style={[styles.verbIc, { backgroundColor: c.so }]}>
        <Icon name={icon} size={18} color={c.aci} />
      </View>
      <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700' }}>{label}</Text>
      <Text style={{ color: c.mu, fontSize: 12.5, marginTop: 2 }}>{sub}</Text>
    </Pressable>
  );
  return (
    <View style={{ marginTop: 22 }}>
      <Eyebrow>Start something</Eyebrow>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
        {chip('want', 'I want…', 'enough join', 'users')}
        {chip('need', 'I need…', 'a crew helps', 'star')}
        {chip('got', 'I’ve got…', 'offer it', 'home')}
      </View>
    </View>
  );
}

export default function Home() {
  const { c } = useTheme();
  const top = useHeaderSpace();
  const y = useRef(new Animated.Value(0)).current;
  const { plans, order, me, now } = useStore();
  const trims = usePlan(TRIMS);
  const veg = usePlan(VEG);
  if (!trims || !veg) return null;

  const people = trims.saved.interested + veg.saved.interested;
  const firstTrim = trims.agg.windows[0];
  const vegDay = veg.agg.windows.find((w) => w.id === 'w-sat') ?? veg.agg.windows[0];
  const all = order.map((id) => plans[id]).filter(Boolean);
  const joins = all.filter((p) => p.mode === 'join');
  const crews = all.filter((p) => p.mode === 'crew');
  const toy = plans['toy-drive'];
  const toyMissing = toy ? planStatus(toy, now).missing.map((m) => m.role) : [];
  const fits = rolesFor(me.haves);
  const myThing = HAVES.find((h) => me.haves.includes(h.key));

  return (
    <View style={{ flex: 1, backgroundColor: c.cv }}>
      <Animated.ScrollView
        testID="home-scroll"
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: top, paddingBottom: 48 }}
      >
        <View style={{ paddingHorizontal: 20 }}>
          {/* one sentence for both modes */}
          <Say size={29}>
            <Stack ks={['ada', 'bola', 'chen']} />
            <B>{people} neighbours</B> want <Pic k="barber3" />
            <B>trims</B> and <Pic k="veg3" />
            <B>a veg box. </B>
            {toyMissing.length ? (
              <>
                <Pic k="c_toys" />
                <B>The toy drive</B> needs <Open />
                <B>a {toyMissing[0]}.</B>
                {fits.has(toyMissing[0]) && myThing ? (
                  <>
                    {' '}Your <Tile icon={myThing.icon} />
                    <B>{myThing.key === 'space' ? 'garage' : myThing.label.toLowerCase()} fits.</B>
                  </>
                ) : null}
              </>
            ) : (
              <>
                <Pic k="c_toys" />
                <B>The toy drive</B> has its crew.
              </>
            )}
          </Say>

          <Starter />

          <Eyebrow style={{ marginTop: 30 }}>Join · enough people, it happens</Eyebrow>
          <JoinCard
            p={trims}
            slug={TRIMS}
            title="Sunday trims"
            line1="Kemi's Barbers, Brixton"
            line2={`${fmtShortDate(firstTrim.startsAt)} · 9 am – 1 pm`}
            foot={`${trims.agg.slots.length} appointments`}
          />
          <JoinCard
            p={veg}
            slug={VEG}
            title="A veg box"
            line1="Loughborough Farm"
            line2={`${fmtShortDate(vegDay.startsAt)} · Herne Hill`}
            foot="Herne Hill pickup"
          />
          {joins.map((p) => (
            <StoreCard key={p.id} plan={p} />
          ))}

          <Eyebrow style={{ marginTop: 30 }}>Crews · every role filled, it happens</Eyebrow>
          {crews.map((p) => (
            <StoreCard key={p.id} plan={p} />
          ))}

          <Pressable accessibilityRole="button" onPress={() => router.push('/got')} style={[styles.got, { borderColor: c.ln }]}>
            <View style={[styles.gotIc, { backgroundColor: c.so }]}>
              <Icon name="home" size={20} color={c.aci} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.ink, fontSize: 16, fontWeight: '700' }}>What have you got?</Text>
              <Text style={{ color: c.mu, fontSize: 13.5, marginTop: 2 }}>A garage, a van, free days. We find crews it fits.</Text>
            </View>
            <Icon name="arrow" size={18} color={c.mu} />
          </Pressable>
        </View>

        <Eyebrow style={{ marginTop: 30, marginBottom: 12, paddingHorizontal: 20 }}>More plans neighbours could make</Eyebrow>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
          {IDEAS.map((idea) => (
            <IdeaCard key={idea.title} idea={idea} />
          ))}
        </ScrollView>
      </Animated.ScrollView>
      <Header scrollY={y} lead="menu" />
    </View>
  );
}

const styles = StyleSheet.create({
  tt: { fontSize: 19, fontWeight: '700', letterSpacing: -0.4 },
  pl: { fontSize: 14, marginTop: 4 },
  price: { alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 7 },
  priceOnPhoto: { position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(255,255,255,0.92)' },
  mid: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 16 },
  verb: { flex: 1, borderRadius: 22, borderWidth: 1, padding: 12, paddingBottom: 14 },
  verbIc: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  got: { marginTop: 16, borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 26, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  gotIc: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
