import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { View } from 'react-native';

import { formatTime, money } from '@shared/classes';
import { startCheckout } from '@shared/payments';
import { formatDate } from '@shared/stats';
import { cartSummary } from '@shared/summary';

import { PaymentProgress } from '@/components/PaymentProgress';
import { SessionCard } from '@/components/SessionCard';
import {
  Button,
  Card,
  EmptyState,
  IconButton,
  Notice,
  Screen,
  Skeleton,
  Split,
  Text,
  TextField,
} from '@/components/ui';
import { removeFromCart, useAppData, useAuth, useReady } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { space } from '@/theme';

const plural = (n: number) => `${n} class${n === 1 ? '' : 'es'}`;

export default function CartScreen() {
  const ready = useReady();
  const { user } = useAuth();
  const { cart, bookings } = useAppData();
  const [name, setName] = useState('');
  const [email, setEmail] = useState(user?.email ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [paymentId, setPaymentId] = useState<string | null>(null);

  if (paymentId) return <PaymentProgress paymentId={paymentId} onRetry={() => setPaymentId(null)} />;

  const { lines, count, total } = cartSummary(cart, bookings);

  async function submit() {
    if (!name.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return setError('Enter your full name and a valid email.');
    }
    setBusy(true);
    setError(null);
    const res = await startCheckout(supabase, { name: name.trim(), email: email.trim(), total, from: 'app' });
    setBusy(false);
    if (!res.ok) return setError(res.reason);
    setPaymentId(res.paymentId);
    void WebBrowser.openBrowserAsync(res.url);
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
            <Button label={`Pay ${money(total)}`} busy={busy} disabled={!count} onPress={() => void submit()} />
            <Text variant="caption">You’ll pay on Tap’s secure page. Your spot is booked once the payment goes through.</Text>
          </Card>
        }
      />
    </Screen>
  );
}
