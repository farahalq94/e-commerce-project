import { useMemo, useState } from 'react';

import { summarizeExercises } from '@shared/stats';

import { ExerciseSummaryCard } from '@/components/ExerciseSummaryCard';
import { EmptyState, Input, ListScreen, PageHeader, Skeleton } from '@/components/ui';
import { useAppData, useReady } from '@/lib/store';

export default function ExercisesScreen() {
  const { workouts, unit } = useAppData();
  const ready = useReady();
  const [query, setQuery] = useState('');
  const all = useMemo(() => summarizeExercises(workouts), [workouts]);
  const q = query.trim().toLowerCase();
  const list = q ? all.filter((e) => e.key.includes(q)) : all;

  return (
    <ListScreen
      data={ready ? list : []}
      keyExtractor={(e) => e.key}
      renderItem={({ item }) => <ExerciseSummaryCard exercise={item} unit={unit} />}
      header={
        <>
          <PageHeader
            eyebrow="Library"
            title="Exercises"
            description="Personal bests and history for every exercise you have logged."
          />
          {all.length > 0 && (
            <Input
              aria-label="Search exercises"
              placeholder="Search exercises"
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
              clearButtonMode="while-editing"
            />
          )}
        </>
      }
      ListEmptyComponent={
        !ready ? (
          <Skeleton />
        ) : q ? (
          <EmptyState title="No matches" message={`No exercises match “${query.trim()}”.`} />
        ) : (
          <EmptyState
            title="Nothing logged yet"
            message="Exercises show up here once you log a set with reps."
          />
        )
      }
    />
  );
}
