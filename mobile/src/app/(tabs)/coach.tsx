import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import {
  applyRoutineDay,
  DAYS_PER_WEEK,
  DEFAULT_REQUEST,
  EQUIPMENT,
  FOCUS_MAX,
  GOALS,
  LEVELS,
  NOTES_MAX,
  parseRoutine,
  requestRoutine,
  ROUTINE_KEY,
  SESSION_MINUTES,
  type Routine,
  type RoutineDay,
  type RoutineRequest,
} from '@shared/coach';

import { RoutineView } from '@/components/Routine';
import { Button, Card, Grid, Notice, PageHeader, Screen, Select, Text, TextField } from '@/components/ui';
import { createWorkout, updateWorkout, useReady } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { space } from '@/theme';

const DAY_OPTIONS = DAYS_PER_WEEK.map((n) => [n, String(n)] as const);
const MINUTE_OPTIONS = SESSION_MINUTES.map((n) => [n, `${n} min`] as const);

export default function CoachScreen() {
  const ready = useReady();
  const [request, setRequest] = useState(DEFAULT_REQUEST);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [routine, setRoutine] = useState<Routine | null>(null);
  const change = (patch: Partial<RoutineRequest>) => setRequest((r) => ({ ...r, ...patch }));

  useEffect(() => {
    // Keep a routine made while the saved one was still being read.
    AsyncStorage.getItem(ROUTINE_KEY).then(
      (raw) => setRoutine((current) => current ?? parseRoutine(raw)),
      () => {},
    );
  }, []);

  async function generate() {
    setBusy(true);
    setError(null);
    const res = await requestRoutine(supabase, request);
    setBusy(false);
    if (!res.ok) return setError(res.reason);
    setRoutine(res.routine);
    AsyncStorage.setItem(ROUTINE_KEY, JSON.stringify(res.routine)).catch(() => {});
  }

  function startDay(day: RoutineDay) {
    const { id } = createWorkout();
    updateWorkout(id, (w) => applyRoutineDay(w, day, routine?.title ?? ''));
    router.push(`/workouts/${id}`);
  }

  return (
    <Screen>
      <PageHeader
        eyebrow="Personal coaching"
        title="AI"
        emphasis="coach"
        description="Say what you want, and the coach writes a weekly routine. Then start any day as a workout."
      />
      <Card style={{ gap: space.lg }}>
        <Grid wideColumns={2}>
          <Select label="Goal" value={request.goal} options={GOALS} onChange={(goal) => change({ goal })} />
          <Select label="Level" value={request.level} options={LEVELS} onChange={(level) => change({ level })} />
          <Select
            label="Days per week"
            value={request.days}
            options={DAY_OPTIONS}
            onChange={(days) => change({ days })}
          />
          <Select
            label="Minutes per session"
            value={request.minutes}
            options={MINUTE_OPTIONS}
            onChange={(minutes) => change({ minutes })}
          />
        </Grid>
        <Select
          label="Equipment"
          value={request.equipment}
          options={EQUIPMENT}
          onChange={(equipment) => change({ equipment })}
        />
        <TextField
          label="Focus (optional)"
          placeholder="e.g. glutes and back"
          maxLength={FOCUS_MAX}
          value={request.focus}
          onChangeText={(focus) => change({ focus })}
        />
        <TextField
          label="Anything to know? (optional)"
          placeholder="e.g. sore left knee, no jumping"
          maxLength={NOTES_MAX}
          multiline
          value={request.notes}
          onChangeText={(notes) => change({ notes })}
        />
        {error && <Notice tone="danger">{error}</Notice>}
        <Button
          label={busy ? 'Writing your routine…' : routine ? 'Make a new routine' : 'Make my routine'}
          busy={busy}
          disabled={!ready}
          onPress={() => void generate()}
        />
        {busy && <Text variant="caption">This usually takes 10–30 seconds.</Text>}
      </Card>
      {routine && <RoutineView routine={routine} onStart={startDay} />}
    </Screen>
  );
}
