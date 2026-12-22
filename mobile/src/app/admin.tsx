import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { changeRole, loadAdminData, ROLE_LABEL, type AdminBooking, type Profile } from '@shared/admin';
import { formatTime, money } from '@shared/classes';
import { formatDate, todayISO } from '@shared/stats';
import type { Role } from '@shared/store';

import { SessionCard } from '@/components/SessionCard';
import { Card, EmptyState, Notice, Screen, Select, Skeleton, Text } from '@/components/ui';
import { confirm } from '@/lib/dialog';
import { reload, useAuth, useReady } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { space } from '@/theme';

const ROLES = (Object.keys(ROLE_LABEL) as Role[]).map((r) => [r, ROLE_LABEL[r]] as const);

export default function AdminScreen() {
  const ready = useReady();
  const { role } = useAuth();
  return (
    <Screen underHeader>
      {!ready ? (
        <Skeleton />
      ) : role === 'admin' ? (
        <AdminTools />
      ) : (
        <EmptyState title="Admins only" message="Ask an Admin if you need access." />
      )}
    </Screen>
  );
}

function AdminTools() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void loadAdminData(supabase).then((data) => {
      if (!live) return;
      if (!data) return setLoadFailed(true);
      setProfiles(data.profiles);
      setBookings(data.bookings);
    });
    return () => {
      live = false;
    };
  }, []);

  async function setRole(p: Profile, next: Role) {
    const self = p.user_id === user?.id;
    if (self && next !== 'admin') {
      const ok = await confirm({
        title: 'Remove your own Admin access?',
        message: 'You won’t be able to open this page afterwards.',
        confirmLabel: 'Remove',
        destructive: true,
      });
      if (!ok) return;
    }
    setSaving(p.user_id);
    setError(null);
    const res = await changeRole(supabase, p.user_id, next);
    setSaving(null);
    if (!res.ok) return setError(res.reason);
    if (self) return void reload();
    setProfiles((all) => all?.map((x) => (x.user_id === p.user_id ? res.profile : x)) ?? all);
  }

  if (loadFailed) {
    return <Notice tone="danger">Sorry, the admin data couldn’t be loaded. Go back and try again.</Notice>;
  }
  if (!profiles) return <Skeleton />;

  const upcoming = bookings.filter((b) => b.date >= todayISO());

  return (
    <>
      <Text variant="title">Members ({profiles.length})</Text>
      {error && <Notice tone="danger">{error}</Notice>}
      {profiles.map((p) => (
        <Card key={p.user_id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="strong" numberOfLines={1}>
              {p.email || '(no email)'}
            </Text>
            <Text variant="caption">
              {p.user_id === user?.id ? 'You · ' : ''}Joined {formatDate(p.created_at.slice(0, 10))}
            </Text>
          </View>
          <Select
            compact
            label={`Role for ${p.email}`}
            value={p.role}
            options={ROLES}
            disabled={saving === p.user_id}
            onChange={(r) => void setRole(p, r)}
          />
        </Card>
      ))}

      <Text variant="title">Upcoming class bookings ({upcoming.length})</Text>
      {upcoming.length === 0 && <Text color="muted">No upcoming bookings yet.</Text>}
      {upcoming.map((b) => (
        <SessionCard
          key={b.id}
          classId={b.class_id}
          details={`${formatDate(b.date)} · ${formatTime(b.time)} · ${b.coach}`}
          note={`${b.attendee_name} · ${b.attendee_email}`}>
          <Text variant="metric">{money(Number(b.price))}</Text>
        </SessionCard>
      ))}
    </>
  );
}
