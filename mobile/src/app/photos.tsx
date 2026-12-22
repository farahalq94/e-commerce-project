import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';

import { PHOTO_HINT, uploadPhoto } from '@shared/photos';
import { attachPhoto, loadWorkoutLog, logDay, logDetails, type LogRow } from '@shared/workoutLog';

import { Button, Card, Grid, Notice, PageHeader, Row, Screen, Skeleton, Text } from '@/components/ui';
import { pickPhotos, readPhoto, type PickedPhoto } from '@/lib/pickPhotos';
import { supabase } from '@/lib/supabase';
import { radius, space } from '@/theme';

const FAILED = 'Sorry, this photo couldn’t be read. Please try another one.';

async function upload(photo: PickedPhoto) {
  try {
    return await uploadPhoto(supabase, photo, await readPhoto(photo));
  } catch {
    return { ok: false as const, reason: FAILED };
  }
}

export default function PhotosScreen() {
  return (
    <Screen underHeader>
      <PageHeader
        eyebrow="Gallery"
        title="Photos"
        description="Each photo gets a public link and can’t be deleted here, so only add photos you are happy to share."
      />
      <AddPhotos />
      <WorkoutLog />
    </Screen>
  );
}

interface Added {
  uri: string;
  name: string;
  url?: string;
  reason?: string;
}

function AddPhotos() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<Added[]>([]);

  async function add() {
    setBusy(true);
    setError(null);
    try {
      const photos = await pickPhotos({ multiple: true });
      const results = await Promise.all(
        photos.map(async (p): Promise<Added> => {
          const res = await upload(p);
          return { uri: p.uri, name: p.name, ...(res.ok ? { url: res.url } : { reason: res.reason }) };
        }),
      );
      setAdded((all) => [...results, ...all]);
    } catch {
      setError(FAILED);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card style={{ gap: space.md }}>
      <Button label="Choose photos" busy={busy} onPress={() => void add()} />
      <Text variant="caption">{PHOTO_HINT} each</Text>
      {error && <Notice tone="danger">{error}</Notice>}
      {added.map((a, i) => (
        <Row key={`${a.uri}-${i}`}>
          <Image source={a.uri} alt={a.name} style={{ width: 48, height: 48, borderRadius: radius.sm }} />
          <Text variant="caption" color={a.reason ? 'danger' : 'muted'} style={{ flex: 1 }}>
            {a.reason ?? 'Added.'}
          </Text>
          {a.url && (
            <Button
              variant="secondary"
              label="Copy link"
              onPress={() => void Clipboard.setStringAsync(a.url!)}
            />
          )}
        </Row>
      ))}
    </Card>
  );
}

/** The workout_log table; each row can take one photo, once. */
function WorkoutLog() {
  const [rows, setRows] = useState<LogRow[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let live = true;
    void loadWorkoutLog(supabase).then((data) => {
      if (!live) return;
      if (data) setRows(data);
      else setLoadFailed(true);
    });
    return () => {
      live = false;
    };
  }, []);

  return (
    <>
      <Text variant="title">Workout log</Text>
      {loadFailed ? (
        <Notice tone="danger">Sorry, the workout log couldn’t be loaded. Go back and try again.</Notice>
      ) : !rows ? (
        <Skeleton />
      ) : (
        <Grid wideColumns={2}>
          {rows.map((r) => (
            <LogCard
              key={r.id}
              row={r}
              onChange={(next) => setRows((all) => all?.map((x) => (x.id === next.id ? next : x)) ?? all)}
            />
          ))}
        </Grid>
      )}
    </>
  );
}

function LogCard({ row, onChange }: { row: LogRow; onChange: (r: LogRow) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function attach() {
    setBusy(true);
    setError(null);
    try {
      const [photo] = await pickPhotos();
      if (!photo) return;
      const uploaded = await upload(photo);
      if (!uploaded.ok) return setError(uploaded.reason);
      const saved = await attachPhoto(supabase, row.id, uploaded.url);
      if (saved.ok) onChange(saved.row);
      else setError(saved.reason);
    } catch {
      setError(FAILED);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card style={{ gap: space.sm }}>
      {row.photo_url && (
        <Image
          source={row.photo_url}
          alt={`${row.exercise} on ${logDay(row.workout_date)}`}
          contentFit="cover"
          style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md }}
        />
      )}
      <Text variant="heading">{row.exercise}</Text>
      <Text variant="caption">{logDetails(row)}</Text>
      {!row.photo_url && (
        <Button variant="secondary" label="Add a photo" busy={busy} onPress={() => void attach()} />
      )}
      {error && <Notice tone="danger">{error}</Notice>}
    </Card>
  );
}
