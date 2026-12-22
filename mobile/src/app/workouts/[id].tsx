import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { fmtNum, isLogged, previousSets, workoutSetCount, workoutVolume } from '@shared/stats';
import type { Workout, WorkoutExercise } from '@shared/types';
import { addExercise, editExercise, exerciseSuggestions, removeExercise } from '@shared/workoutEdits';

import { AddExercise } from '@/components/AddExercise';
import { DateStepper } from '@/components/DateStepper';
import { ExerciseCard } from '@/components/ExerciseCard';
import { RestControls, WorkoutTimer } from '@/components/Timers';
import { Button, EmptyState, Grid, Row, Screen, Skeleton, StatTile, TextField } from '@/components/ui';
import { confirm } from '@/lib/dialog';
import {
  deleteWorkout,
  pauseWorkoutTimer,
  startRest,
  updateWorkout,
  useAppData,
  useReady,
} from '@/lib/store';

const goHome = () => router.dismissTo('/');

export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { workouts, unit } = useAppData();
  const ready = useReady();
  const suggestions = useMemo(() => exerciseSuggestions(workouts), [workouts]);
  const workout = workouts.find((w) => w.id === id);

  if (!workout) {
    return (
      <Screen underHeader>
        {ready ? (
          <EmptyState
            title="Workout not found"
            message="It may have been deleted, or it belongs to another account.">
            <Button variant="secondary" label="Back to workouts" onPress={goHome} />
          </EmptyState>
        ) : (
          <Skeleton />
        )}
      </Screen>
    );
  }

  const update = (fn: (w: Workout) => Workout) => updateWorkout(id, fn);

  async function removeOne(ex: WorkoutExercise) {
    const ok =
      !ex.sets.some(isLogged) ||
      (await confirm({
        title: `Remove ${ex.name}?`,
        message: 'Its sets are removed from this workout too.',
        confirmLabel: 'Remove',
        destructive: true,
      }));
    if (ok) update((w) => removeExercise(w, ex.id));
  }

  async function removeWorkout() {
    const ok = await confirm({
      title: 'Delete this workout?',
      message: 'This can’t be undone.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    goHome();
    deleteWorkout(id);
  }

  return (
    <Screen underHeader>
      <TextField
        label="Workout name"
        value={workout.name}
        onChangeText={(name) => update((w) => ({ ...w, name }))}
      />
      <Row>
        <DateStepper value={workout.date} onChange={(date) => update((w) => ({ ...w, date }))} />
        <WorkoutTimer workout={workout} />
        <RestControls />
      </Row>
      <Grid columns={3} wideColumns={3}>
        <StatTile label="Moves" value={String(workout.exercises.length)} />
        <StatTile label="Sets" value={String(workoutSetCount(workout))} />
        <StatTile label={`Vol · ${unit}`} value={fmtNum(Math.round(workoutVolume(workout)))} />
      </Grid>

      {workout.exercises.map((ex) => (
        <ExerciseCard
          key={ex.id}
          exercise={ex}
          unit={unit}
          previous={previousSets(workouts, workout, ex.name)}
          onChange={(fn) => update((w) => editExercise(w, ex.id, fn))}
          onSetDone={() => startRest()}
          onRemove={() => void removeOne(ex)}
        />
      ))}
      <AddExercise suggestions={suggestions} onAdd={(name) => update((w) => addExercise(w, name))} />

      <TextField
        label="Notes"
        placeholder="How did it feel? Anything to remember next time?"
        multiline
        value={workout.notes}
        onChangeText={(notes) => update((w) => ({ ...w, notes }))}
      />
      <Row style={{ justifyContent: 'space-between' }}>
        <Button variant="danger" label="Delete workout" onPress={() => void removeWorkout()} />
        <Button
          label="Finish"
          onPress={() => {
            pauseWorkoutTimer(id);
            goHome();
          }}
        />
      </Row>
    </Screen>
  );
}
