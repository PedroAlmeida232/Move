import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatNumber } from '../../domain/format';
import {
  formatClock,
  formatLastLoad,
  initialSets,
  setsToPayload,
  workoutProgress,
  type ExerciseSets,
  type LastLoad,
} from '../../domain/workout';
import {
  fonts,
  labelType,
  numberType,
  radius,
  space,
  touchTarget,
  type,
  useTheme,
} from '../../lib/theme';
import { ErrorText } from '../../lib/ui';
import { Button } from '../../lib/ui/Button';
import { Icon } from '../../lib/ui/Icon';
import { percentA11y } from '../../lib/ui/percent';
import { ProgressRing } from '../../lib/ui/ProgressRing';

import { type PlanDay, type WorkoutInput } from './api';
import { SetCheck } from './SetCheck';

export const REST_SECONDS = 90;
const EXTRA_SECONDS = 15;

type Save = 'idle' | 'saving' | 'error' | 'saved';

/** Treino em andamento: um exercício por vez, com o descanso embaixo. */
export function WorkoutSession({
  day,
  lastLoads = {},
  onFinish,
  onExit,
}: {
  day: PlanDay;
  /** Carga da última vez por nome do exercício (a API guarda o nome em cada série). */
  lastLoads?: Record<string, LastLoad>;
  /** Salva o treino; se rejeitar, a tela avisa e deixa tentar de novo. */
  onFinish: (workout: WorkoutInput) => Promise<void>;
  onExit: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [exercises, setExercises] = useState<ExerciseSets[]>(() =>
    day.exercises.map((e) => ({ exerciseId: e.id, sets: initialSets(e.sets) })),
  );
  const [index, setIndex] = useState(0);
  const [save, setSave] = useState<Save>('idle');
  // Muda a cada série marcada, para o descanso recomeçar do zero.
  const [rest, setRest] = useState(0);
  const endRest = useCallback(() => setRest(0), []);
  const progress = workoutProgress(exercises);
  const total = day.exercises.length;
  const exercise = day.exercises[index];
  const sets = exercises[index].sets;
  const current = sets.findIndex((s) => !s.done);
  const last = lastLoads[exercise.name];
  const next = day.exercises[index + 1];
  const saved = save === 'saved';

  function update(i: number, change: Partial<ExerciseSets['sets'][number]>) {
    setExercises((all) =>
      all.map((e, ei) =>
        ei === index
          ? {
              ...e,
              sets: e.sets.map((s, si) => (si === i ? { ...s, ...change } : s)),
            }
          : e,
      ),
    );
  }

  async function finish() {
    setSave('saving');
    try {
      await onFinish({
        performedAt: new Date().toISOString(),
        finished: true,
        sets: setsToPayload(exercises),
      });
      setSave('saved');
    } catch {
      setSave('error');
    }
  }

  let panel;
  if (saved) {
    panel = (
      <Text
        accessibilityRole="alert"
        style={[styles.done, { color: theme.sucesso }]}
      >
        Treino concluído!
      </Text>
    );
  } else if (rest > 0) {
    panel = <RestPanel key={rest} onDone={endRest} />;
  } else {
    panel = (
      <View style={styles.idle}>
        {next ? (
          <View>
            <Text style={[labelType, { color: theme.muted }]}>Próximo</Text>
            <Text style={[styles.nextName, { color: theme.ink }]}>
              {next.name} · {next.sets} × {next.reps}
            </Text>
          </View>
        ) : null}
        {save === 'error' ? (
          <ErrorText>
            Não foi possível salvar o treino. Tente de novo.
          </ErrorText>
        ) : null}
        <View style={styles.actions}>
          {index > 0 ? (
            <View style={styles.action}>
              <Button
                title="Anterior"
                label="Exercício anterior"
                variant="secondary"
                onPress={() => setIndex(index - 1)}
              />
            </View>
          ) : null}
          <View style={styles.action}>
            {next ? (
              <Button
                title="Próximo"
                label="Próximo exercício"
                onPress={() => setIndex(index + 1)}
              />
            ) : (
              <Button
                title="Concluir treino"
                onPress={finish}
                loading={save === 'saving'}
                disabled={!progress.complete}
              />
            )}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.md, paddingBottom: space.xl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar para Hoje"
            onPress={onExit}
            hitSlop={8}
            style={[styles.round, { backgroundColor: theme.card }]}
          >
            <Icon name="chevron-back" color={theme.ink} />
          </Pressable>
          <Text
            numberOfLines={1}
            style={[styles.dayName, { color: theme.ink }]}
          >
            {day.name}
          </Text>
          <Text style={[styles.counter, { color: theme.muted }]}>
            {index + 1}/{total}
          </Text>
        </View>

        <View
          {...percentA11y('Progresso do treino', progress.pct)}
          style={styles.segments}
        >
          {day.exercises.map((e, ei) => (
            <View
              key={e.id}
              style={[
                styles.segment,
                {
                  backgroundColor:
                    ei === index
                      ? theme.blue
                      : exercises[ei].sets.every((s) => s.done)
                        ? theme.action
                        : theme.line,
                },
              ]}
            />
          ))}
        </View>

        <View style={styles.titles}>
          <Text style={[labelType, { color: theme.muted }]}>
            Exercício {index + 1} de {total}
          </Text>
          <Text
            accessibilityRole="header"
            style={[styles.name, { color: theme.ink }]}
          >
            {exercise.name}
          </Text>
          {last ? (
            <Text style={[styles.last, { color: theme.blue }]}>
              Da última vez · {formatLastLoad(last)}
            </Text>
          ) : null}
        </View>

        <View style={styles.columns}>
          <Text style={[labelType, styles.colSet, { color: theme.muted }]}>
            Série
          </Text>
          <Text style={[labelType, styles.colInput, { color: theme.muted }]}>
            Carga
          </Text>
          <Text style={[labelType, styles.colInput, { color: theme.muted }]}>
            Reps
          </Text>
          <View style={styles.colCheck} />
        </View>
        {sets.map((set, i) => {
          const isCurrent = !saved && i === current;
          return (
            <View
              key={`${exercise.id}-${i}`}
              testID={`serie-${exercise.id}-${i}`}
              accessibilityState={{ selected: isCurrent }}
              style={[
                styles.row,
                isCurrent && {
                  backgroundColor: theme.card,
                  borderColor: theme.action,
                },
              ]}
            >
              <Text
                style={[
                  styles.setNumber,
                  styles.colSet,
                  { color: theme.muted },
                ]}
              >
                {i + 1}
              </Text>
              <TextInput
                accessibilityLabel={`Carga da série ${i + 1} de ${exercise.name}`}
                placeholder={last ? formatNumber(last.kg) : 'kg'}
                placeholderTextColor={theme.faint}
                keyboardType="decimal-pad"
                value={set.kg}
                editable={!saved}
                onChangeText={(kg) => update(i, { kg })}
                style={[
                  styles.input,
                  styles.colInput,
                  { color: set.done ? theme.muted : theme.ink },
                ]}
              />
              <TextInput
                accessibilityLabel={`Repetições da série ${i + 1} de ${exercise.name}`}
                placeholder={exercise.reps}
                placeholderTextColor={theme.faint}
                keyboardType="number-pad"
                value={set.reps}
                editable={!saved}
                onChangeText={(reps) => update(i, { reps })}
                style={[
                  styles.input,
                  styles.colInput,
                  { color: set.done ? theme.muted : theme.ink },
                ]}
              />
              <View style={styles.colCheck}>
                <SetCheck
                  label={`Concluir série ${i + 1} de ${exercise.name}`}
                  checked={set.done}
                  disabled={saved}
                  onToggle={() => {
                    update(i, { done: !set.done });
                    if (!set.done) setRest((n) => n + 1);
                  }}
                />
              </View>
            </View>
          );
        })}
      </ScrollView>

      <View
        style={[
          styles.panel,
          {
            backgroundColor: theme.card,
            borderColor: theme.line,
            marginBottom: insets.bottom + space.md,
          },
        ]}
      >
        {panel}
      </View>
    </View>
  );
}

/** Descanso entre séries: anel que esvazia, +15 s e Pular. Vibra ao terminar. */
function RestPanel({ onDone }: { onDone: () => void }) {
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
    <View style={styles.rest}>
      <View style={styles.restTop}>
        <ProgressRing
          label="Descanso restante"
          value={(left / total) * 100}
          size={104}
        >
          <Text
            accessibilityRole="timer"
            accessibilityLabel={`Descanso: ${formatClock(left)}`}
            accessibilityLiveRegion="polite"
            style={[styles.clock, { color: theme.ink }]}
          >
            {formatClock(left)}
          </Text>
        </ProgressRing>
        <View style={styles.restTexts}>
          <Text style={[labelType, { color: theme.blue }]}>Descanso</Text>
          <Text style={[styles.breathe, { color: theme.ink }]}>
            Respire. Próxima série já já.
          </Text>
        </View>
      </View>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button
            title="+15 s"
            label="Mais 15 segundos"
            variant="secondary"
            onPress={() => {
              setLeft((s) => s + EXTRA_SECONDS);
              setTotal((t) => t + EXTRA_SECONDS);
            }}
          />
        </View>
        <View style={styles.action}>
          <Button title="Pular descanso" onPress={onDone} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: space.lg, gap: space.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  round: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayName: {
    flex: 1,
    textAlign: 'center',
    ...type.headline,
    fontFamily: fonts.textSemibold,
  },
  counter: { width: touchTarget, textAlign: 'right', ...numberType.m },
  segments: { flexDirection: 'row', gap: space.xs },
  segment: { flex: 1, height: 4, borderRadius: radius.full },
  titles: { gap: space.xs, marginTop: space.md },
  name: { ...type.largeTitle, fontFamily: fonts.displayItalic },
  last: { ...type.callout },
  columns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.md,
    marginTop: space.md,
  },
  colSet: { width: touchTarget },
  colInput: { flex: 1, minWidth: 0 },
  colCheck: { width: touchTarget, alignItems: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 64,
    paddingHorizontal: space.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  setNumber: { ...numberType.m },
  input: { ...numberType.m, minHeight: touchTarget },
  panel: {
    marginHorizontal: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: space.lg,
  },
  idle: { gap: space.md },
  nextName: { ...type.headline, fontFamily: fonts.display },
  actions: { flexDirection: 'row', gap: space.sm },
  action: { flex: 1 },
  done: { ...type.title, textAlign: 'center' },
  rest: { gap: space.md },
  restTop: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  restTexts: { flex: 1, gap: space.xs },
  breathe: { ...type.headline, fontFamily: fonts.display },
  clock: { ...numberType.m },
});
