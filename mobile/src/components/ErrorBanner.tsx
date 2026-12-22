import { View } from 'react-native';

import { dismissError, reload, useAuth } from '@/lib/store';
import { createStyles, radius, space } from '@/theme';

import { Button, IconButton } from './ui/Button';
import { Text } from './ui/Text';

/** Shown on every screen when the last save or load failed. */
export function ErrorBanner() {
  const styles = useStyles();
  const { error, user } = useAuth();
  if (!error) return null;
  return (
    <View role="alert" style={styles.banner}>
      <Text variant="caption" color="danger" style={styles.text}>
        {error}
      </Text>
      {user && <Button variant="secondary" label="Try again" onPress={() => void reload()} />}
      <IconButton icon="close" label="Dismiss" onPress={dismissError} />
    </View>
  );
}

const useStyles = createStyles((c) => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: radius.md,
    backgroundColor: c.dangerSoft,
    padding: space.md,
  },
  text: { flex: 1 },
}));
