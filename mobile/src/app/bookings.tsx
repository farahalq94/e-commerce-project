import { router } from 'expo-router';

import { formatTime, getClass, money } from '@shared/classes';
import { formatDate } from '@shared/stats';
import { splitBookings } from '@shared/summary';
import type { Booking } from '@shared/types';

import { SessionCard } from '@/components/SessionCard';
import { Button, EmptyState, Screen, Skeleton, Text } from '@/components/ui';
import { confirm } from '@/lib/dialog';
import { cancelBooking, useAppData, useReady } from '@/lib/store';

async function cancel(b: Booking) {
  const ok = await confirm({
    title: `Cancel your ${getClass(b.session.classId)?.name ?? 'class'} booking?`,
    confirmLabel: 'Cancel booking',
    destructive: true,
  });
  if (ok) cancelBooking(b.id);
}

const details = ({ session: s, price }: Booking) =>
  `${formatDate(s.date)} · ${formatTime(s.time)} · with ${s.coach} · ${money(price)}`;

export default function BookingsScreen() {
  const ready = useReady();
  const { bookings } = useAppData();
  const { upcoming, past } = splitBookings(bookings);

  return (
    <Screen underHeader>
      {!ready ? (
        <Skeleton />
      ) : bookings.length === 0 ? (
        <EmptyState title="No bookings yet" message="Book a CrossFit, Pilates or other class.">
          <Button label="Book a class" onPress={() => router.dismissTo('/classes')} />
        </EmptyState>
      ) : (
        <>
          <Text variant="eyebrow">Upcoming</Text>
          {upcoming.length === 0 && <Text color="muted">Nothing here.</Text>}
          {upcoming.map((b) => (
            <SessionCard key={b.id} classId={b.session.classId} details={details(b)}>
              <Button variant="danger" label="Cancel" onPress={() => void cancel(b)} />
            </SessionCard>
          ))}
          {past.length > 0 && <Text variant="eyebrow">Past</Text>}
          {past.map((b) => (
            <SessionCard key={b.id} classId={b.session.classId} details={details(b)} dimmed />
          ))}
        </>
      )}
    </Screen>
  );
}
