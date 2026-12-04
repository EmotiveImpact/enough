import { useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, useHeaderSpace } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { B, Cal, Face, Say, Tile, Tok } from '@/components/Sentence';
import { Btn, Card, Steps } from '@/components/ui';
import { photos } from '@/assets';
import { dayNum, fmtShortDate, fmtWeekday } from '@/lib/demo';
import { metaFor, person, spanDays } from '@/lib/crews';
import { YOU } from '@/lib/match';
import { useCrew, useStore } from '@/lib/store';
import { useTheme } from '@/theme';

const DAY3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TIMES = ['09:00', '09:30', '10:00', '10:30', '11:00'];
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export default function Handover() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const crew = useCrew(String(id));
  const store = useStore();
  const { c } = useTheme();
  const top = useHeaderSpace();
  const y = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  const days = crew ? spanDays(crew.plan, 5) : [];
  const [day, setDay] = useState(0);
  const [time, setTime] = useState(2);
  if (!crew) return null;
  const { plan, room } = crew;
  const meta = metaFor(plan);
  const moverId = plan.slots.find((s) => s.role === 'Mover')?.filledBy[0];
  const mover = moverId && moverId !== YOU ? person(moverId) : null;
  const holderId = plan.slots.find((s) => s.role === 'Holder')?.filledBy[0];
  // shortcut: the mover's free days are made up (one day off), until people set real hours.
  const busy = 3;
  const ticked = room.photos.filter(Boolean).length;
  const ready = ticked === meta.inside.length;

  const tick = (i: number) => store.room(plan.id, (r) => ({ ...r, photos: r.photos.map((v, j) => (j === i ? !v : v)) }));
  const confirm = () => {
    store.room(plan.id, (r) => ({ ...r, handover: { day: days[day], time: TIMES[time] } }));
    store.step(plan.id, 'handover');
    router.replace({ pathname: '/vouch/[id]', params: { id: plan.id } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.cv }}>
      <Animated.ScrollView testID="handover-scroll" onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 150 + insets.bottom }}>
        <Say size={27}>
          {mover?.face ? <Face k={mover.face} /> : null}
          <B>{mover ? mover.name : 'The crew'}</B> brings <Tile icon="box" />
          <B>{meta.what}</B> to {holderId === YOU ? 'your garage' : 'the Holder'} on <Cal month={MON[new Date(days[day]).getUTCMonth()]} day={dayNum(days[day])} />
          <Tok tone="changed">{fmtWeekday(days[day])}</Tok> at <Tile icon="clock" />
          <Tok tone="changed">{TIMES[time]}</Tok>.
        </Say>
        <Card style={{ marginTop: 18 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
            <Text style={{ color: c.mu, fontSize: 12, fontWeight: '800', letterSpacing: 1 }}>WHERE YOU ARE</Text>
            <Text style={{ color: c.mu, fontSize: 12 }}>Same steps as Join</Text>
          </View>
          <Steps at={3} />
        </Card>

        <View style={styles.h}>
          <Text style={[styles.h2, { color: c.ink }]}>Day</Text>
          <Text style={{ color: c.mu, fontSize: 13 }}>{mover ? `${mover.name} is free on ${days.length - 1} of these` : 'Pick a day'}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {days.map((d, i) => {
            const off = i === busy;
            const on = i === day;
            return (
              <Pressable
                key={d}
                testID={`day-${i}`}
                accessibilityRole="button"
                accessibilityState={{ selected: on, disabled: off }}
                onPress={off ? undefined : () => setDay(i)}
                style={[styles.day, { backgroundColor: on ? c.ac : off ? 'transparent' : c.sf }, off && { borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.fa }]}
              >
                <Text style={{ color: on ? 'rgba(255,255,255,0.8)' : off ? c.fa : c.mu, fontSize: 12, fontWeight: '700' }}>{DAY3[new Date(d).getUTCDay()]}</Text>
                <Text style={{ color: on ? '#fff' : off ? c.fa : c.ink, fontSize: 21, fontWeight: '800' }}>{dayNum(d)}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.h}>
          <Text style={[styles.h2, { color: c.ink }]}>Time</Text>
          <Text style={{ color: c.mu, fontSize: 13 }}>Takes about 20 minutes</Text>
        </View>
        <Card style={{ paddingVertical: 6 }}>
          {TIMES.map((t, i) => {
            const d = Math.abs(i - time);
            const on = d === 0;
            return (
              <Pressable key={t} testID={`time-${t}`} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setTime(i)} style={[styles.time, on && { borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.ln }]}>
                <Text style={{ color: on ? c.ink : c.fa, fontSize: on ? 28 : d === 1 ? 19 : 15, fontWeight: on ? '800' : '600', letterSpacing: -0.5, opacity: d > 1 ? 0.7 : 1 }}>{t}</Text>
              </Pressable>
            );
          })}
        </Card>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <View style={[styles.sum, { backgroundColor: c.sf }]}>
            <Icon name="cal" size={15} color={c.ink} />
            <Text style={{ color: c.ink, fontSize: 14, fontWeight: '700' }}>{fmtShortDate(days[day])}</Text>
          </View>
          <View style={[styles.sum, { backgroundColor: c.sf }]}>
            <Icon name="clock" size={15} color={c.ink} />
            <Text style={{ color: c.ink, fontSize: 14, fontWeight: '700' }}>{TIMES[time]}</Text>
          </View>
        </View>

        <View style={styles.h}>
          <Text style={[styles.h2, { color: c.ink }]}>What is inside</Text>
          <Text style={{ color: ready ? c.oki : c.mu, fontSize: 13, fontWeight: ready ? '700' : '400' }}>
            {ticked} of {meta.inside.length} checked
          </Text>
        </View>
        <Text style={{ color: c.mu, fontSize: 13.5, lineHeight: 19, marginBottom: 10 }}>Open a box, take a photo, tick it. Anything that is not said stops the handover.</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {meta.inside.map((x, i) => {
            const on = room.photos[i];
            return (
              <Pressable
                key={x.label}
                testID={`inside-${i}`}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={x.label}
                onPress={() => tick(i)}
                style={[styles.ph, { borderColor: on ? c.ok : 'transparent' }]}
              >
                <Image source={photos[x.photo]} style={StyleSheet.absoluteFill} contentFit="cover" />
                <View style={[styles.phTick, { backgroundColor: on ? c.ok : 'rgba(0,0,0,0.45)' }]}>
                  <Icon name={on ? 'check' : 'camera'} size={15} color="#fff" />
                </View>
                <View style={styles.phLab}>
                  <Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '800' }} numberOfLines={1}>
                    {x.label}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </Animated.ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + 14, backgroundColor: c.cv }]}>
        <Btn
          label={ready ? `Confirm ${fmtShortDate(days[day]).slice(0, 6).trim()}, ${TIMES[time]}` : 'Check what is inside first'}
          kind={ready ? 'primary' : 'ghost'}
          onPress={ready ? confirm : undefined}
        />
      </View>
      <Header lead="back" back="Crew room" title="Handover" scrollY={y} />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 31, fontWeight: '800', letterSpacing: -1 },
  big: { width: 52, height: 52, borderRadius: 26 },
  h: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 24, marginBottom: 10 },
  h2: { fontSize: 15.5, fontWeight: '800' },
  day: { flex: 1, alignItems: 'center', borderRadius: 18, paddingVertical: 10 },
  time: { alignItems: 'center', justifyContent: 'center', height: 44 },
  sum: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 38, paddingHorizontal: 13, borderRadius: 19 },
  ph: { flex: 1, aspectRatio: 0.8, borderRadius: 20, overflow: 'hidden', borderWidth: 3 },
  phTick: { position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  phLab: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 8, backgroundColor: 'rgba(0,0,0,0.38)' },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12 },
});
