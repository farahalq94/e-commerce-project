import { Pressable, View } from 'react-native';

import { fmtNum, fmtSet } from '@shared/stats';
import type { Unit, WorkoutExercise, WorkoutSet } from '@shared/types';
import { addSet, removeSet, setSetDone, setSetValue } from '@shared/workoutEdits';

import { createStyles, fonts, radius, space } from '@/theme';

import { Button, Card, Icon, IconButton, Input, NumberField, Text } from './ui';

type Edit = (fn: (e: WorkoutExercise) => WorkoutExercise) => void;

/** One exercise in a workout: its sets, and what was lifted last time. */
export function ExerciseCard({
  exercise,
  unit,
  previous,
  onChange,
  onSetDone,
  onRemove,
}: {
  exercise: WorkoutExercise;
  unit: Unit;
  previous: WorkoutSet[] | null;
  onChange: Edit;
  onSetDone: () => void;
  onRemove: () => void;
}) {
  const styles = useStyles();
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Input
          aria-label="Exercise name"
          value={exercise.name}
          onChangeText={(name) => onChange((e) => ({ ...e, name }))}
          style={styles.name}
        />
        <IconButton icon="close" label={`Remove ${exercise.name}`} onPress={onRemove} />
      </View>

      <View style={styles.row}>
        <Text variant="caption" style={styles.index}>
          Set
        </Text>
        <Text variant="caption" style={styles.previous}>
          Previous
        </Text>
        <Text variant="caption" style={[styles.number, styles.center]}>
          {unit}
        </Text>
        <Text variant="caption" style={[styles.number, styles.center]}>
          Reps
        </Text>
        <View style={styles.actions} />
      </View>

      {exercise.sets.map((set, i) => (
        <SetRow
          key={set.id}
          set={set}
          number={i + 1}
          unit={unit}
          previous={previous?.[i]}
          onChange={onChange}
          onSetDone={onSetDone}
        />
      ))}

      <Button variant="secondary" icon="add" label="Add set" onPress={() => onChange(addSet)} />
    </Card>
  );
}

function SetRow({
  set,
  number,
  unit,
  previous,
  onChange,
  onSetDone,
}: {
  set: WorkoutSet;
  number: number;
  unit: Unit;
  previous: WorkoutSet | undefined;
  onChange: Edit;
  onSetDone: () => void;
}) {
  const styles = useStyles();

  /** Ticks a set off (filling blanks from last time) and starts the rest timer. */
  function toggleDone() {
    onChange((e) => setSetDone(e, set.id, !set.done, previous));
    if (!set.done) onSetDone();
  }

  return (
    <View style={[styles.row, styles.set, set.done && styles.setDone]}>
      <Text variant="strong" color="muted" style={styles.index}>
        {number}
      </Text>
      <Text variant="caption" numberOfLines={1} style={styles.previous}>
        {previous ? fmtSet(previous, unit) : '—'}
      </Text>
      <NumberField
        decimal
        aria-label={`Set ${number} weight (${unit})`}
        value={set.weight}
        onValueChange={(v) => onChange((e) => setSetValue(e, set.id, 'weight', v))}
        placeholder={previous?.weight != null ? fmtNum(previous.weight) : '0'}
        style={styles.number}
      />
      <NumberField
        aria-label={`Set ${number} reps`}
        value={set.reps}
        onValueChange={(v) => onChange((e) => setSetValue(e, set.id, 'reps', v))}
        placeholder={previous?.reps != null ? String(previous.reps) : '0'}
        style={styles.number}
      />
      <View style={styles.actions}>
        <Pressable
          role="checkbox"
          aria-checked={set.done}
          aria-label={`Set ${number} done`}
          hitSlop={4}
          onPress={toggleDone}
          style={[styles.tick, set.done && styles.tickOn]}>
          <Icon name="check" size={18} color={set.done ? 'accentFg' : 'muted'} />
        </Pressable>
        <IconButton
          icon="close"
          label={`Delete set ${number}`}
          onPress={() => onChange((e) => removeSet(e, set.id))}
        />
      </View>
    </View>
  );
}

const useStyles = createStyles((c) => ({
  card: { gap: space.sm, paddingHorizontal: space.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: {
    flex: 1,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
    paddingHorizontal: space.sm,
    fontFamily: fonts.semibold,
    fontSize: 17,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.xs },
  set: { borderRadius: radius.md, paddingVertical: space.xs },
  setDone: { backgroundColor: c.accentSoft },
  index: { width: 24, textAlign: 'center' },
  previous: { flex: 1, minWidth: 0 },
  number: { width: 62 },
  center: { textAlign: 'center' },
  actions: { width: 72, flexDirection: 'row', alignItems: 'center' },
  tick: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: c.line,
  },
  tickOn: { borderColor: c.accent, backgroundColor: c.accent },
}));
