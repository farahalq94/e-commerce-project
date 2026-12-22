import { Pressable, View } from 'react-native';

import { createStyles, radius, space } from '@/theme';

import { Text } from './Text';

/** Switches between two or three short options. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
}) {
  const styles = useStyles();
  return (
    <View role="radiogroup" aria-label={label} style={styles.track}>
      {options.map((o) => (
        <Pressable
          key={o}
          role="radio"
          aria-checked={o === value}
          hitSlop={4}
          onPress={() => onChange(o)}
          style={[styles.segment, o === value && styles.active]}>
          <Text variant="strong" color={o === value ? 'foreground' : 'muted'}>
            {o}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  track: {
    flexDirection: 'row',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.surface2,
    padding: 3,
  },
  segment: { borderRadius: radius.full, paddingHorizontal: space.lg, paddingVertical: 6 },
  active: { backgroundColor: c.surface },
}));
