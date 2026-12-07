import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useRouter } from 'expo-router';

import { shortDate } from '../../src/domain/format';
import { addDays } from '../../src/domain/streak';
import {
  formatLastLoad,
  lastLoads,
  weekDates,
  weekdayOf,
  workoutMinutes,
} from '../../src/domain/workout';
import { getWorkouts, type PlanDay } from '../../src/features/workout/api';
import { usePlan } from '../../src/features/workout/usePlan';
import {
  fonts,
  labelType,
  numberType,
  radius,
  space,
  touchTarget,
  type,
  useTheme,
} from '../../src/lib/theme';
import { todayKey } from '../../src/lib/time';
import { useResource } from '../../src/lib/useResource';
import { Button } from '../../src/lib/ui/Button';
import { Card } from '../../src/lib/ui/Card';
import { ErrorState } from '../../src/lib/ui/ErrorState';
import { Screen } from '../../src/lib/ui/Screen';
import { Skeleton } from '../../src/lib/ui/Skeleton';

const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const FULL = [
  'Domingo',
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
];

/** O próximo dia com exercícios depois de `weekday`, dando a volta na semana. */
function nextTraining(days: PlanDay[], weekday: number) {
  for (let i = 1; i <= 7; i++) {
    const day = days.find((d) => d.weekday === (weekday + i) % 7);
    if (day && day.exercises.length > 0) return day;
  }
  return null;
}

export default function Plano() {
  const theme = useTheme();
  const plan = usePlan();
  const [today] = useState(() => weekdayOf(todayKey()));
  const [week] = useState(() => weekDates(todayKey()));
  const [monday] = useState(() => {
    const key = todayKey();
    return addDays(key, -((weekdayOf(key) + 6) % 7));
  });
  const history = useResource(getWorkouts);
  const router = useRouter();
  const [selected, setSelected] = useState(today);
  const trainingDays = new Set(
    plan.state.status === 'ready'
      ? plan.state.data.days
          .filter((d) => d.exercises.length > 0)
          .map((d) => d.weekday)
      : [],
  );

  let content;
  if (plan.state.status === 'loading') {
    content = <Skeleton height={220} />;
  } else if (plan.state.status === 'error') {
    content = (
      <ErrorState
        message="Não foi possível carregar o treino. Verifique sua conexão."
        onRetry={plan.retry}
      />
    );
  } else {
    const days = plan.state.data.days;
    const day = days.find((d) => d.weekday === selected);
    const when = `${selected === today ? 'Hoje · ' : ''}${FULL[selected]}`;
    const loads =
      history.state.status === 'ready' ? lastLoads(history.state.data) : {};
    if (day && day.exercises.length > 0) {
      const count = day.exercises.length;
      content = (
        <View style={styles.section}>
          <View style={styles.titles}>
            <Text style={[labelType, { color: theme.blue }]}>{when}</Text>
            <Text
              accessibilityRole="header"
              style={[styles.dayName, { color: theme.ink }]}
            >
              {day.name}
            </Text>
            <Text style={[styles.meta, { color: theme.muted }]}>
              {count} {count === 1 ? 'exercício' : 'exercícios'} · cerca de{' '}
              {workoutMinutes(day)} min
            </Text>
          </View>
          <Card>
            {day.exercises.map((exercise, i) => {
              const last = loads[exercise.name];
              const sets = `${exercise.sets} × ${exercise.reps}`;
              return (
                <View
                  key={exercise.id}
                  accessible
                  accessibilityLabel={[
                    `${i + 1}. ${exercise.name}`,
                    sets,
                    last && `da última vez ${formatLastLoad(last)}`,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                  style={styles.row}
                >
                  <Text style={[styles.index, { color: theme.faint }]}>
                    {i + 1}
                  </Text>
                  <View style={styles.rowTexts}>
                    <Text
                      numberOfLines={1}
                      style={[styles.exercise, { color: theme.ink }]}
                    >
                      {exercise.name}
                    </Text>
                    {last ? (
                      <Text style={[styles.meta, { color: theme.muted }]}>
                        Da última vez · {formatLastLoad(last)}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={[styles.sets, { color: theme.ink }]}>
                    {sets}
                  </Text>
                </View>
              );
            })}
          </Card>
          {selected === today ? (
            <Button
              title="Começar treino"
              onPress={() =>
                router.push({ pathname: '/', params: { iniciar: '1' } })
              }
            />
          ) : null}
        </View>
      );
    } else {
      const next = nextTraining(days, selected);
      content = (
        <View style={[styles.rest, { backgroundColor: theme.card }]}>
          <Text style={[labelType, { color: theme.blue }]}>{when}</Text>
          <Text
            accessibilityRole="header"
            style={[styles.dayName, { color: theme.ink }]}
          >
            Dia de descanso
          </Text>
          <Text style={[styles.restText, { color: theme.muted }]}>
            {next
              ? `Recuperar também é treino. O próximo é ${next.name}, na ${FULL[next.weekday].toLowerCase()}.`
              : 'Recuperar também é treino.'}
          </Text>
        </View>
      );
    }
  }

  return (
    <Screen
      title="Plano"
      headerRight={
        <Text style={[labelType, { color: theme.muted }]}>
          Semana de {shortDate(monday)}
        </Text>
      }
    >
      <View style={styles.week}>
        {week.map(({ weekday, date }) => {
          const active = selected === weekday;
          const isToday = weekday === today;
          const training = trainingDays.has(weekday);
          const label = [
            `${DAYS[weekday]}, dia ${date}`,
            isToday && 'hoje',
            training && 'com treino',
          ]
            .filter(Boolean)
            .join(', ');
          return (
            <Pressable
              key={weekday}
              testID={`dia-${date}`}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (!active) Haptics.selectionAsync();
                setSelected(weekday);
              }}
              style={[
                styles.dayButton,
                { backgroundColor: active ? theme.action : theme.card },
                isToday && !active && { borderColor: theme.action },
              ]}
            >
              <Text
                style={[
                  styles.dayLabel,
                  { color: active ? theme.onBlue : theme.muted },
                ]}
              >
                {DAYS[weekday]}
              </Text>
              <Text
                style={[
                  styles.dayDate,
                  { color: active ? theme.onBlue : theme.ink },
                ]}
              >
                {date}
              </Text>
              <View
                style={[
                  styles.dot,
                  training && {
                    backgroundColor: active ? theme.onBlue : theme.blue,
                  },
                ]}
              />
            </Pressable>
          );
        })}
      </View>
      {content}
    </Screen>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', gap: space.xs },
  dayButton: {
    flex: 1,
    minHeight: touchTarget,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    gap: space.xs,
  },
  dayLabel: { ...type.caption, fontFamily: fonts.textSemibold },
  dayDate: { ...numberType.m },
  dot: { width: 6, height: 6, borderRadius: radius.full },
  section: { gap: space.md },
  titles: { gap: space.xs },
  dayName: { ...type.largeTitle, fontFamily: fonts.displayItalic },
  meta: { ...type.caption },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 54,
  },
  index: { ...numberType.m, width: space.lg },
  rowTexts: { flex: 1, minWidth: 0 },
  exercise: { ...type.headline },
  sets: { ...type.headline, fontFamily: fonts.number },
  rest: { borderRadius: radius.lg, padding: space.xl, gap: space.sm },
  restText: { ...type.body },
});
