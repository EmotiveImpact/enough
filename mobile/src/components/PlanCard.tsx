import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { faces, photos } from '@/assets';
import { fmtTime, fmtWeekday, money, word } from '@/lib/demo';
import { ROLE, metaFor, person, rolesFor, spanWords, lifeWords, priceWords } from '@/lib/crews';
import { YOU, heldFor, planStatus, qtyWords, type Plan, type Role } from '@/lib/match';
import { useStore } from '@/lib/store';
import { useTheme } from '@/theme';
import { Icon } from './Icon';
import { Card, Faces, Segs, Tag } from './ui';

// One card shell for both modes. Only the slot row changes:
//   join: a row of faces and "7 of 8 in"
//   crew: one seat per role and "2 of 3 roles"

export type RoleSeat = { role: Role; face?: string; you?: boolean; fits?: boolean };
export type SlotRow = { kind: 'faces'; ks: string[]; more?: number; you?: boolean } | { kind: 'roles'; seats: RoleSeat[] };

type Props = {
  thumb: string;
  title: string;
  line1: string;
  line2: string;
  /** "40 boxes", "3 trims each". */
  qty?: string;
  price: string;
  row: SlotRow;
  filled: number;
  total: number;
  tag: string;
  ok?: boolean;
  foot: string;
  /** Blue foot, for "Fits you · Holder". */
  accent?: boolean;
  mode: 'join' | 'crew';
  closes: string;
  onPress: () => void;
  testID?: string;
};

export function PlanCard({ thumb, title, line1, line2, qty, price, row, filled, total, tag, ok, foot, accent, mode, closes, onPress, testID }: Props) {
  const { c } = useTheme();
  return (
    <Pressable testID={testID} onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.9 }}>
      <Card style={{ marginTop: 12 }}>
        <View style={styles.badges}>
          <View style={[styles.mode, { backgroundColor: c.so }]}>
            <Icon name={mode === 'join' ? 'users' : 'swap'} size={13} color={c.aci} />
            <Text style={{ color: c.soi, fontSize: 12.5, fontWeight: '800' }}>{mode === 'join' ? 'Join' : 'Crew'}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Icon name="clock" size={13} color={c.mu} />
            <Text style={{ color: c.mu, fontSize: 12.5 }}>{closes}</Text>
          </View>
        </View>
        <View style={styles.top}>
          <Image source={photos[thumb]} style={styles.thumb} contentFit="cover" />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.tt, { color: c.ink }]} numberOfLines={3}>
              {title}
            </Text>
            <Text numberOfLines={1} style={[styles.pl, { color: c.mu }]}>
              {line1}
            </Text>
            <Text numberOfLines={1} style={[styles.pl, { color: c.mu }]}>
              {line2}
            </Text>
            {qty ? (
              <View style={styles.qty}>
                <Icon name="box" size={13} color={c.ink} />
                <Text testID="card-qty" numberOfLines={1} style={{ color: c.ink, fontSize: 13.5, fontWeight: '700', flexShrink: 1 }}>{qty}</Text>
              </View>
            ) : null}
          </View>
          <View style={[styles.price, { backgroundColor: c.cv }]}>
            <Text style={{ color: c.ink, fontSize: 15, fontWeight: '700' }}>{price}</Text>
          </View>
        </View>
        <View style={styles.mid}>
          {row.kind === 'faces' ? <Faces ks={row.ks} more={row.more} you={row.you} /> : <RoleSeats seats={row.seats} size={34} />}
          <Tag ok={ok}>{tag}</Tag>
        </View>
        <Segs total={total} on={Math.min(filled, total)} ok={ok} />
        <View style={styles.foot}>
          <Text style={{ color: c.mu, fontSize: 14 }}>
            <Text style={{ color: c.ink, fontWeight: '700' }}>
              {filled} of {total}
            </Text>{' '}
            {row.kind === 'faces' ? 'in' : 'roles'}
          </Text>
          <Text style={{ color: accent ? c.aci : c.mu, fontSize: 14, fontWeight: accent ? '700' : '400' }}>{foot}</Text>
        </View>
      </Card>
    </Pressable>
  );
}

/** One round seat per role: a face, "You", or an empty dashed seat with the role icon. */
export function RoleSeats({ seats, size = 34, labels }: { seats: RoleSeat[]; size?: number; labels?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: labels ? 10 : 6 }}>
      {seats.map((s, i) => {
        const open = !s.face && !s.you;
        return (
          <View key={s.role + i} style={{ alignItems: 'center', gap: 5 }}>
            <View
              style={[
                styles.seat,
                { width: size, height: size, borderRadius: size / 2 },
                open
                  ? { borderWidth: 2, borderStyle: 'dashed', borderColor: s.fits ? c.ac : c.fa, backgroundColor: s.fits ? c.so : 'transparent' }
                  : s.you
                    ? { backgroundColor: c.ac }
                    : null,
              ]}
            >
              {s.face ? (
                <Image source={faces[s.face]} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" />
              ) : s.you ? (
                <Text style={{ color: '#fff', fontSize: size * 0.3, fontWeight: '800' }}>You</Text>
              ) : (
                <Icon name={ROLE[s.role].icon} size={Math.round(size * 0.46)} color={s.fits ? c.aci : c.fa} />
              )}
            </View>
            {labels ? <Text style={{ color: open ? c.mu : c.ink, fontSize: 12, fontWeight: '700' }}>{s.role}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  badges: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 26, paddingHorizontal: 9, borderRadius: 9 },
  top: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  thumb: { width: 74, height: 74, borderRadius: 20 },
  tt: { fontSize: 19, fontWeight: '700', letterSpacing: -0.4 },
  pl: { fontSize: 14, marginTop: 4 },
  price: { alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 7 },
  mid: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 16 },
  foot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  qty: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  seat: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});

/** A crew, or a plan you started, in the same card shell. */
export function StoreCard({ plan }: { plan: Plan }) {
  const { now, me } = useStore();
  const st = planStatus(plan, now);
  const meta = metaFor(plan);
  const fits = rolesFor(me.haves);
  const owner = person(plan.ownerId);
  const youIn = plan.slots.some((s) => s.filledBy.includes(YOU));
  const held = !!heldFor(plan, YOU);
  const qty = qtyWords(plan.qty);
  const missing = st.missing.map((m) => m.role);
  const fitsYou = !youIn && !st.closed && missing.some((r) => fits.has(r));
  const life = lifeWords(plan, now);
  const need = st.missing.find((m) => fitsYou && fits.has(m.role)) ?? st.missing[0];
  const tag = st.happening || st.closed ? life.tag : youIn ? 'You’re in' : need ? (need.label === need.role ? `Needs a ${need.role}` : `Needs ${need.label.toLowerCase()}`) : life.tag;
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
        qty={qty}
        price={priceWords(plan)}
        row={{ kind: 'faces', ks: [], you: ids.includes(YOU), more: ids.filter((x) => x !== YOU).length || undefined }}
        filled={st.filled}
        total={st.total}
        ok={st.happening}
        tag={st.happening || st.closed ? life.tag : `Needs ${word(st.left)} more`}
        foot={plan.ownerId === YOU && st.life === 'short' ? 'Your call: go anyway?' : held ? 'A spot is held for you' : ids.includes(YOU) ? 'You’re in' : plan.verb === 'got' ? 'Offer' : plan.weekly ? 'Every week' : 'Join plan'}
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
      line1={`${owner.name === 'You' ? 'You' : owner.full} · started it`}
      line2={`${spanWords(plan)}${plan.place ? ` · ${plan.place}` : ''}`}
      qty={qty}
      price={priceWords(plan)}
      row={{ kind: 'roles', seats }}
      filled={st.filled}
      total={st.total}
      ok={st.happening || youIn}
      tag={tag}
      foot={fitsYou && need ? `Fits you · ${need.label}` : priceWords(plan)}
      accent={fitsYou}
      mode="crew"
      closes={closes}
      onPress={go}
    />
  );
}

