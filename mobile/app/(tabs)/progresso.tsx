import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatInt, formatNumber, shortDate } from '../../src/domain/format';
import { dayKey } from '../../src/domain/streak';
import { rangeStart, sortByDate, weightChange } from '../../src/domain/weight';
import { ACHIEVEMENTS } from '../../src/features/progress/achievements';
import { WeightChart } from '../../src/features/weight/WeightChart';
import {
  progressOf,
  useProgress,
  type ProgressData,
} from '../../src/features/progress/useProgress';
import {
  fonts,
  labelType,
  numberType,
  radius,
  space,
  type,
  useTheme,
} from '../../src/lib/theme';
import { deviceTimeZone, todayKey } from '../../src/lib/time';
import { ErrorState } from '../../src/lib/ui/ErrorState';
import { Icon } from '../../src/lib/ui/Icon';
import { PulseProgress } from '../../src/lib/ui/PulseProgress';
import { Screen } from '../../src/lib/ui/Screen';
import { Skeleton } from '../../src/lib/ui/Skeleton';

const days = (n: number) => (n === 1 ? '1 dia' : `${n} dias`);

export default function Progresso() {
  const theme = useTheme();
  const [today] = useState(todayKey);
  const progress = useProgress();
  const { refresh } = progress;

  // Ao voltar para a aba, busca de novo (ex.: conquista desbloqueada no treino de hoje).
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      refresh();
    }, [refresh]),
  );

  let content;
  if (progress.state.status === 'loading') {
    content = (
      <>
        <Skeleton height={160} />
        <Skeleton height={96} />
      </>
    );
  } else if (progress.state.status === 'error') {
    content = (
      <ErrorState
        message="Não foi possível carregar o progresso. Verifique sua conexão."
        onRetry={progress.retry}
      />
    );
  } else {
    content = <Content data={progress.state.data} today={today} />;
  }

  return (
    <Screen
      title="Progresso"
      headerRight={
        progress.state.status === 'ready' ? (
          <Text style={[labelType, { color: theme.muted }]}>
            {formatInt(progressOf(progress.state.data, today).xp)} XP
          </Text>
        ) : null
      }
    >
      {content}
    </Screen>
  );
}

function Content({ data, today }: { data: ProgressData; today: string }) {
  const theme = useTheme();
  const router = useRouter();
  const { level, streak, bestStreak, workouts } = progressOf(data, today);
  const unlocked = new Map(
    data.achievements.map((a) => [a.code, a.unlockedAt]),
  );
  const zone = deviceTimeZone();
  const weights = sortByDate(data.weights);
  const last = weights.at(-1);
  const quarter = weights.filter(
    (w) => w.date >= (rangeStart(today, '90d') as string),
  );
  const change =
    quarter.length >= 2 ? `${weightChange(quarter).text} em 90 dias` : null;

  return (
    <>
      <View style={styles.level}>
        <View style={styles.levelHead}>
          <View style={styles.levelTexts}>
            <Text style={[labelType, { color: theme.blue }]}>
              Nível {level.index + 1}
            </Text>
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.levelName, { color: theme.ink }]}
            >
              {level.name}
            </Text>
          </View>
          <Text style={[styles.toNext, { color: theme.muted }]}>
            {level.next
              ? `${formatInt(level.xpToNext)} XP para ${level.next.name}`
              : 'Nível máximo'}
          </Text>
        </View>
        <PulseProgress label="Progresso do nível" value={level.pct} />
        <View style={styles.stats}>
          <Stat
            value={String(streak)}
            caption="dias seguidos"
            a11y={`Sequência atual: ${days(streak)}`}
          />
          <Stat
            value={String(bestStreak)}
            caption="recorde"
            a11y={`Recorde: ${days(bestStreak)}`}
          />
          <Stat
            value={String(workouts)}
            caption="treinos"
            a11y={`Treinos completos: ${workouts}`}
          />
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          last
            ? [`Peso atual: ${formatNumber(last.kg)} kg`, change]
                .filter(Boolean)
                .join('. ')
            : 'Peso: registre o primeiro na aba Peso'
        }
        onPress={() => router.push('/peso')}
        style={({ pressed }) => [
          styles.weight,
          { backgroundColor: theme.card, opacity: pressed ? 0.8 : 1 },
        ]}
      >
        <View style={styles.weightHead}>
          <View>
            <Text style={[styles.caption, { color: theme.muted }]}>Peso</Text>
            <Text style={[styles.weightValue, { color: theme.ink }]}>
              {last ? formatNumber(last.kg) : '—'}
              {last ? (
                <Text style={[styles.unit, { color: theme.muted }]}> kg</Text>
              ) : null}
            </Text>
          </View>
          <Text style={[styles.change, { color: theme.blue }]}>
            {last ? change : 'Registre na aba Peso'}
          </Text>
        </View>
        {quarter.length >= 2 ? <WeightChart entries={quarter} /> : null}
      </Pressable>

      <Text
        accessibilityRole="header"
        style={[labelType, { color: theme.muted }]}
      >
        Conquistas · {unlocked.size} de {ACHIEVEMENTS.length}
      </Text>
      <View style={styles.grid}>
        {ACHIEVEMENTS.map((a) => {
          const at = unlocked.get(a.code);
          const status = at
            ? `Desbloqueada em ${shortDate(dayKey(new Date(at), zone))}`
            : 'Bloqueada';
          const label = at
            ? `${a.name}. ${status}. ${a.description}`
            : `${a.name}. Bloqueada. Para desbloquear: ${a.description}`;
          return (
            <View
              key={a.code}
              accessible
              accessibilityLabel={label}
              accessibilityState={{ disabled: !at }}
              style={styles.badge}
            >
              <View
                style={[
                  styles.badgeTile,
                  at
                    ? { backgroundColor: theme.action }
                    : { backgroundColor: theme.deep, borderColor: theme.line },
                ]}
              >
                <Icon
                  name={at ? 'trophy' : 'lock-closed'}
                  color={at ? theme.onBlue : theme.faint}
                />
              </View>
              <Text
                numberOfLines={2}
                style={[
                  styles.badgeName,
                  { color: at ? theme.ink : theme.muted },
                ]}
              >
                {a.name}
              </Text>
            </View>
          );
        })}
      </View>
    </>
  );
}

function Stat({
  value,
  caption,
  a11y,
}: {
  value: string;
  caption: string;
  a11y: string;
}) {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={a11y}
      style={[styles.stat, { backgroundColor: theme.card }]}
    >
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.statValue, { color: theme.ink }]}
      >
        {value}
      </Text>
      <Text style={[styles.caption, { color: theme.muted }]}>{caption}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  level: { gap: space.md },
  levelHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: space.md,
  },
  levelTexts: { flexShrink: 1 },
  levelName: { ...numberType.l, fontFamily: fonts.displayItalic },
  toNext: { ...type.callout, paddingBottom: space.xs },
  stats: { flexDirection: 'row', gap: space.sm },
  stat: {
    flex: 1,
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.md,
  },
  statValue: { ...numberType.m },
  caption: { ...type.caption },
  weight: { borderRadius: radius.lg, padding: space.lg, gap: space.md },
  weightHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  weightValue: { ...numberType.m },
  unit: { ...type.headline },
  change: { ...type.headline },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: '4%',
    rowGap: space.md,
  },
  badge: { width: '22%', gap: space.xs, alignItems: 'center' },
  badgeTile: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeName: { ...type.caption, textAlign: 'center' },
});
