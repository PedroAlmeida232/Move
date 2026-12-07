import { StyleSheet, Text, View } from 'react-native';

import {
  fonts,
  labelType,
  radius,
  space,
  type,
  useTheme,
} from '../../lib/theme';
import { Button } from '../../lib/ui/Button';
import { Icon } from '../../lib/ui/Icon';
import { LogoMark } from '../../lib/ui/Logo';
import { workoutMinutes } from '../../domain/workout';
import { type PlanDay } from '../workout/api';

/** O bloco azul do treino de hoje; os exercícios aparecem depois de "Começar treino". */
export function WorkoutCard({
  day,
  doneToday,
  onStart,
}: {
  day: PlanDay;
  doneToday: boolean;
  /** Sem ela o botão some (o treino já começou). */
  onStart?: () => void;
}) {
  const theme = useTheme();
  const count = day.exercises.length;
  return (
    <View
      testID="card-treino"
      style={[styles.card, { backgroundColor: theme.action }]}
    >
      <View pointerEvents="none" style={styles.mark}>
        <LogoMark size={170} color={theme.onBlue} label={null} />
      </View>
      <View style={styles.texts}>
        <Text style={[labelType, { color: theme.onBlue }]}>Treino de hoje</Text>
        <Text
          accessibilityRole="header"
          style={[styles.name, { color: theme.onBlue }]}
        >
          {day.name}
        </Text>
        <Text style={[styles.callout, { color: theme.onBlue }]}>
          {count} {count === 1 ? 'exercício' : 'exercícios'} · cerca de{' '}
          {workoutMinutes(day)} min
        </Text>
      </View>
      {doneToday ? (
        <View style={styles.done}>
          <Icon name="checkmark-circle" color={theme.onBlue} />
          <Text style={[styles.callout, { color: theme.onBlue }]}>
            Treino de hoje concluído
          </Text>
        </View>
      ) : null}
      {onStart ? (
        <Button title="Começar treino" variant="inverse" onPress={onStart} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: space.xl,
    gap: space.lg,
    overflow: 'hidden',
  },
  mark: { position: 'absolute', right: -28, top: -20, opacity: 0.16 },
  texts: { gap: space.xs },
  name: { ...type.largeTitle, fontFamily: fonts.displayItalic },
  callout: { ...type.callout },
  done: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
