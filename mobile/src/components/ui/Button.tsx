import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { createStyles, radius, space, useColors, type ColorName } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const LABEL_COLOR: Record<ButtonVariant, ColorName> = {
  primary: 'accentFg',
  secondary: 'foreground',
  ghost: 'muted',
  danger: 'danger',
};

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  /** Shows a spinner and blocks presses */
  busy?: boolean;
  /** A fuller description for screen readers, when the label alone isn't enough */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  busy = false,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const styles = useStyles();
  const colors = useColors();
  const color = LABEL_COLOR[variant];
  return (
    <Pressable
      role="button"
      aria-label={accessibilityLabel}
      aria-busy={busy}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}>
      {busy ? (
        <ActivityIndicator size="small" color={colors[color]} />
      ) : (
        icon && <Icon name={icon} size={18} color={color} />
      )}
      <Text variant="strong" color={color} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** A round, icon-only button. `label` is read by screen readers. */
export function IconButton({
  icon,
  label,
  onPress,
  color = 'muted',
  disabled = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: ColorName;
  disabled?: boolean;
}) {
  const styles = useStyles();
  return (
    <Pressable
      role="button"
      aria-label={label}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [styles.icon, pressed && styles.iconPressed, disabled && styles.disabled]}>
      <Icon name={icon} size={18} color={color} />
    </Pressable>
  );
}

const useStyles = createStyles((c) => ({
  base: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    borderRadius: radius.full,
    paddingHorizontal: space.lg + 2,
    paddingVertical: space.sm,
  },
  primary: { backgroundColor: c.accent },
  secondary: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
  ghost: { paddingHorizontal: space.md },
  danger: { paddingHorizontal: space.md },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.45 },
  icon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  iconPressed: { backgroundColor: c.surface2 },
}));
