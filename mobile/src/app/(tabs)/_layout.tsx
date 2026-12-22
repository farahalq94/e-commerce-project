import { Tabs } from 'expo-router';

import { Icon, type IconName } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import { useAppData } from '@/lib/store';
import { fonts, useColors } from '@/theme';

const icon = (name: IconName) =>
  function TabIcon({ color, size }: { color: React.ComponentProps<typeof Icon>['tint']; size: number }) {
    return <Icon name={name} size={size} tint={color} />;
  };

/** Bottom tabs on phones; a side bar on tablets and the web. */
export default function TabsLayout() {
  const c = useColors();
  const { isWide } = useLayout();
  const { cart } = useAppData();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarPosition: isWide ? 'left' : 'bottom',
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarLabelStyle: { fontFamily: fonts.medium },
        // The side bar fills the selected item, so give it a tint its label shows up on.
        tabBarActiveBackgroundColor: isWide ? c.accentSoft : undefined,
        tabBarStyle: [{ backgroundColor: c.surface, borderColor: c.line }, isWide && { width: 220, minWidth: 0 }],
        tabBarBadgeStyle: { backgroundColor: c.accent, color: c.accentFg },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Workouts', tabBarIcon: icon('workouts') }} />
      <Tabs.Screen name="exercises" options={{ title: 'Exercises', tabBarIcon: icon('exercises') }} />
      <Tabs.Screen
        name="classes"
        options={{ title: 'Classes', tabBarIcon: icon('classes'), tabBarBadge: cart.length || undefined }}
      />
      <Tabs.Screen name="coach" options={{ title: 'Coach', tabBarIcon: icon('coach') }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: icon('account') }} />
    </Tabs>
  );
}
