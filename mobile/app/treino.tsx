import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { lastLoads, weekdayOf } from '../src/domain/workout';
import { LevelUp } from '../src/features/progress/LevelUp';
import {
  progressOf,
  useProgress,
  withSession,
} from '../src/features/progress/useProgress';
import { postWorkout, type WorkoutInput } from '../src/features/workout/api';
import { usePlan } from '../src/features/workout/usePlan';
import { WorkoutSession } from '../src/features/workout/WorkoutSession';
import { space, useTheme } from '../src/lib/theme';
import { todayKey } from '../src/lib/time';
import { Button } from '../src/lib/ui/Button';
import { EmptyState } from '../src/lib/ui/EmptyState';
import { ErrorState } from '../src/lib/ui/ErrorState';
import { Skeleton } from '../src/lib/ui/Skeleton';

/** Tela cheia do treino de hoje, aberta pelo "Começar treino" do Hoje ou do Plano. */
export default function Treino() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const plan = usePlan();
  const progress = useProgress();
  const [today] = useState(todayKey);
  const [newLevel, setNewLevel] = useState<string | null>(null);

  async function finish(workout: WorkoutInput, names: Record<string, string>) {
    await postWorkout(workout, names);
    // Compara o nível antes e depois. Sem histórico carregado, não celebra.
    if (progress.state.status !== 'ready') return;
    const data = progress.state.data;
    const before = progressOf(data, today).level;
    const after = progressOf(withSession(data, workout), today).level;
    progress.update((current) => withSession(current, workout));
    if (after.index > before.index) {
      setNewLevel(after.name);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }

  if (plan.state.status === 'ready') {
    const day = plan.state.data.days.find(
      (d) => d.weekday === weekdayOf(today),
    );
    if (day && day.exercises.length > 0) {
      const names = Object.fromEntries(
        day.exercises.map((e) => [e.id, e.name]),
      );
      return (
        <>
          <WorkoutSession
            day={day}
            lastLoads={
              progress.state.status === 'ready'
                ? lastLoads(progress.state.data.sessions)
                : undefined
            }
            onFinish={(workout) => finish(workout, names)}
            onExit={() => router.back()}
          />
          <LevelUp level={newLevel} onClose={() => setNewLevel(null)} />
        </>
      );
    }
  }

  let content;
  if (plan.state.status === 'loading') {
    content = <Skeleton height={320} />;
  } else if (plan.state.status === 'error') {
    content = (
      <ErrorState
        message="Não foi possível carregar o treino. Verifique sua conexão."
        onRetry={plan.retry}
      />
    );
  } else {
    content = (
      <EmptyState
        icon="moon-outline"
        title="Dia de descanso"
        message="Hoje não tem treino no plano."
      />
    );
  }
  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: theme.bg,
          paddingTop: insets.top + space.lg,
          paddingBottom: insets.bottom + space.lg,
        },
      ]}
    >
      {content}
      <Button
        title="Voltar para Hoje"
        variant="text"
        onPress={() => router.back()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: space.lg, gap: space.lg },
});
