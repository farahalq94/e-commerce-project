import { useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { createStyles, fonts, radius, space, useColors } from '@/theme';

import { Text } from './Text';

/** A bare text box with the app's look and focus ring. */
export function Input({ style, onFocus, onBlur, ...rest }: TextInputProps) {
  const styles = useStyles();
  const colors = useColors();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      selectionColor={colors.accent}
      {...rest}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[styles.input, rest.multiline && styles.multiline, focused && styles.focused, style]}
    />
  );
}

/** A labelled text box, with an optional hint underneath. */
export function TextField({ label, hint, ...input }: TextInputProps & { label: string; hint?: string }) {
  const styles = useStyles();
  return (
    <View style={styles.field}>
      <Text variant="eyebrow">{label}</Text>
      <Input aria-label={label} {...input} />
      {hint && <Text variant="caption">{hint}</Text>}
    </View>
  );
}

const parse = (t: string) => (t === '' || t === '.' ? null : Number(t));

/** A box holding a number or nothing; keeps partial input like "62." while typing. */
export function NumberField({
  value,
  onValueChange,
  decimal = false,
  ...rest
}: Omit<TextInputProps, 'value' | 'onChangeText'> & {
  value: number | null;
  onValueChange: (v: number | null) => void;
  decimal?: boolean;
}) {
  const styles = useStyles();
  const [text, setText] = useState(value?.toString() ?? '');
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    setSynced(value);
    if (parse(text) !== value) setText(value?.toString() ?? '');
  }
  const pattern = decimal ? /^\d{0,5}(\.\d{0,2})?$/ : /^\d{0,4}$/;

  return (
    <Input
      {...rest}
      inputMode={decimal ? 'decimal' : 'numeric'}
      selectTextOnFocus
      value={text}
      onChangeText={(raw) => {
        const t = raw.replace(',', '.');
        if (!pattern.test(t)) return;
        setText(t);
        setSynced(parse(t));
        onValueChange(parse(t));
      }}
      style={[styles.number, rest.style]}
    />
  );
}

const useStyles = createStyles((c) => ({
  field: { gap: 6 },
  input: {
    minHeight: 44,
    // Without this, text boxes refuse to shrink inside rows on the web.
    minWidth: 0,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.surface,
    paddingHorizontal: 14,
    paddingVertical: space.sm,
    fontFamily: fonts.regular,
    fontSize: 16, // smaller makes iOS Safari zoom in on focus
    color: c.foreground,
    outlineWidth: 0,
  },
  multiline: { minHeight: 88, paddingTop: space.md, textAlignVertical: 'top' },
  focused: { borderColor: c.accent },
  number: {
    paddingHorizontal: space.xs,
    textAlign: 'center',
    fontFamily: fonts.medium,
    fontVariant: ['tabular-nums'],
  },
}));
