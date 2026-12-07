import { useCallback, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import {
  formatLastLoad,
  initialSets,
  setsToPayload,
  workoutProgress,
  type ExerciseSets,
  type LastLoad,
} from '../../domain/workout';
import { formatNumber } from '../../domain/format';
import {
  numberType,
  radius,
  space,
  touchTarget,
  type,
  useTheme,
} from '../../lib/theme';
import { ErrorText } from '../../lib/ui';
import { Button } from '../../lib/ui/Button';
import { Card } from '../../lib/ui/Card';
import { ProgressBar } from '../../lib/ui/ProgressBar';

import { postWorkout, type PlanDay, type WorkoutInput } from './api';
import { RestTimer } from './RestTimer';
import { SetCheck } from './SetCheck';

type Save = 'idle' | 'saving' | 'error' | 'saved';

export function TodayWorkout({
  day,
  onFinished,
  lastLoads = {},
}: {
  day: PlanDay;
  /** Carga da última vez por nome do exercício (a API guarda o nome em cada série). */
  lastLoads?: Record<string, LastLoad>;
  /** Chamado depois que o treino foi salvo na API. */
  onFinished?: (workout: WorkoutInput) => void;
}) {
  const theme = useTheme();
  const [exercises, setExercises] = useState<ExerciseSets[]>(() =>
    day.exercises.map((e) => ({ exerciseId: e.id, sets: initialSets(e.sets) })),
  );
  const [save, setSave] = useState<Save>('idle');
  // Muda a cada série marcada, para o cronômetro recomeçar do zero.
  const [rest, setRest] = useState(0);
  const endRest = useCallback(() => setRest(0), []);
  // O descanso aparece no card do exercício da série que acabou de ser marcada.
  const [restAt, setRestAt] = useState(0);
  const progress = workoutProgress(exercises);
  // A série da vez: a primeira ainda não feita, na ordem do treino.
  const currentEi = exercises.findIndex((e) => e.sets.some((s) => !s.done));
  const isCurrent = (ei: number, i: number) =>
    ei === currentEi && exercises[ei].sets.findIndex((s) => !s.done) === i;

  function update(
    exerciseId: string,
    index: number,
    change: Partial<ExerciseSets['sets'][number]>,
  ) {
    setExercises((current) =>
      current.map((e) =>
        e.exerciseId === exerciseId
          ? {
              ...e,
              sets: e.sets.map((s, i) =>
                i === index ? { ...s, ...change } : s,
              ),
            }
          : e,
      ),
    );
  }

  async function finish() {
    setSave('saving');
    const workout: WorkoutInput = {
      performedAt: new Date().toISOString(),
      finished: true,
      sets: setsToPayload(exercises),
    };
    try {
      await postWorkout(
        workout,
        Object.fromEntries(day.exercises.map((e) => [e.id, e.name])),
      );
    } catch {
      setSave('error');
      return;
    }
    setSave('saved');
    onFinished?.(workout);
  }

  return (
    <View style={styles.stack}>
      <View style={styles.progress}>
        <Text style={[styles.caption, { color: theme.muted }]}>
          {progress.done} de {progress.total} séries
        </Text>
        <ProgressBar label="Progresso do treino" value={progress.pct} />
      </View>

      {day.exercises.map((exercise, ei) => (
        <Card key={exercise.id} testID={`exercicio-${exercise.id}`}>
          <View>
            <Text style={[styles.exercise, { color: theme.ink }]}>
              {exercise.name}
            </Text>
            <Text style={[styles.caption, { color: theme.muted }]}>
              {exercise.sets} × {exercise.reps}
            </Text>
            {lastLoads[exercise.name] ? (
              <Text style={[styles.caption, { color: theme.blue }]}>
                Da última vez: {formatLastLoad(lastLoads[exercise.name])}
              </Text>
            ) : null}
          </View>
          {exercises[ei].sets.map((set, i) => {
            const current = save !== 'saved' && isCurrent(ei, i);
            return (
              <View
                key={i}
                testID={`serie-${exercise.id}-${i}`}
                accessibilityState={{ selected: current }}
                style={[
                  styles.setRow,
                  current && { backgroundColor: theme.tint },
                ]}
              >
                <Text
                  style={[
                    styles.setNumber,
                    { color: current ? theme.blue : theme.muted },
                  ]}
                >
                  {i + 1}
                </Text>
                <TextInput
                  accessibilityLabel={`Carga da série ${i + 1} de ${exercise.name}`}
                  placeholder={
                    lastLoads[exercise.name]
                      ? formatNumber(lastLoads[exercise.name].kg)
                      : 'kg'
                  }
                  placeholderTextColor={theme.muted}
                  keyboardType="decimal-pad"
                  value={set.kg}
                  editable={save !== 'saved'}
                  onChangeText={(kg) => update(exercise.id, i, { kg })}
                  style={[
                    styles.input,
                    { backgroundColor: theme.fill, color: theme.ink },
                  ]}
                />
                <TextInput
                  accessibilityLabel={`Repetições da série ${i + 1} de ${exercise.name}`}
                  placeholder={exercise.reps}
                  placeholderTextColor={theme.muted}
                  keyboardType="number-pad"
                  value={set.reps}
                  editable={save !== 'saved'}
                  onChangeText={(reps) => update(exercise.id, i, { reps })}
                  style={[
                    styles.input,
                    { backgroundColor: theme.fill, color: theme.ink },
                  ]}
                />
                <SetCheck
                  label={`Concluir série ${i + 1} de ${exercise.name}`}
                  checked={set.done}
                  disabled={save === 'saved'}
                  onToggle={() => {
                    update(exercise.id, i, { done: !set.done });
                    if (!set.done) {
                      setRestAt(ei);
                      setRest((n) => n + 1);
                    }
                  }}
                />
              </View>
            );
          })}
          {rest > 0 && restAt === ei && save !== 'saved' ? (
            <RestTimer key={rest} onDone={endRest} />
          ) : null}
        </Card>
      ))}

      {save === 'error' ? (
        <ErrorText>Não foi possível salvar o treino. Tente de novo.</ErrorText>
      ) : null}
      {save === 'saved' ? (
        <Text
          accessibilityRole="alert"
          style={[styles.done, { color: theme.sucesso }]}
        >
          Treino concluído!
        </Text>
      ) : (
        <Button
          title="Concluir treino"
          onPress={finish}
          loading={save === 'saving'}
          disabled={!progress.complete}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.md },
  progress: { gap: space.xs },
  caption: { ...type.caption },
  exercise: { ...type.headline },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.xs,
    borderRadius: radius.md,
  },
  setNumber: {
    width: space.xl,
    textAlign: 'center',
    ...numberType.m,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: touchTarget,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    ...type.headline,
  },
  done: { ...type.title, textAlign: 'center' },
});
