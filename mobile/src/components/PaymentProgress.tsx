import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { watchPayment } from '@shared/payments';

import { reload } from '@/lib/store';
import { supabase } from '@/lib/supabase';

import { Button, PageHeader, Screen } from './ui';

/** Shown while someone pays on Tap's page, then says how it went. */
export function PaymentProgress({ paymentId, onRetry }: { paymentId: string; onRetry: () => void }) {
  const [result, setResult] = useState<'paid' | 'failed' | 'unknown' | null>(null);

  useEffect(
    () =>
      watchPayment(supabase, paymentId, (status) => {
        setResult(status ?? 'unknown');
        if (Platform.OS === 'ios') void WebBrowser.dismissBrowser();
        if (status === 'paid') void reload();
      }),
    [paymentId],
  );

  const bookings = <Button label="View my bookings" onPress={() => router.replace('/bookings')} />;

  return (
    <Screen underHeader>
      {result === 'paid' ? (
        <PageHeader eyebrow="Payment received" title="You’re booked!" description="Your classes are paid for. See you there.">
          {bookings}
          <Button variant="secondary" label="Book more" onPress={() => router.dismissTo('/classes')} />
        </PageHeader>
      ) : result === 'failed' ? (
        <PageHeader
          eyebrow="Not paid"
          title="Payment didn’t go through"
          description="Nothing was booked. Your classes are still in your cart, so you can try again.">
          <Button label="Back to cart" onPress={onRetry} />
        </PageHeader>
      ) : result === 'unknown' ? (
        <PageHeader
          eyebrow="Payment"
          title="We couldn’t confirm it yet"
          description="If you paid, your classes will show in My bookings soon. Please check there before paying again.">
          {bookings}
        </PageHeader>
      ) : (
        <PageHeader
          eyebrow="Payment"
          title="Waiting for payment…"
          description="Finish paying on Tap’s page. This screen updates by itself.">
          <Button variant="secondary" label="Back to cart" onPress={onRetry} />
        </PageHeader>
      )}
    </Screen>
  );
}
