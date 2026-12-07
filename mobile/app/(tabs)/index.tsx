import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { formatInt, formatNumber } from '../../src/domain/format';
import { dayLabel, dayMissions, greeting } from '../../src/domain/today';
import { rangeStart, sortByDate, weightChange } from '../../src/domain/weight';
import type { LevelInfo } from '../../src/domain/level';
import { lastLoads, weekdayOf } from '../../src/domain/workout';
import { LevelUp } from '../../src/features/progress/LevelUp';
import {
  progressOf,
  useProgress,
  withSession,
  type ProgressData,
} from '../../src/features/progress/useProgress';
import {
  TodayBento,
  type BentoTile,
} from '../../src/features/today/TodayBento';
import { TodayHero } from '../../src/features/today/TodayHero';
import { WorkoutCard } from '../../src/features/today/WorkoutCard';
import type { Plan, WorkoutInput } from '../../src/features/workout/api';
import { TodayWorkout } from '../../src/features/workout/TodayWorkout';
import { usePlan } from '../../src/features/workout/usePlan';
import { useDisplayName } from '../../src/lib/auth';
import { deviceTimeZone, todayKey } from '../../src/lib/time';
import { EmptyState } from '../../src/lib/ui/EmptyState';
import { ErrorState } from '../../src/lib/ui/ErrorState';
import { Screen } from '../../src/lib/ui/Screen';
import { SettingsButton } from '../../src/lib/ui/SettingsButton';
import { Skeleton } from '../../src/lib/ui/Skeleton';

function missionsOf(data: ProgressData, plan: Plan, today: string) {
  const day = plan.days.find((d) => d.weekday === weekdayOf(today));
  return dayMissions({
    today,
    timeZone: deviceTimeZone(),
    trainingDay: !!day && day.exercises.length > 0,
    sessions: data.sessions,
    meals: data.meals.meals,
    weights: data.weights,
    proteinGoal: data.meals.goals.protein,
  });
}

function tilesOf(
  data: ProgressData,
  p: { streak: number; bestStreak: number; level: LevelInfo },
  today: string,
): BentoTile[] {
  const kcal = data.meals.meals
    .filter((m) => m.date === today)
    .reduce((sum, m) => sum + m.kcal, 0);
  const goal = data.meals.goals.kcal;
  const weights = sortByDate(data.weights);
  const last = weights.at(-1);
  const month = weights.filter(
    (w) => w.date >= (rangeStart(today, '30d') as string),
  );
  const change =
    month.length >= 2 ? `${weightChange(month).text} em 30 dias` : undefined;
  const dias = p.streak === 1 ? 'dia' : 'dias';
  const { level } = p;
  const nextText = level.next
    ? `${level.pct}% para ${level.next.name}`
    : 'Nível máximo';
  return [
    {
      label: 'Sequência',
      value: String(p.streak),
      unit: dias,
      detail: `Recorde: ${p.bestStreak}`,
      a11y: `Sequência: ${p.streak} ${dias}. Recorde: ${p.bestStreak}`,
      href: '/progresso',
    },
    {
      label: 'Calorias',
      value: formatInt(kcal),
      bar: goal > 0 ? (kcal / goal) * 100 : 0,
      a11y: `Calorias: ${formatInt(kcal)} de ${formatInt(goal)} kcal`,
      href: '/dieta',
    },
    last
      ? {
          label: 'Peso',
          value: formatNumber(last.kg),
          unit: 'kg',
          detail: change,
          highlight: true,
          a11y: [`Peso: ${formatNumber(last.kg)} kg`, change]
            .filter(Boolean)
            .join('. '),
          href: '/peso',
        }
      : {
          label: 'Peso',
          value: '—',
          detail: 'Registre na aba Peso',
          a11y: 'Peso: registrar',
          href: '/peso',
        },
    {
      label: `Nível ${level.index + 1}`,
      value: level.name,
      word: true,
      detail: nextText,
      a11y: `Nível ${level.index + 1}: ${level.name}. ${nextText}`,
      href: '/progresso',
    },
  ];
}

export default function Hoje() {
  // O treino vem primeiro: é o que a pessoa veio fazer.
  const plan = usePlan();
  const progress = useProgress();
  const name = useDisplayName();
  const [todayDate] = useState(todayKey);
  const [hour] = useState(() => new Date().getHours());
  const [startedHere, setStarted] = useState(false);
  // "Começar treino" no Plano abre o Hoje com ?iniciar=1.
  const { iniciar } = useLocalSearchParams<{ iniciar?: string }>();
  const started = startedHere || iniciar === '1';
  const [newLevel, setNewLevel] = useState<string | null>(null);

  // Compara o nível antes e depois do treino salvo. Sem histórico carregado, não celebra.
  function onFinished(workout: WorkoutInput) {
    if (progress.state.status !== 'ready') return;
    const data = progress.state.data;
    const before = progressOf(data, todayDate).level;
    const after = progressOf(withSession(data, workout), todayDate).level;
    progress.update((current) => withSession(current, workout));
    if (after.index > before.index) {
      setNewLevel(after.name);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }

  // Missões e resumo: se o histórico falhar, somem sem atrapalhar o treino.
  let hero = null;
  let bento = null;
  if (progress.state.status === 'loading') {
    hero = <Skeleton height={160} />;
  } else if (
    progress.state.status === 'ready' &&
    plan.state.status === 'ready'
  ) {
    const data = progress.state.data;
    const p = progressOf(data, todayDate);
    hero = (
      <TodayHero missions={missionsOf(data, plan.state.data, todayDate)} />
    );
    bento = <TodayBento tiles={tilesOf(data, p, todayDate)} />;
  }

  let workout = null;
  if (plan.state.status === 'loading') {
    workout = <Skeleton height={140} />;
  } else if (plan.state.status === 'error') {
    workout = (
      <ErrorState
        message="Não foi possível carregar o treino. Verifique sua conexão."
        onRetry={plan.retry}
      />
    );
  } else if (plan.state.data.days.length === 0) {
    workout = (
      <EmptyState
        icon="barbell-outline"
        title="Sem plano"
        message="Você ainda não tem um plano de treino."
      />
    );
  } else {
    const day = plan.state.data.days.find(
      (d) => d.weekday === weekdayOf(todayDate),
    );
    if (!day || day.exercises.length === 0) {
      workout = (
        <EmptyState
          icon="moon-outline"
          title="Dia de descanso"
          message="Recuperar também faz parte do treino."
        />
      );
    } else {
      const doneToday =
        progress.state.status === 'ready' &&
        missionsOf(progress.state.data, plan.state.data, todayDate)[0].done;
      workout = (
        <>
          <WorkoutCard
            day={day}
            doneToday={doneToday}
            onStart={started ? undefined : () => setStarted(true)}
          />
          {started ? (
            <TodayWorkout
              key={day.weekday}
              day={day}
              onFinished={onFinished}
              lastLoads={
                progress.state.status === 'ready'
                  ? lastLoads(progress.state.data.sessions)
                  : undefined
              }
            />
          ) : null}
        </>
      );
    }
  }

  return (
    <Screen
      title={greeting(hour, name)}
      eyebrow={dayLabel(todayDate)}
      headerRight={
        <SettingsButton initial={name?.trim().charAt(0).toUpperCase()} />
      }
    >
      {hero}
      {workout}
      {bento}
      <LevelUp level={newLevel} onClose={() => setNewLevel(null)} />
    </Screen>
  );
}
