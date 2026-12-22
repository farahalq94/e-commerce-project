import { View } from 'react-native';

import { formatDate, toISO } from '@shared/stats';

import { createStyles, radius, space } from '@/theme';

import { IconButton, Text } from './ui';

/** Moves a YYYY-MM-DD date a day at a time. */
export function DateStepper({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const styles = useStyles();
  const step = (days: number) => {
    const [y, m, d] = value.split('-').map(Number);
    onChange(toISO(new Date(y, m - 1, d + days)));
  };
  return (
    <View style={styles.box}>
      <IconButton icon="previous" label="Previous day" onPress={() => step(-1)} />
      <Text variant="strong" aria-label={`Workout date: ${formatDate(value)}`}>
        {formatDate(value)}
      </Text>
      <IconButton icon="next" label="Next day" onPress={() => step(1)} />
    </View>
  );
}

const useStyles = createStyles((c) => ({
  box: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.surface,
    paddingHorizontal: space.xs,
  },
}));
