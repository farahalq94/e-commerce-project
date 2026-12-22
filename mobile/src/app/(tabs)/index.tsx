import { router } from 'expo-router';
import { useMemo } from 'react';

import { fmtNum, sortWorkouts } from '@shared/stats';
import { greeting, homeStats } from '@shared/summary';

import { Button, EmptyState, Grid, ListScreen, PageHeader, Skeleton, StatTile, Text } from '@/components/ui';
import { WeekPanel } from '@/components/WeekPanel';
import { WorkoutCard } from '@/components/WorkoutCard';
import { createWorkout, reload, useAppData, useReady } from '@/lib/store';

export default function WorkoutsScreen() {
  const { workouts, unit } = useAppData();
  const ready = useReady();
  const sorted = useMemo(() => sortWorkouts(workouts), [workouts]);
  const stats = homeStats(workouts);

  const start = () => router.push(`/workouts/${createWorkout().id}`);

  return (
    <ListScreen
      data={ready ? sorted : []}
      keyExtractor={(w) => w.id}
      renderItem={({ item }) => <WorkoutCard workout={item} unit={unit} />}
      onRefresh={() => void reload()}
      header={
        <>
          <PageHeader
            eyebrow={greeting()}
            title="Your"
            emphasis="training"
            description="Every set, rep and kilo in one place.">
            <Button icon="add" label="Start workout" disabled={!ready} onPress={start} />
          </PageHeader>
          <WeekPanel workouts={workouts} done={stats.week} />
          <Grid columns={2} wideColumns={4}>
            <StatTile label="Workouts" value={fmtNum(stats.total)} />
            <StatTile label="Last 7 days" value={fmtNum(stats.week)} />
            <StatTile label="Sets logged" value={fmtNum(stats.sets)} />
            <StatTile label="Volume" value={fmtNum(Math.round(stats.volume))} unit={unit} />
          </Grid>
          <Text variant="title">Activity</Text>
        </>
      }
      ListEmptyComponent={
        ready ? (
          <EmptyState
            title="Your first session awaits"
            message="Start your first workout to begin logging sets."
          />
        ) : (
          <Skeleton />
        )
      }
    />
  );
}
