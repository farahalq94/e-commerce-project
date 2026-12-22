import { Link } from 'expo-router';
import { memo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import { fmtNum, fmtSet, formatDate, type ExerciseSummary } from '@shared/stats';
import type { Unit } from '@shared/types';

import { useLayout } from '@/hooks/useLayout';
import { createStyles, space, useColors } from '@/theme';

import { Card, Icon, Text } from './ui';

/** Personal best for one exercise; opens to show its history. */
export const ExerciseSummaryCard = memo(function ExerciseSummaryCard({
  exercise: ex,
  unit,
}: {
  exercise: ExerciseSummary;
  unit: Unit;
}) {
  const styles = useStyles();
  const { isWide } = useLayout();
  const [open, setOpen] = useState(false);
  const count = ex.sessions.length;

  return (
    <Card style={styles.card}>
      <Pressable role="button" aria-expanded={open} onPress={() => setOpen(!open)} style={styles.summary}>
        <View style={styles.grow}>
          <Text variant="heading" numberOfLines={1}>
            {ex.name}
          </Text>
          <Text variant="caption">
            {count} session{count === 1 ? '' : 's'} · last {formatDate(ex.sessions[0].date)}
          </Text>
        </View>
        {isWide && (
          <Sparkline
            values={ex.sessions
              .slice(0, 12)
              .reverse()
              .map((s) => s.bestE1rm || s.best.reps || 0)}
          />
        )}
        <View style={styles.best}>
          <Text variant="metric">{fmtSet(ex.bestSet, unit)}</Text>
          <Text variant="caption">best set</Text>
        </View>
        <Icon name={open ? 'collapse' : 'expand'} color="muted" />
      </Pressable>

      {open && (
        <View style={styles.history}>
          {ex.bestE1rm > 0 && (
            <Text variant="strong">
              Estimated 1-rep max: {fmtNum(ex.bestE1rm)} {unit}
            </Text>
          )}
          {ex.sessions.slice(0, 10).map((s) => (
            <View key={s.workoutId} style={styles.session}>
              <Link href={`/workouts/${s.workoutId}`}>
                <Text variant="caption" color="accent">
                  {formatDate(s.date)}
                </Text>
              </Link>
              <Text variant="caption" color="foreground" style={styles.sets}>
                {s.sets.map((set) => fmtSet(set, unit)).join(', ')}
              </Text>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
});

function Sparkline({ values }: { values: number[] }) {
  const colors = useColors();
  if (values.length < 2) return null;
  const w = 72;
  const h = 28;
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const points = values
    .map((v, i) => `${(i / (values.length - 1)) * (w - 4) + 2},${h - 2 - ((v - min) / span) * (h - 4)}`)
    .join(' ');
  return (
    <Svg width={w} height={h} role="img" aria-label="Progress trend">
      <Polyline
        points={points}
        fill="none"
        stroke={colors.accent}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const useStyles = createStyles((c) => ({
  card: { padding: 0 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
  grow: { flex: 1, minWidth: 0 },
  best: { alignItems: 'flex-end' },
  history: { gap: space.sm, borderTopWidth: 1, borderTopColor: c.line, padding: space.lg },
  session: { flexDirection: 'row', justifyContent: 'space-between', gap: space.lg },
  sets: { flex: 1, textAlign: 'right' },
}));
