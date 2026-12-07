import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { weekDates, weekdayOf } from '../../src/domain/workout';
import { usePlan } from '../../src/features/workout/usePlan';
import {
  fonts,
  numberType,
  radius,
  space,
  touchTarget,
  type,
  useTheme,
} from '../../src/lib/theme';
import { todayKey } from '../../src/lib/time';
import { Card } from '../../src/lib/ui/Card';
import { EmptyState } from '../../src/lib/ui/EmptyState';
import { ErrorState } from '../../src/lib/ui/ErrorState';
import { ListRow } from '../../src/lib/ui/ListRow';
import { Screen } from '../../src/lib/ui/Screen';
import { Skeleton } from '../../src/lib/ui/Skeleton';

const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export default function Plano() {
  const theme = useTheme();
  const plan = usePlan();
  const [today] = useState(() => weekdayOf(todayKey()));
  const [week] = useState(() => weekDates(todayKey()));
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
    const day = plan.state.data.days.find((d) => d.weekday === selected);
    content =
      day && day.exercises.length > 0 ? (
        <View style={styles.section}>
          <Text
            accessibilityRole="header"
            style={[styles.dayName, { color: theme.ink }]}
          >
            {day.name}
          </Text>
          <Card>
            {day.exercises.map((exercise) => (
              <ListRow
                key={exercise.id}
                title={exercise.name}
                value={`${exercise.sets} × ${exercise.reps}`}
              />
            ))}
          </Card>
        </View>
      ) : (
        <EmptyState
          icon="moon-outline"
          title="Dia de descanso"
          message="Recuperar também faz parte do treino."
        />
      );
  }

  return (
    <Screen title="Plano">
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
  section: { gap: space.sm },
  dayName: { ...type.title },
});
