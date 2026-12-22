import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { formatTime, money } from '@shared/classes';
import { formatDate } from '@shared/stats';
import { cartSummary } from '@shared/summary';
import type { Booking } from '@shared/types';

import { SessionCard } from '@/components/SessionCard';
import {
  Button,
  Card,
  EmptyState,
  IconButton,
  Notice,
  PageHeader,
  Screen,
  Skeleton,
  Split,
  Text,
  TextField,
} from '@/components/ui';
import { checkoutCart, removeFromCart, useAppData, useAuth, useReady } from '@/lib/store';
import { space } from '@/theme';

const plural = (n: number) => `${n} class${n === 1 ? '' : 'es'}`;

export default function CartScreen() {
  const ready = useReady();
  const { user } = useAuth();
  const { cart, bookings } = useAppData();
  const [name, setName] = useState('');
  const [email, setEmail] = useState(user?.email ?? '');
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Booking[] | null>(null);

  if (confirmed) {
    const total = confirmed.reduce((n, b) => n + b.price, 0);
    return (
      <Screen underHeader>
        <PageHeader
          eyebrow="Confirmed"
          title="You’re booked!"
          description={`${plural(confirmed.length)} booked for ${confirmed[0]?.attendee.name}. Total ${money(total)}, paid at the front desk.`}>
          <Button label="View my bookings" onPress={() => router.replace('/bookings')} />
          <Button variant="secondary" label="Book more" onPress={() => router.dismissTo('/classes')} />
        </PageHeader>
      </Screen>
    );
  }

  const { lines, count, total } = cartSummary(cart, bookings);

  function submit() {
    if (!name.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return setError('Enter your full name and a valid email.');
    }
    setConfirmed(checkoutCart({ name: name.trim(), email: email.trim() }));
  }

  if (!ready || lines.length === 0) {
    return (
      <Screen underHeader>
        {ready ? (
          <EmptyState title="Your cart is empty" message="Add CrossFit, Pilates and more from the schedule.">
            <Button label="Browse classes" onPress={() => router.dismissTo('/classes')} />
          </EmptyState>
        ) : (
          <Skeleton />
        )}
      </Screen>
    );
  }

  return (
    <Screen underHeader>
      <Split
        main={
          <View style={{ gap: space.md }}>
            {lines.map(({ session: s, cls, problem }) => (
          <SessionCard
            key={s.id}
            classId={s.classId}
            details={`${formatDate(s.date)} · ${formatTime(s.time)} · ${cls.duration} min · ${s.coach}`}
            problem={problem}
            dimmed={!!problem}>
            <Text variant="metric">{money(cls.price)}</Text>
            <IconButton icon="close" label={`Remove ${cls.name} from cart`} onPress={() => removeFromCart(s.id)} />
          </SessionCard>
            ))}
          </View>
        }
        side={
          <Card style={{ gap: space.lg }}>
            <Text variant="eyebrow">{plural(count)}</Text>
            <Text variant="metricLarge">{money(total)}</Text>
            <TextField label="Full name" value={name} onChangeText={setName} autoComplete="name" />
            <TextField
              label="Email"
              value={email}
              onChangeText={setEmail}
              inputMode="email"
              autoCapitalize="none"
              autoComplete="email"
            />
            {error && <Notice tone="danger">{error}</Notice>}
            <Button label="Confirm booking" disabled={!count} onPress={submit} />
            <Text variant="caption">Pay at the front desk when you arrive.</Text>
          </Card>
        }
      />
    </Screen>
  );
}
