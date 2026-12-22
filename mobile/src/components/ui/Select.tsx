import { useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createStyles, radius, space } from '@/theme';

import { Icon } from './Icon';
import { Text } from './Text';

export interface SelectProps<T extends string | number> {
  label: string;
  value: T;
  options: readonly (readonly [value: T, label: string])[];
  onChange: (value: T) => void;
  disabled?: boolean;
  /** Drops the label above the box and shrinks to fit a row */
  compact?: boolean;
}

/** Picks one option from a sheet. */
export function Select<T extends string | number>({
  label,
  value,
  options,
  onChange,
  disabled = false,
  compact = false,
}: SelectProps<T>) {
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const current = options.find(([v]) => v === value)?.[1] ?? String(value);
  const close = () => setOpen(false);

  return (
    <View style={!compact && styles.field}>
      {!compact && <Text variant="eyebrow">{label}</Text>}
      <Pressable
        role="button"
        aria-label={`${label}: ${current}`}
        aria-expanded={open}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.box, (pressed || disabled) && styles.dim]}>
        <Text numberOfLines={1} style={!compact && styles.grow}>
          {current}
        </Text>
        <Icon name="expand" size={18} color="muted" />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={close}
        supportedOrientations={['portrait', 'landscape']}>
        <View style={styles.backdrop}>
          <Pressable style={styles.scrim} aria-label="Close" onPress={close} />
          <SafeAreaView edges={['bottom']} style={styles.sheet}>
            <Text variant="heading" style={styles.sheetTitle}>
              {label}
            </Text>
            <FlatList
              data={options}
              keyExtractor={([v]) => String(v)}
              renderItem={({ item: [v, text] }) => {
                const selected = v === value;
                return (
                  <Pressable
                    role="radio"
                    aria-checked={selected}
                    onPress={() => {
                      close();
                      if (!selected) onChange(v);
                    }}
                    style={({ pressed }) => [styles.option, (pressed || selected) && styles.optionActive]}>
                    <Text variant={selected ? 'strong' : 'body'} style={styles.grow}>
                      {text}
                    </Text>
                    {selected && <Icon name="check" size={18} color="accent" />}
                  </Pressable>
                );
              }}
            />
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const useStyles = createStyles((c) => ({
  field: { gap: 6 },
  grow: { flex: 1 },
  dim: { opacity: 0.6 },
  box: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.surface,
    paddingHorizontal: 14,
  },
  backdrop: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  scrim: { position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '70%',
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    backgroundColor: c.surface,
    padding: space.lg,
  },
  sheetTitle: { paddingHorizontal: space.md, paddingBottom: space.sm },
  option: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
  },
  optionActive: { backgroundColor: c.surface2 },
}));
