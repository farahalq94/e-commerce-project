import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Share } from 'react-native';

import type { Unit } from '@shared/types';

import { RoleBadge } from '@/components/RoleBadge';
import { Button, Card, Notice, PageHeader, Row, Screen, Segmented, Text } from '@/components/ui';
import { exportJSON, setUnit, signOut, useAppData, useAuth, useReady } from '@/lib/store';
import { space } from '@/theme';

const UNITS: readonly Unit[] = ['kg', 'lb'];

export default function AccountScreen() {
  const { user, role } = useAuth();
  const { unit } = useAppData();
  const ready = useReady();
  const [shareFailed, setShareFailed] = useState(false);

  async function share() {
    setShareFailed(false);
    try {
      await Share.share({ title: 'Gym Tracker export', message: exportJSON() });
    } catch (e) {
      // Closing the browser's share sheet counts as an error there; it isn't one.
      if (!(e instanceof Error && e.name === 'AbortError')) setShareFailed(true);
    }
  }

  return (
    <Screen>
      <PageHeader eyebrow="You" title="Account" />

      <Card style={{ gap: space.sm }}>
        <Row>
          <Text variant="heading">{user?.email}</Text>
          <RoleBadge role={role} />
        </Row>
        <Text variant="caption">Your data syncs to your account, here and on the website.</Text>
      </Card>

      <Card style={{ gap: space.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="heading">Weight unit</Text>
          {ready && <Segmented label="Weight unit" value={unit} options={UNITS} onChange={setUnit} />}
        </Row>
        <Button variant="secondary" label="My bookings" onPress={() => router.push('/bookings')} />
        <Button variant="secondary" label="Photos" onPress={() => router.push('/photos')} />
        {role === 'admin' && (
          <Button variant="secondary" label="Admin" onPress={() => router.push('/admin')} />
        )}
        <Button
          variant="secondary"
          label="Export my data"
          disabled={!ready}
          onPress={() => void share()}
        />
        {shareFailed && (
          <Notice tone="danger">
            {Platform.OS === 'web'
              ? 'This browser can’t share. Use Export on the website instead.'
              : 'Sorry, your data couldn’t be shared. Please try again.'}
          </Notice>
        )}
      </Card>

      <Button variant="danger" label="Sign out" onPress={() => void signOut()} />
    </Screen>
  );
}
