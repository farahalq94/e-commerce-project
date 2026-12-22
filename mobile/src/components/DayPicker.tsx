import { Pressable, ScrollView } from 'react-native';

import { todayISO } from '@shared/stats';

import { createStyles, radius, space } from '@/theme';

import { Text } from './ui';

/** A row of days to choose from. */
export function DayPicker({
  days,
  value,
  onChange,
}: {
  days: string[];
  value: string | undefined;
  onChange: (iso: string) => void;
}) {
  const styles = useStyles();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {days.map((iso) => {
        const date = new Date(`${iso}T00:00`);
        const selected = iso === value;
        const color = selected ? 'background' : 'foreground';
        return (
          <Pressable
            key={iso}
            role="button"
            aria-pressed={selected}
            accessibilityState={{ selected }}
            onPress={() => onChange(iso)}
            style={[styles.day, selected && styles.selected]}>
            <Text variant="eyebrow" color={selected ? 'background' : 'muted'}>
              {iso === todayISO() ? 'Today' : date.toLocaleDateString(undefined, { weekday: 'short' })}
            </Text>
            <Text variant="metricLarge" color={color} style={styles.number}>
              {date.getDate()}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const useStyles = createStyles((c) => ({
  row: { gap: space.sm },
  day: {
    minWidth: 70,
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.surface,
    padding: 10,
  },
  selected: { borderColor: c.foreground, backgroundColor: c.foreground },
  number: { fontSize: 24, lineHeight: 28 },
}));
