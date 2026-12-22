import { useState } from 'react';
import { View } from 'react-native';

import { matchExercise } from '@shared/workoutEdits';

import { createStyles, space } from '@/theme';

import { Button, Card, Chip, Input, Row } from './ui';

/** Adds an exercise by name, suggesting known ones while typing. */
export function AddExercise({
  suggestions,
  onAdd,
}: {
  suggestions: string[];
  onAdd: (name: string) => void;
}) {
  const styles = useStyles();
  const [name, setName] = useState('');
  const typed = name.trim().toLowerCase();
  const matches = typed ? suggestions.filter((n) => n.toLowerCase().includes(typed)).slice(0, 6) : [];

  function add(value: string) {
    if (!value.trim()) return;
    onAdd(matchExercise(suggestions, value));
    setName('');
  }

  return (
    <Card tone="dashed" style={styles.card}>
      <View style={styles.row}>
        <Input
          aria-label="Exercise name"
          placeholder="Add an exercise"
          value={name}
          onChangeText={setName}
          onSubmitEditing={() => add(name)}
          submitBehavior="submit"
          returnKeyType="done"
          autoCorrect={false}
          style={styles.input}
        />
        <Button label="Add" disabled={!typed} onPress={() => add(name)} />
      </View>
      {matches.length > 0 && (
        <Row>
          {matches.map((n) => (
            <Chip key={n} label={n} onPress={() => add(n)} />
          ))}
        </Row>
      )}
    </Card>
  );
}

const useStyles = createStyles(() => ({
  card: { gap: space.md, padding: space.md },
  row: { flexDirection: 'row', gap: space.sm },
  input: { flex: 1 },
}));
