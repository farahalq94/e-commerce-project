import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fmtDuration, restRemaining, timerElapsed } from '@shared/stats';
import type { Workout, WorkoutTimer as Timer } from '@shared/types';

import { useNow } from '@/lib/clock';
import { confirm } from '@/lib/dialog';
import {
  adjustRest,
  pauseWorkoutTimer,
  resetWorkoutTimer,
  setRestSeconds,
  startRest,
  startWorkoutTimer,
  stopRest,
  useAppData,
} from '@/lib/store';
import { createStyles, radius, space } from '@/theme';

import { Button, Row, Select, Text, type TextProps } from './ui';

const REST_OPTIONS = [30, 45, 60, 90, 120, 150, 180, 240, 300].map(
  (s) => [s, fmtDuration(s * 1000)] as const,
);

/** Formatted timer value; only ticks while the timer is running. */
export function Duration({ timer, ...text }: { timer: Timer } & TextProps) {
  if (timer.startedAt) return <LiveDuration timer={timer} {...text} />;
  return (
    <Text variant="metric" {...text}>
      {fmtDuration(timer.elapsedMs)}
    </Text>
  );
}

function LiveDuration({ timer, ...text }: { timer: Timer } & TextProps) {
  const now = useNow();
  return (
    <Text variant="metric" {...text}>
      {fmtDuration(timerElapsed(timer, now))}
    </Text>
  );
}

/** Elapsed workout time with pause/resume and reset. */
export function WorkoutTimer({ workout }: { workout: Workout }) {
  const styles = useStyles();
  const { id, timer } = workout;
  const running = timer.startedAt !== null;

  async function reset() {
    const ok = await confirm({
      title: 'Reset the timer?',
      message: 'The workout time goes back to 0:00.',
      confirmLabel: 'Reset',
      destructive: true,
    });
    if (ok) resetWorkoutTimer(id);
  }

  return (
    <View style={styles.timer}>
      <View style={[styles.dot, running && styles.dotOn]} />
      <Duration timer={timer} aria-label="Workout time" style={styles.time} />
      <Button
        variant="ghost"
        label={running ? 'Pause' : timer.elapsedMs ? 'Resume' : 'Start'}
        onPress={() => (running ? pauseWorkoutTimer(id) : startWorkoutTimer(id))}
      />
      <Button variant="ghost" label="Reset" onPress={() => void reset()} />
    </View>
  );
}

/** Picks the default rest length and starts a rest by hand. */
export function RestControls() {
  const { restSeconds } = useAppData();
  return (
    <Row>
      <Select compact label="Rest time" value={restSeconds} options={REST_OPTIONS} onChange={setRestSeconds} />
      <Button variant="secondary" label="Start rest" onPress={() => startRest()} />
    </Row>
  );
}

/** Floating countdown shown on every screen while a rest is running. */
export function RestBar() {
  const { rest } = useAppData();
  if (!rest.endsAt) return null;
  return <RestCountdown endsAt={rest.endsAt} total={rest.total} />;
}

function RestCountdown({ endsAt, total }: { endsAt: number; total: number }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const remaining = restRemaining(endsAt, total, useNow());
  const finished = remaining === 0;

  useEffect(() => {
    if (!finished) return;
    // Some devices have no vibration; the countdown still ends.
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    stopRest();
  }, [finished]);

  const progress = total > 0 ? Math.min(1, remaining / (total * 1000)) : 0;

  return (
    <View role="timer" style={[styles.rest, { bottom: insets.bottom + 64 }]}>
      <View style={[styles.progress, { width: `${progress * 100}%` }]} />
      <View style={styles.restBody}>
        <View style={styles.restTime}>
          <Text variant="eyebrow" color="spotlightFg">
            Rest
          </Text>
          <Text variant="metricLarge" color="spotlightFg">
            {fmtDuration(Math.ceil(remaining / 1000) * 1000)}
          </Text>
        </View>
        <Button
          variant="secondary"
          label="−15"
          accessibilityLabel="15 seconds less"
          onPress={() => adjustRest(-15)}
        />
        <Button
          variant="secondary"
          label="+15"
          accessibilityLabel="15 seconds more"
          onPress={() => adjustRest(15)}
        />
        <Button label="Skip" onPress={stopRest} />
      </View>
    </View>
  );
}

const useStyles = createStyles((c) => ({
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.surface,
    paddingLeft: space.lg,
  },
  dot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: c.line },
  dotOn: { backgroundColor: c.accent },
  time: { minWidth: 58, marginLeft: space.sm },
  rest: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    maxWidth: 448,
    marginHorizontal: 'auto',
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.spotlight,
    boxShadow: '0 12px 32px rgba(0,0,0,0.25)',
  },
  progress: { height: 4, backgroundColor: c.spotlightAccent },
  restBody: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md },
  restTime: { flex: 1 },
}));
