import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { useColors, type ColorName } from '@/theme';

/** Every icon the app uses: SF Symbols on iOS, Material Symbols elsewhere. */
const ICONS = {
  workouts: { ios: 'dumbbell', android: 'fitness_center', web: 'fitness_center' },
  exercises: { ios: 'chart.line.uptrend.xyaxis', android: 'trending_up', web: 'trending_up' },
  classes: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  coach: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  account: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  previous: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  next: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  expand: { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' },
  collapse: { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  add: { ios: 'plus', android: 'add', web: 'add' },
} satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 20,
  color = 'foreground',
  tint,
}: {
  name: IconName;
  size?: number;
  color?: ColorName;
  /** An exact colour, for navigators that pass their own */
  tint?: SymbolViewProps['tintColor'];
}) {
  const colors = useColors();
  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={tint ?? colors[color]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    />
  );
}
