import { Link } from 'expo-router';
import { memo, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { fmtNum, workoutSetCount, workoutVolume } from '@shared/stats';
import type { Unit, Workout } from '@shared/types';

import { createStyles, radius, space } from '@/theme';

import { Duration } from './Timers';
import { Text } from './ui';

/** One workout in the activity list. Memoised: the list can grow long. */
export const WorkoutCard = memo(function WorkoutCard({ workout: w, unit }: { workout: Workout; unit: Unit }) {
  const styles = useStyles();
  const date = new Date(`${w.date}T00:00`);
  const live = w.timer.startedAt !== null;
  const names = w.exercises.map((e) => e.name).filter(Boolean);

  return (
    <Link href={`/workouts/${w.id}`} asChild>
      <Pressable style={styles.card}>
        <View style={styles.date}>
          <Text variant="eyebrow">{date.toLocaleDateString(undefined, { month: 'short' })}</Text>
          <Text variant="metricLarge" style={styles.day}>
            {date.getDate()}
          </Text>
        </View>
        <View style={styles.body}>
          <View style={styles.title}>
            <Text variant="heading" numberOfLines={1} style={styles.name}>
              {w.name.trim() || 'Untitled workout'}
            </Text>
            {live && (
              <View style={styles.live}>
                <Text variant="eyebrow" color="accent">
                  Live
                </Text>
              </View>
            )}
          </View>
          <Text variant="caption" numberOfLines={1}>
            {names.join(' · ') || 'No exercises yet'}
          </Text>
          <View style={styles.metrics}>
            <Metric label="Sets">
              <Text variant="metric">{workoutSetCount(w)}</Text>
            </Metric>
            <Metric label={`Volume · ${unit}`}>
              <Text variant="metric">{fmtNum(Math.round(workoutVolume(w)))}</Text>
            </Metric>
            {(live || w.timer.elapsedMs > 0) && (
              <Metric label="Time">
                <Duration timer={w.timer} />
              </Metric>
            )}
          </View>
        </View>
      </Pressable>
    </Link>
  );
});

function Metric({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View>
      <Text variant="caption">{label}</Text>
      {children}
    </View>
  );
}

// Link's asChild needs one plain style object on its child, so pressed styles aren't used here.
const useStyles = createStyles((c) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.surface,
    padding: space.lg,
  },
  date: {
    width: 56,
    alignItems: 'center',
    borderRadius: radius.md,
    backgroundColor: c.surface2,
    paddingVertical: space.sm,
  },
  day: { fontSize: 24, lineHeight: 28 },
  body: { flex: 1, minWidth: 0, gap: 2 },
  title: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { flexShrink: 1 },
  live: { borderRadius: radius.full, backgroundColor: c.accentSoft, paddingHorizontal: space.sm },
  metrics: { flexDirection: 'row', gap: space.xl, marginTop: space.sm },
}));
