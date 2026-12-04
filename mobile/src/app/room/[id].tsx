import { useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, useHeaderSpace } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { Card, Faces } from '@/components/ui';
import { faces, photos } from '@/assets';
import { DEMO_NOW, dayNum, fmtShortDate, fmtWeekday } from '@/lib/demo';
import { metaFor, person, spanDays } from '@/lib/crews';
import { YOU } from '@/lib/match';
import { useCrew, useStore } from '@/lib/store';
import { useTheme } from '@/theme';

const DAY3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WAVE = [6, 12, 18, 10, 22, 14, 8, 20, 26, 16, 10, 18, 24, 12, 8, 16, 22, 14, 10, 18, 12, 6, 14, 20, 10, 8];

export default function CrewRoom() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const crew = useCrew(String(id));
  const store = useStore();
  const { c } = useTheme();
  const top = useHeaderSpace();
  const y = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  const [playing, setPlaying] = useState(false);
  if (!crew) return null;
  const { plan, room, status } = crew;
  const meta = metaFor(plan);
  const owner = person(plan.ownerId);
  const people = plan.slots.flatMap((s) => s.filledBy);
  const ks = people.filter((p) => p !== YOU).map((p) => person(p).face).filter((k): k is string => !!k);
  const days = spanDays(plan, 9);
  const first = days[0];
  const last = plan.span.to;
  const today = new Date(DEMO_NOW).toISOString();
  const ticks = (k: string, d?: boolean) => room.ticks[k] ?? !!d;
  const done = meta.checklist.filter((x) => ticks(x.id, x.done)).length;
  const confirmed = plan.stage !== 'open' && plan.stage !== 'happening';
  const between = Math.round((Date.parse(last.slice(0, 10)) - Date.parse(first.slice(0, 10))) / 864e5);
  const holder = plan.slots.find((s) => s.role === 'Holder')?.filledBy[0];

  const say = (v: 'in' | 'question' | 'no') => {
    store.room(plan.id, (r) => ({ ...r, said: v }));
    if (v === 'in' && plan.stage === 'happening') store.step(plan.id, 'confirmed');
  };

  const chip = (iso: string, label: string, on?: boolean, testID?: string) => (
    <View testID={testID} style={[styles.day, { backgroundColor: on ? c.ac : c.sf }]}>
      <Text style={{ color: on ? 'rgba(255,255,255,0.8)' : c.mu, fontSize: 12, fontWeight: '700' }}>{DAY3[new Date(iso).getUTCDay()]}</Text>
      <Text style={{ color: on ? '#fff' : c.ink, fontSize: 21, fontWeight: '800', letterSpacing: -0.6 }}>{dayNum(iso)}</Text>
      <Text style={{ color: on ? '#fff' : c.mu, fontSize: 11.5, fontWeight: '700', marginTop: 2 }}>{label}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.cv }}>
      <Animated.ScrollView testID="room-scroll" onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 230 + insets.bottom }}>
        <View style={styles.head}>
          <Faces ks={ks} size={34} you={people.includes(YOU)} ring={c.cv} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.ink, fontSize: 18, fontWeight: '800', letterSpacing: -0.4 }}>{meta.short} crew</Text>
            <Text style={{ color: c.mu, fontSize: 13.5, marginTop: 1 }}>
              {status.filled} of {status.total} roles · {status.happening ? 'formed today' : 'still forming'}
            </Text>
          </View>
        </View>

        {/* day chips timeline */}
        <View style={styles.line}>
          {chip(today, 'Today')}
          {chip(first, 'Drop-off', true)}
          <View style={styles.gap}>
            <View style={[styles.dash, { borderColor: c.fa }]} />
            <Text style={{ color: c.mu, fontSize: 12, textAlign: 'center' }}>
              {between} days{holder === YOU ? ' in your garage' : ''}
            </Text>
          </View>
          {chip(last, 'Collection')}
        </View>

        <Text style={{ color: c.fa, fontSize: 12.5, textAlign: 'center', marginTop: 18 }}>{owner.name} started the crew · 09:12</Text>

        {/* a message and a voice note from the organiser */}
        <View style={styles.msgRow}>
          {owner.face ? <Image source={faces[owner.face]} style={styles.av} /> : <View style={styles.av} />}
          <View style={[styles.bubble, { backgroundColor: c.sf }]}>
            {meta.note.photo ? <Image source={photos[meta.note.photo]} style={styles.notePhoto} contentFit="cover" /> : null}
            <Text style={{ color: c.ink, fontSize: 15.5, lineHeight: 21 }}>{meta.note.text}</Text>
            <Text style={{ color: c.fa, fontSize: 12, marginTop: 4 }}>09:14</Text>
          </View>
        </View>
        <View style={styles.msgRow}>
          {owner.face ? <Image source={faces[owner.face]} style={styles.av} /> : <View style={styles.av} />}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={playing ? 'Pause voice note' : 'Play voice note'}
            onPress={() => setPlaying(!playing)}
            style={[styles.voice, { backgroundColor: c.sf }]}
          >
            <View style={[styles.play, { backgroundColor: c.ac }]}>
              <Icon name={playing ? 'minus' : 'play'} size={16} color="#fff" />
            </View>
            <View style={styles.wave}>
              {WAVE.map((h, i) => (
                <View key={i} style={{ width: 3, height: h, borderRadius: 2, backgroundColor: playing && i < 11 ? c.ac : c.fa }} />
              ))}
            </View>
            <Text style={{ color: c.mu, fontSize: 13, fontWeight: '700' }}>0:{String(meta.note.secs).padStart(2, '0')}</Text>
          </Pressable>
        </View>

        {/* checklist you can tick */}
        <Card style={{ marginTop: 16, paddingVertical: 6 }}>
          <View style={styles.listHead}>
            <Text style={{ color: c.ink, fontSize: 16, fontWeight: '800' }}>Before {fmtWeekday(first)}</Text>
            <Text style={{ color: c.mu, fontSize: 13 }}>
              {done} of {meta.checklist.length} done
            </Text>
          </View>
          {meta.checklist.map((x) => {
            const on = ticks(x.id, x.done);
            const who = person(x.who);
            return (
              <Pressable
                key={x.id}
                testID={`tick-${x.id}`}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => store.room(plan.id, (r) => ({ ...r, ticks: { ...r.ticks, [x.id]: !on } }))}
                style={[styles.item, { borderTopColor: c.ln }]}
              >
                <View style={[styles.box, { borderColor: on ? c.ac : c.fa, backgroundColor: on ? c.ac : 'transparent' }]}>
                  {on ? <Icon name="check" size={14} color="#fff" /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: on ? c.mu : c.ink, fontSize: 15.5, fontWeight: '600', textDecorationLine: on ? 'line-through' : 'none' }}>{x.label}</Text>
                  <Text style={{ color: c.mu, fontSize: 13, marginTop: 1 }}>{x.sub}</Text>
                </View>
                <View style={[styles.who, { backgroundColor: x.who === YOU ? c.ac : c.ch }]}>
                  <Text style={{ color: x.who === YOU ? '#fff' : c.ink, fontSize: 12, fontWeight: '800' }}>{x.who === YOU ? 'You' : who.name}</Text>
                </View>
              </Pressable>
            );
          })}
        </Card>

        {room.said === 'question' ? (
          <View style={[styles.mine, { backgroundColor: c.ac }]}>
            <Text style={{ color: '#fff', fontSize: 15.5 }}>Quick question before I lock in: can the boxes come after 10?</Text>
            <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4 }}>Sent · waiting for {owner.name}</Text>
          </View>
        ) : null}
        {confirmed ? (
          <View style={[styles.mine, { backgroundColor: c.ac }]}>
            <Text style={{ color: '#fff', fontSize: 15.5 }}>I’m in. I’ll clear the corner on Friday.</Text>
            <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4 }}>Read</Text>
          </View>
        ) : null}
      </Animated.ScrollView>

      {/* decision bar */}
      <View style={[styles.bar, { paddingBottom: insets.bottom + 14 }]}>
        {confirmed ? (
          <>
            <Text style={styles.barT}>You’re locked in.</Text>
            <Text style={styles.barS}>Next: book the drop-off and check what is inside.</Text>
            <View style={styles.dec}>
              <Dec label="Book the handover" primary onPress={() => router.push({ pathname: '/handover/[id]', params: { id: plan.id } })} />
            </View>
          </>
        ) : room.said === 'no' ? (
          <>
            <Text style={styles.barT}>You said no.</Text>
            <Text style={styles.barS}>No problem. {owner.name} can ask the next {holder === YOU ? 'Holder' : 'neighbour'} who fits.</Text>
            <View style={styles.dec}>
              <Dec label="I’m in after all" onPress={() => say('in')} primary />
            </View>
          </>
        ) : (
          <>
            <Text style={styles.barT}>Ready to lock it in?</Text>
            <Text style={styles.barS}>
              {status.happening ? 'Nobody is charged until all three of you agree.' : `It locks once every role is in. ${fmtShortDate(plan.deadline)} is the last day.`}
            </Text>
            <View style={styles.dec}>
              <Dec label="No" icon="close" onPress={() => say('no')} />
              <Dec label="Ask" icon="chat" onPress={() => say('question')} />
              <Dec label="I’m in" icon="check" onPress={() => say('in')} primary disabled={!status.happening} />
            </View>
          </>
        )}
      </View>
      <Header lead="back" back="Crew" title={`${meta.short} crew`} titleAt={50} scrollY={y} />
    </View>
  );
}

function Dec({ label, icon, onPress, primary, disabled }: { label: string; icon?: 'close' | 'chat' | 'check'; onPress: () => void; primary?: boolean; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.decBtn,
        primary ? { flex: 1.4, backgroundColor: '#fff' } : { flex: 1, backgroundColor: 'rgba(255,255,255,0.14)' },
        disabled && { opacity: 0.5 },
        pressed && { opacity: 0.85 },
      ]}
    >
      {icon ? <Icon name={icon} size={17} color={primary ? '#3346D5' : '#fff'} /> : null}
      <Text style={{ color: primary ? '#3346D5' : '#fff', fontSize: 15.5, fontWeight: '800' }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 20 },
  day: { width: 66, alignItems: 'center', borderRadius: 20, paddingVertical: 10 },
  gap: { flex: 1, alignItems: 'stretch', gap: 6 },
  dash: { borderTopWidth: 1.5, borderStyle: 'dashed' },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 12 },
  av: { width: 30, height: 30, borderRadius: 15 },
  bubble: { flex: 1, borderRadius: 22, borderBottomLeftRadius: 6, padding: 14 },
  notePhoto: { height: 130, borderRadius: 14, marginBottom: 10 },
  voice: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 22, borderBottomLeftRadius: 6, padding: 10, paddingRight: 14 },
  play: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  wave: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 28 },
  listHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: 1 },
  box: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  who: { borderRadius: 9, paddingHorizontal: 9, paddingVertical: 5 },
  mine: { alignSelf: 'flex-end', maxWidth: '82%', borderRadius: 22, borderBottomRightRadius: 6, padding: 14, marginTop: 14 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#3346D5', borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 20, paddingTop: 18, gap: 4 },
  barT: { color: '#fff', fontSize: 19, fontWeight: '800', letterSpacing: -0.4 },
  barS: { color: 'rgba(255,255,255,0.8)', fontSize: 13.5, marginBottom: 10 },
  dec: { flexDirection: 'row', gap: 8 },
  decBtn: { height: 54, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
});
