import { useRef } from 'react';
import { Animated, Text, View } from 'react-native';
import { Header, useHeaderSpace } from '@/components/Header';
import { StoreCard } from '@/components/PlanCard';
import { B, Open, Say, Stack, Tile } from '@/components/Sentence';
import { TAB_SPACE } from '@/components/TabBar';
import { Eyebrow } from '@/components/ui';
import { ROLE, person, rolesFor } from '@/lib/crews';
import { YOU, planStatus } from '@/lib/match';
import { useStore } from '@/lib/store';
import { useTheme } from '@/theme';

// The Crews tab: crews you are in, then crews that need someone like you.

export default function Crews() {
  const { c } = useTheme();
  const top = useHeaderSpace();
  const y = useRef(new Animated.Value(0)).current;
  const { plans, order, me, now } = useStore();
  const crews = order.map((id) => plans[id]).filter((p) => p && p.mode === 'crew');
  const isMine = (p: (typeof crews)[number]) => p.ownerId === YOU || p.slots.some((s) => s.filledBy.includes(YOU));
  const yours = crews.filter(isMine);
  const others = crews.filter((p) => !isMine(p));
  const fits = rolesFor(me.haves);
  const needYou = others.filter((p) => planStatus(p, now).missing.some((m) => fits.has(m.role)));
  const role = needYou.length ? planStatus(needYou[0], now).missing.find((m) => fits.has(m.role))!.role : undefined;
  const people = [...new Set(crews.flatMap((p) => p.slots.flatMap((s) => s.filledBy)).filter((id) => id !== YOU && person(id).face))]
    .slice(0, 3)
    .map((id) => person(id).face!);
  const n = crews.length;

  return (
    <View style={{ flex: 1, backgroundColor: c.cv }}>
      <Animated.ScrollView
        testID="crews-scroll"
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: TAB_SPACE }}
      >
        <Text style={{ color: c.ink, fontSize: 32, fontWeight: '800', letterSpacing: -1 }}>Crews</Text>
        <Say size={24} style={{ marginTop: 12 }}>
          {people.length ? <Stack ks={people} /> : null}
          <B>{n === 1 ? '1 crew' : `${n} crews`}</B> near you.{' '}
          {role ? (
            <>
              <Open />
              <B>{needYou.length === 1 ? '1 needs' : `${needYou.length} need`}</B> <Tile icon={ROLE[role].icon} />
              <B>a {role}</B> like you.
            </>
          ) : (
            <>Every role near you is filled.</>
          )}
        </Say>

        {yours.length ? (
          <>
            <Eyebrow style={{ marginTop: 26 }}>Yours</Eyebrow>
            {yours.map((p) => (
              <StoreCard key={p.id} plan={p} />
            ))}
          </>
        ) : null}
        {others.length ? (
          <>
            <Eyebrow style={{ marginTop: 26 }}>Need someone like you</Eyebrow>
            {others.map((p) => (
              <StoreCard key={p.id} plan={p} />
            ))}
          </>
        ) : null}
      </Animated.ScrollView>
      <Header scrollY={y} lead="home" />
    </View>
  );
}
