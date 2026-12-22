import { Pressable, View } from 'react-native';

import { createStyles, radius, space } from '@/theme';

import { Text } from './Text';

/** A small toggle pill, optionally with an identity dot. */
export function Chip({
  label,
  selected = false,
  dot,
  onPress,
}: {
  label: string;
  selected?: boolean;
  dot?: string;
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable
      role="button"
      aria-pressed={selected}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && styles.pressed]}>
      {dot && <View style={[styles.dot, { backgroundColor: dot }]} />}
      <Text variant="strong" color={selected ? 'background' : 'muted'}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = createStyles((c) => ({
  chip: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.surface,
    paddingHorizontal: 14,
  },
  selected: { borderColor: c.foreground, backgroundColor: c.foreground },
  pressed: { opacity: 0.7 },
  dot: { width: 8, height: 8, borderRadius: radius.full },
}));
