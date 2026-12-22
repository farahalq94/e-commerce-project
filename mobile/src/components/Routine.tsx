import { View } from 'react-native';

import { fmtRest, type Routine, type RoutineDay } from '@shared/coach';

import { createStyles, space } from '@/theme';

import { Button, Card, Text } from './ui';

/** A weekly routine written by the AI coach. */
export function RoutineView({ routine, onStart }: { routine: Routine; onStart: (d: RoutineDay) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.list}>
      <Text variant="display">{routine.title}</Text>
      <Text color="muted">{routine.summary}</Text>
      {routine.days.map((day, i) => (
        <DayCard key={i} day={day} onStart={() => onStart(day)} />
      ))}
      {routine.tips.length > 0 && (
        <Card style={styles.tips}>
          <Text variant="eyebrow">Tips</Text>
          {routine.tips.map((t, i) => (
            <Text key={i} color="muted">{`•  ${t}`}</Text>
          ))}
        </Card>
      )}
      <Text variant="caption">
        Written by AI. It isn’t medical advice: stop if something hurts, and check with a professional if
        you have an injury.
      </Text>
    </View>
  );
}

function DayCard({ day, onStart }: { day: RoutineDay; onStart: () => void }) {
  const styles = useStyles();
  return (
    <Card style={styles.day}>
      <View>
        <Text variant="title">{day.name}</Text>
        {!!day.focus && <Text variant="caption">{day.focus}</Text>}
      </View>
      {!!day.warmup && <Text variant="caption">Warm-up: {day.warmup}</Text>}
      {day.exercises.map((e, i) => (
        <View key={i} style={styles.exercise}>
          <View style={styles.name}>
            <Text variant="strong">{e.name}</Text>
            {!!e.notes && <Text variant="caption">{e.notes}</Text>}
          </View>
          <View style={styles.amount}>
            <Text variant="strong">
              {e.sets} × {e.reps}
            </Text>
            <Text variant="caption">rest {fmtRest(e.rest_seconds)}</Text>
          </View>
        </View>
      ))}
      {!!day.cooldown && <Text variant="caption">Cool-down: {day.cooldown}</Text>}
      <Button variant="secondary" label="Start this workout" onPress={onStart} />
    </Card>
  );
}

const useStyles = createStyles((c) => ({
  list: { gap: space.lg },
  tips: { gap: space.sm },
  day: { gap: space.md },
  exercise: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.lg,
    borderTopWidth: 1,
    borderTopColor: c.line,
    paddingTop: space.md,
  },
  name: { flex: 1 },
  amount: { alignItems: 'flex-end', maxWidth: '45%' },
}));
