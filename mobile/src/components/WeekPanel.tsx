import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { fmtNum } from '@shared/stats';
import { setsPerDay, WEEKLY_GOAL, weeklyGoalText } from '@shared/summary';
import type { Workout } from '@shared/types';

import { createStyles, radius, space, useColors } from '@/theme';

import { Card, Split, Text } from './ui';

/** Progress towards the weekly goal, and sets per day for the last 7 days. */
export function WeekPanel({ workouts, done }: { workouts: Workout[]; done: number }) {
  const styles = useStyles();
  const days = setsPerDay(workouts);
  const max = Math.max(1, ...days.map((d) => d.sets));

  return (
    <Card tone="spotlight">
      <Split
        main={
          <View style={styles.goal}>
            <GoalRing progress={Math.min(1, done / WEEKLY_GOAL)} />
            <View style={styles.goalText}>
              <Text variant="eyebrow" color="spotlightFg" style={styles.quiet}>
                This week
              </Text>
              <Text variant="metricLarge" color="spotlightFg" style={styles.big}>
                {fmtNum(done)}
                <Text variant="title" role="none" color="spotlightFg" style={styles.quiet}>{` / ${WEEKLY_GOAL}`}</Text>
              </Text>
              <Text variant="caption" color="spotlightFg" style={styles.quiet}>
                {weeklyGoalText(done)}
              </Text>
            </View>
          </View>
        }
        side={
          <View
            role="img"
            aria-label={`Sets in the last 7 days: ${days.map((d) => d.sets).join(', ')}`}
            style={styles.chart}>
            <Text variant="eyebrow" color="spotlightFg" style={styles.quiet}>
              Sets · last 7 days
            </Text>
            <View style={styles.bars}>
              {days.map((d) => (
                <View key={d.iso} style={styles.day}>
                  <View style={styles.track}>
                    <View
                      style={[
                        styles.bar,
                        d.sets > 0 && [styles.barOn, { height: `${Math.max(14, (d.sets / max) * 100)}%` }],
                      ]}
                    />
                  </View>
                  <Text variant="caption" color="spotlightFg" style={!d.today && styles.quiet}>
                    {d.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        }
      />
    </Card>
  );
}

function GoalRing({ progress }: { progress: number }) {
  const colors = useColors();
  const r = 34;
  const length = 2 * Math.PI * r;
  const ring = { cx: 40, cy: 40, r, fill: 'none', strokeWidth: 9 } as const;
  return (
    <Svg width={92} height={92} viewBox="0 0 80 80" aria-hidden>
      <Circle {...ring} stroke={colors.spotlightFg} strokeOpacity={0.14} />
      {progress > 0 && (
        <Circle
          {...ring}
          stroke={colors.spotlightAccent}
          strokeLinecap="round"
          strokeDasharray={[length, length]}
          strokeDashoffset={length * (1 - progress)}
          transform="rotate(-90 40 40)"
        />
      )}
    </Svg>
  );
}

const useStyles = createStyles((c) => ({
  goal: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  goalText: { flex: 1, gap: 2 },
  big: { fontSize: 44, lineHeight: 50 },
  quiet: { opacity: 0.65 },
  chart: { gap: space.md },
  bars: { flexDirection: 'row', gap: space.sm },
  day: { flex: 1, alignItems: 'center', gap: 6 },
  track: { height: 72, width: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  bar: {
    width: '100%',
    maxWidth: 26,
    height: 6,
    borderRadius: radius.full,
    backgroundColor: c.spotlightFg,
    opacity: 0.15,
  },
  barOn: { backgroundColor: c.spotlightAccent, opacity: 1 },
}));
