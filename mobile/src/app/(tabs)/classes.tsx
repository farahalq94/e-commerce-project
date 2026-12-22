import { router } from 'expo-router';
import { useState } from 'react';

import { CLASSES, formatTime, getClass, money, spotsLeft, upcomingSessions } from '@shared/classes';
import type { ClassSession } from '@shared/types';

import { DayPicker } from '@/components/DayPicker';
import { SessionCard } from '@/components/SessionCard';
import { Button, Card, Chip, EmptyState, PageHeader, Row, Screen, Skeleton, Text } from '@/components/ui';
import { addToCart, removeFromCart, useAppData, useReady } from '@/lib/store';
import { space } from '@/theme';

const withCount = (label: string, n: number) => (n ? `${label} (${n})` : label);

export default function ClassesScreen() {
  const ready = useReady();
  const { cart, bookings } = useAppData();
  const [type, setType] = useState('all');
  const [pickedDay, setPickedDay] = useState<string>();

  const sessions = upcomingSessions(7);
  const days = [...new Set(sessions.map((s) => s.date))];
  const day = pickedDay && days.includes(pickedDay) ? pickedDay : days[0];
  const visible = sessions.filter((s) => s.date === day && (type === 'all' || s.classId === type));
  const selected = getClass(type);

  return (
    <Screen>
      <PageHeader
        eyebrow="Studio schedule"
        title="Classes"
        description="Pick a class, add it to your cart, and book your spot.">
        <Button label={withCount('Cart', cart.length)} onPress={() => router.push('/cart')} />
        <Button
          variant="secondary"
          label={withCount('My bookings', bookings.length)}
          onPress={() => router.push('/bookings')}
        />
      </PageHeader>

      <Row>
        <Chip label="All classes" selected={type === 'all'} onPress={() => setType('all')} />
        {CLASSES.map((c) => (
          <Chip
            key={c.id}
            label={c.name}
            dot={c.color}
            selected={type === c.id}
            onPress={() => setType(c.id)}
          />
        ))}
      </Row>

      {selected && (
        <Card style={{ gap: space.xs }}>
          <Text variant="title">{selected.name}</Text>
          <Text variant="caption">
            {selected.duration} min · {selected.level} · {money(selected.price)} per class
          </Text>
          <Text color="muted">{selected.description}</Text>
        </Card>
      )}

      {!ready ? (
        <Skeleton />
      ) : (
        <>
          <DayPicker days={days} value={day} onChange={setPickedDay} />
          {visible.length === 0 && (
            <EmptyState title="No classes left" message="Nothing more on this day. Try another day." />
          )}
          {visible.map((s) => (
            <ScheduleRow
              key={s.id}
              session={s}
              inCart={cart.some((x) => x.id === s.id)}
              booked={bookings.some((b) => b.session.id === s.id)}
            />
          ))}
        </>
      )}
    </Screen>
  );
}

function ScheduleRow({
  session: s,
  inCart,
  booked,
}: {
  session: ClassSession;
  inCart: boolean;
  booked: boolean;
}) {
  const cls = getClass(s.classId)!;
  const time = formatTime(s.time);
  const left = spotsLeft(s, booked);
  const spots = left === 0 ? 'Full' : `${left} spot${left === 1 ? '' : 's'} left`;
  const few = left <= 3;
  return (
    <SessionCard
      classId={s.classId}
      details={`${time} · ${cls.duration} min · with ${s.coach}`}
      note={few ? undefined : spots}
      problem={few ? spots : null}>
      <Text variant="metric">{money(cls.price)}</Text>
      {booked ? (
        <Button variant="secondary" icon="check" label="Booked" onPress={() => router.push('/bookings')} />
      ) : inCart ? (
        <Button
          variant="secondary"
          label="Remove"
          accessibilityLabel={`Remove ${cls.name} at ${time} from cart`}
          onPress={() => removeFromCart(s.id)}
        />
      ) : (
        <Button
          label={left === 0 ? 'Full' : 'Add to cart'}
          accessibilityLabel={`Add ${cls.name} at ${time} to cart`}
          disabled={left === 0}
          onPress={() => addToCart(s)}
        />
      )}
    </SessionCard>
  );
}
