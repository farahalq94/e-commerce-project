import { View } from 'react-native';

import { ROLE_LABEL } from '@shared/admin';
import type { Role } from '@shared/store';

import { createStyles, radius } from '@/theme';

import { Text } from './ui';

export function RoleBadge({ role }: { role: Role }) {
  const styles = useStyles();
  const admin = role === 'admin';
  return (
    <View style={[styles.badge, admin && styles.admin]}>
      <Text variant="eyebrow" color={admin ? 'accent' : 'muted'}>
        {ROLE_LABEL[role]}
      </Text>
    </View>
  );
}

const useStyles = createStyles((c) => ({
  badge: { borderRadius: radius.full, backgroundColor: c.surface2, paddingHorizontal: 10, paddingVertical: 2 },
  admin: { backgroundColor: c.accentSoft },
}));
