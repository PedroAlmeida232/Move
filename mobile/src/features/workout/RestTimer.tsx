import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatClock } from '../../domain/workout';
import {
  labelType,
  numberType,
  radius,
  space,
  useTheme,
} from '../../lib/theme';
import { Button } from '../../lib/ui/Button';
import { ProgressBar } from '../../lib/ui/ProgressBar';

export const REST_SECONDS = 90;
const EXTRA_SECONDS = 15;

/**
 * Contagem do descanso entre séries, em número grande para ler de longe na academia.
 * Vibra ao terminar e avisa quem a abriu.
 */
export function RestTimer({ onDone }: { onDone: () => void }) {
  const theme = useTheme();
  const [left, setLeft] = useState(REST_SECONDS);
  const [total, setTotal] = useState(REST_SECONDS);

  useEffect(() => {
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (left > 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onDone();
  }, [left, onDone]);

  return (
    <View style={[styles.card, { backgroundColor: theme.action }]}>
      <Text style={[styles.label, { color: theme.onBlue }]}>Descanso</Text>
      <Text
        accessibilityRole="timer"
        accessibilityLabel={`Descanso: ${formatClock(left)}`}
        accessibilityLiveRegion="polite"
        style={[styles.clock, { color: theme.onBlue }]}
      >
        {formatClock(left)}
      </Text>
      <ProgressBar
        label="Descanso restante"
        value={(left / total) * 100}
        color={theme.onBlue}
      />
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button
            title="+15 s"
            label="Mais 15 segundos"
            variant="inverse"
            onPress={() => {
              setLeft((s) => s + EXTRA_SECONDS);
              setTotal((t) => t + EXTRA_SECONDS);
            }}
          />
        </View>
        <View style={styles.action}>
          <Button
            title="Pular"
            label="Pular descanso"
            variant="inverse"
            onPress={onDone}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: space.lg, gap: space.sm },
  label: { ...labelType },
  clock: { ...numberType.xl },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.sm },
  action: { flex: 1 },
});
