import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { dayMonth, formatInt, formatNumber } from '../src/domain/format';
import {
  QUESTION_COUNT,
  SPLIT_INFO,
  WEEK_ORDER,
  adjust,
  autoAdvances,
  canContinue,
  chooseGoal,
  daysHint,
  initialAnswers,
  minutesLabel,
  nextStep,
  placeText,
  planSummary,
  prevStep,
  questionNumber,
  splitWeek,
  toProfile,
  toggleDay,
  toggleLimit,
  togglePain,
  type Answers,
  type Step,
} from '../src/domain/onboarding';
import {
  dailyGoals,
  hasTargetWeight,
  recommendedSplit,
  resolveSplit,
  targetDate,
  validTarget,
  weeklyRate,
  weeksToTarget,
  type Activity,
  type Equipment,
  type Goal,
  type Level,
  type Pace,
  type Place,
  type Profile,
  type Region,
  type Split,
} from '../src/domain/profile';
import { saveOnboarding, skipOnboarding } from '../src/features/onboarding/api';
import { useOnboarding } from '../src/features/onboarding/OnboardingGate';
import {
  BodyMap,
  Caps,
  ChoiceCard,
  ForecastChart,
  GeneratingList,
  Glyph,
  Meter,
  Pill,
  QuestionTitle,
  REGION_LABEL,
  RoundButton,
  Segments,
  WeightRuler,
  Wheel,
} from '../src/features/onboarding/parts';
import { useAppear } from '../src/lib/motion';
import {
  fonts,
  numberType,
  radius,
  space,
  touchTarget,
  type,
  useTheme,
} from '../src/lib/theme';
import { todayKey } from '../src/lib/time';
import { Button } from '../src/lib/ui/Button';
import { Icon } from '../src/lib/ui/Icon';
import { PulseProgress } from '../src/lib/ui/PulseProgress';

/** Espera depois de um toque antes de passar para a próxima pergunta. */
const AUTO_MS = 420;

const GOALS: {
  value: Goal;
  title: string;
  sub: string;
  d: string;
  w: number;
}[] = [
  {
    value: 'perder',
    title: 'Perder gordura',
    sub: 'Comer um pouco menos, sem perder músculo',
    d: 'M2 5 H9 L13 2 L17 11 L21 8 L27 16 L31 13 L37 21 H46',
    w: 2.6,
  },
  {
    value: 'ganhar',
    title: 'Ganhar massa muscular',
    sub: 'Comer um pouco mais, foco em hipertrofia',
    d: 'M7 21V17 M15 21V13 M23 21V10 M31 21V6 M39 21V3',
    w: 4.2,
  },
  {
    value: 'forca',
    title: 'Ficar mais forte',
    sub: 'Mais carga a cada semana',
    d: 'M2 21 H15 L21 2 L27 21 H46',
    w: 3.6,
  },
  {
    value: 'condicionamento',
    title: 'Ter mais fôlego',
    sub: 'Resistência para o dia a dia',
    d: 'M2 12 H7 L10 4 L13 20 L16 12 H20 L23 4 L26 20 L29 12 H33 L36 4 L39 20 L42 12 H46',
    w: 2.4,
  },
  {
    value: 'saude',
    title: 'Manter a forma',
    sub: 'Rotina equilibrada, sem dieta',
    d: 'M2 12 C8 3 14 3 18 12 S28 21 34 12 S42 3 46 12',
    w: 2.8,
  },
];

const ACTIVITIES: { value: Activity; title: string; sub: string }[] = [
  {
    value: 'sentado',
    title: 'Mais sentado',
    sub: 'Escritório, estudo, home office',
  },
  {
    value: 'misto',
    title: 'Em pé parte do dia',
    sub: 'Professor, vendedor, atendimento',
  },
  {
    value: 'ativo',
    title: 'Em movimento o dia todo',
    sub: 'Entregas, obra, trabalho braçal',
  },
];

const LEVELS: { value: Level; title: string; sub: string }[] = [
  {
    value: 'iniciante',
    title: 'Estou começando',
    sub: 'Nunca treinei ou parei há mais de 6 meses',
  },
  {
    value: 'basico',
    title: 'Menos de 1 ano',
    sub: 'Já conheço os exercícios principais',
  },
  {
    value: 'intermediario',
    title: 'De 1 a 3 anos',
    sub: 'Treino com regularidade e controlo cargas',
  },
  {
    value: 'avancado',
    title: 'Mais de 3 anos',
    sub: 'Quero volume e progressão',
  },
];

const PLACES: { value: Place; title: string; sub: string; d: string }[] = [
  {
    value: 'academia',
    title: 'Academia',
    sub: 'Máquinas, barras e halteres',
    d: 'M6 24H58 M13 13V35 M20 8V40 M44 8V40 M51 13V35',
  },
  {
    value: 'casa-equip',
    title: 'Em casa',
    sub: 'Com alguns equipamentos',
    d: 'M8 26L32 6l24 20 M14 21V44H50V21 M24 34H40 M24 29V39 M40 29V39',
  },
  {
    value: 'casa-livre',
    title: 'Em casa',
    sub: 'Só com o peso do corpo',
    d: 'M8 26L32 6l24 20 M14 21V44H50V21 M32 25.5a3.5 3.5 0 1 0 .01 0 M32 31V38 M26 34l6-3 6 3 M28 44l4-6 4 6',
  },
  {
    value: 'livre',
    title: 'Ao ar livre',
    sub: 'Parque, praça ou rua',
    d: 'M2 44C14 30 24 30 34 38S52 34 62 26 M46 14a6 6 0 1 0 .01 0',
  },
];

const EQUIPMENT: { value: Equipment; label: string }[] = [
  { value: 'halteres', label: 'Halteres' },
  { value: 'elasticos', label: 'Elásticos' },
  { value: 'barra', label: 'Barra fixa' },
  { value: 'kettlebell', label: 'Kettlebell' },
  { value: 'banco', label: 'Banco' },
  { value: 'corda', label: 'Corda' },
];

const DAY_LABEL: Record<number, [string, string]> = {
  0: ['Dom', 'Domingo'],
  1: ['Seg', 'Segunda'],
  2: ['Ter', 'Terça'],
  3: ['Qua', 'Quarta'],
  4: ['Qui', 'Quinta'],
  5: ['Sex', 'Sexta'],
  6: ['Sáb', 'Sábado'],
};

const SPLITS: { value: Split | 'auto'; title: string }[] = [
  { value: 'auto', title: 'Deixa o Move escolher' },
  { value: 'corpo', title: 'Corpo inteiro' },
  { value: 'supinf', title: 'Superior e inferior' },
  { value: 'ppl', title: 'Empurrar, puxar e pernas' },
  { value: 'grupo', title: 'Um grupo por dia' },
];

const PACES: Pace[] = ['tranquilo', 'moderado', 'acelerado'];

const kgPerWeek = (rate: number) => `${formatNumber(rate)} kg/sem`;

function titleFor(
  step: Step,
  a: Answers,
  today: string,
): [string, string, string, string] {
  switch (step) {
    case 'objetivo':
      return [
        'Qual é o seu ',
        'objetivo',
        '?',
        'Ele define suas metas de comida e o estilo do treino.',
      ];
    case 'voce':
      return [
        'Um pouco ',
        'sobre você',
        '',
        'Para estimar quanta energia o seu corpo gasta por dia.',
      ];
    case 'peso':
      return [
        'Quanto você ',
        'pesa',
        ' hoje?',
        'Arraste a régua. Vale o número da última balança.',
      ];
    case 'previsao': {
      const weeks = forecastWeeks(a);
      return [
        'Você chega a ',
        `${formatNumber(a.targetKg)} kg`,
        ` em ${weeks} semanas.`,
        `Por volta de ${dayMonth(targetDate(today, weeks))}. Escolha o ritmo que cabe na sua vida.`,
      ];
    }
    case 'rotina':
      return [
        'Fora do treino, seu dia é ',
        'parado',
        ' ou agitado?',
        'Quem se mexe mais gasta mais calorias, mesmo sem treinar.',
      ];
    case 'experiencia':
      return [
        'Há quanto tempo você ',
        'treina',
        '?',
        'Ajustamos exercícios, séries e cargas iniciais.',
      ];
    case 'local':
      return [
        'Onde vai ser o ',
        'treino',
        '?',
        'Só entram exercícios que cabem no seu espaço.',
      ];
    case 'agenda':
      return [
        'Qual é o seu ',
        'ritmo',
        ' na semana?',
        'Toque nos dias em que dá para treinar de verdade.',
      ];
    case 'treino':
      return [
        'Como dividir os ',
        'treinos',
        '?',
        'Assim fica a sua semana em cada opção.',
      ];
    default:
      return [
        'Alguma ',
        'dor',
        ' que devemos respeitar?',
        'Trocamos os exercícios que forçam esses pontos.',
      ];
  }
}

/** Semanas até a meta só com o que a previsão usa (objetivo, pesos e ritmo). */
function forecastWeeks(a: Answers): number {
  const goal = a.goal ?? 'saude';
  return weeksToTarget({
    goal,
    weightKg: a.weightKg,
    targetKg: a.targetKg,
    pace: a.pace,
  } as Profile);
}

export default function PrimeiroAcesso() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { finish } = useOnboarding();
  const [today] = useState(todayKey);
  const [step, setStep] = useState<Step>('inicio');
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [gen, setGen] = useState(0);
  const [save, setSave] = useState<'salvando' | 'ok' | 'erro'>('salvando');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const profile = useMemo(() => toProfile(answers), [answers]);

  const startGenerating = (a: Answers) => {
    setGen(0);
    setSave('salvando');
    setStep('gerando');
    saveOnboarding(toProfile(a)!, today).then(
      () => setSave('ok'),
      () => setSave('erro'),
    );
  };

  const go = (target: Step | null, a: Answers) => {
    clearTimeout(timer.current);
    if (target === 'gerando') startGenerating(a);
    else if (target) setStep(target);
  };

  // A lista da montagem anda sozinha; o plano pronto aparece quando ela acaba e o salvamento deu certo.
  useEffect(() => {
    if (step !== 'gerando') return;
    if (gen >= 4) return;
    const t = setTimeout(() => setGen(gen + 1), gen === 3 ? 500 : 700);
    return () => clearTimeout(t);
  }, [step, gen]);

  const choose = (next: Answers) => {
    clearTimeout(timer.current);
    setAnswers(next);
    if (autoAdvances(step, next))
      timer.current = setTimeout(() => go(nextStep(step, next), next), AUTO_MS);
  };

  const skip = async () => {
    clearTimeout(timer.current);
    try {
      await skipOnboarding();
    } catch {
      // Sem rede: na próxima vez o app pergunta de novo.
    }
    finish();
  };

  if (step === 'inicio')
    return <Welcome onStart={() => setStep('objetivo')} onSkip={skip} />;
  if (step === 'gerando' && gen === 4 && save === 'ok' && profile)
    return (
      <Ready
        profile={profile}
        onStart={finish}
        onReview={() => setStep('objetivo')}
      />
    );
  if (step === 'gerando')
    return (
      <Generating
        answers={answers}
        done={gen}
        failed={gen === 4 && save === 'erro'}
        onRetry={() => startGenerating(answers)}
      />
    );

  const n = questionNumber(step);
  const [a, b, c, sub] = titleFor(step, answers, today);
  const can = canContinue(step, answers);
  const auto = autoAdvances(step, answers);
  const set = (patch: Partial<Answers>) => choose({ ...answers, ...patch });

  return (
    <View style={[styles.fill, { backgroundColor: theme.bg }]}>
      <View style={[styles.top, { paddingTop: insets.top + space.xs }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={() => go(prevStep(step, answers), answers)}
          style={styles.iconButton}
        >
          <Icon name="chevron-back" color={theme.ink} />
        </Pressable>
        <View style={styles.progress}>
          <PulseProgress
            label="Progresso"
            value={(n / QUESTION_COUNT) * 100}
            count={QUESTION_COUNT}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pular"
          onPress={skip}
          style={styles.skip}
        >
          <Text style={[type.headline, { color: theme.muted }]}>Pular</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 120 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Appear key={step}>
          <QuestionTitle a={a} b={b} c={c} sub={sub} />
          <StepBody step={step} answers={answers} set={set} today={today} />
        </Appear>
      </ScrollView>

      <View
        style={[
          styles.bottom,
          {
            paddingBottom: insets.bottom + space.md,
            backgroundColor: theme.bg,
          },
        ]}
      >
        {auto ? (
          <Text style={[type.caption, styles.center, { color: theme.muted }]}>
            Toque numa opção para seguir
          </Text>
        ) : (
          <Button
            title={step === 'limites' ? 'Montar meu plano' : 'Continuar'}
            disabled={!can}
            onPress={() => go(nextStep(step, answers), answers)}
          />
        )}
      </View>
    </View>
  );
}

/** Cada passo entra com um deslize curto; com movimento reduzido, aparece direto. */
function Appear({ children }: { children: ReactNode }) {
  const v = useAppear();
  return (
    <Animated.View
      style={[
        styles.body,
        {
          opacity: v,
          transform: [
            {
              translateY: v.interpolate({
                inputRange: [0, 1],
                outputRange: [16, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

function StepBody({
  step,
  answers: a,
  set,
  today,
}: {
  step: Step;
  answers: Answers;
  set: (patch: Partial<Answers>) => void;
  today: string;
}) {
  const theme = useTheme();
  switch (step) {
    case 'objetivo':
      return (
        <Group label="Objetivo">
          {GOALS.map((g) => (
            <ChoiceCard
              key={g.value}
              title={g.title}
              sub={g.sub}
              checked={a.goal === g.value}
              onPress={() => set(chooseGoal(a, g.value))}
              art={(color) => (
                <View
                  style={[
                    styles.glyphTile,
                    {
                      backgroundColor:
                        a.goal === g.value ? theme.tint : theme.deep,
                    },
                  ]}
                >
                  <Glyph d={g.d} color={color} stroke={g.w} />
                </View>
              )}
            />
          ))}
        </Group>
      );

    case 'voce':
      return (
        <View style={styles.body}>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Sexo biológico"
            style={styles.row}
          >
            <Pill
              role="radio"
              label="Feminino"
              selected={a.sex === 'f'}
              onPress={() => set({ sex: 'f' })}
            />
            <Pill
              role="radio"
              label="Masculino"
              selected={a.sex === 'm'}
              onPress={() => set({ sex: 'm' })}
            />
          </View>
          <Text style={[type.caption, { color: theme.muted }]}>
            Sexo biológico. Só entra na conta de calorias.
          </Text>
          <Wheel
            label="Idade"
            unit="anos"
            value={a.age}
            min={14}
            max={90}
            onChange={(age) => set({ age })}
          />
          <Wheel
            label="Altura"
            unit="cm"
            value={a.heightCm}
            min={120}
            max={220}
            onChange={(heightCm) => set({ heightCm })}
          />
        </View>
      );

    case 'peso': {
      const withTarget = a.goal !== null && hasTargetWeight(a.goal);
      const ok = a.goal === null || validTarget(a.goal, a.weightKg, a.targetKg);
      const diff = a.targetKg - a.weightKg;
      return (
        <View style={styles.body}>
          <WeightRuler
            value={a.weightKg}
            onChange={(weightKg) => set({ weightKg })}
          />
          {withTarget ? (
            <View style={[styles.goalCard, { backgroundColor: theme.card }]}>
              <View style={styles.goalText}>
                <Text style={[type.headline, { color: theme.ink }]}>
                  E onde quer chegar?
                </Text>
                <View
                  style={[
                    styles.chip,
                    { backgroundColor: ok ? theme.tint : theme.deep },
                  ]}
                >
                  <Text
                    style={[
                      type.caption,
                      { color: ok ? theme.blue : theme.erro },
                    ]}
                  >
                    {ok
                      ? `${diff < 0 ? '−' : '+'}${formatNumber(Math.abs(diff))} kg`
                      : a.goal === 'perder'
                        ? 'Precisa ser menor que hoje'
                        : 'Precisa ser maior que hoje'}
                  </Text>
                </View>
              </View>
              <View style={styles.row}>
                <RoundButton
                  deep
                  label="Diminuir peso desejado"
                  text="−"
                  onPress={() =>
                    set({ targetKg: adjust(a.targetKg, -0.5, 35, 250) })
                  }
                />
                <Text
                  accessibilityLiveRegion="polite"
                  style={[
                    numberType.m,
                    styles.goalNumber,
                    { color: theme.ink },
                  ]}
                >
                  {formatNumber(a.targetKg)}
                </Text>
                <RoundButton
                  deep
                  label="Aumentar peso desejado"
                  text="+"
                  onPress={() =>
                    set({ targetKg: adjust(a.targetKg, 0.5, 35, 250) })
                  }
                />
              </View>
            </View>
          ) : null}
        </View>
      );
    }

    case 'previsao': {
      const goal = a.goal!;
      const weeks = forecastWeeks(a);
      return (
        <View style={styles.body}>
          <ForecastChart
            from={a.weightKg}
            to={a.targetKg}
            label={`Previsão: de ${formatNumber(a.weightKg)} para ${formatNumber(a.targetKg)} kg em ${weeks} semanas`}
            dates={[
              'Hoje',
              dayMonth(targetDate(today, Math.round(weeks / 2))),
              dayMonth(targetDate(today, weeks)),
            ]}
          />
          <Segments
            label="Ritmo"
            value={a.pace}
            onChange={(pace) => set({ pace })}
            options={PACES.map((p) => ({
              value: p,
              label: p[0].toUpperCase() + p.slice(1),
              sub: kgPerWeek(weeklyRate(goal, p)),
            }))}
          />
          <Text style={[type.caption, { color: theme.muted }]}>
            {a.pace === 'acelerado'
              ? 'Mais rápido, porém mais difícil de manter.'
              : a.pace === 'tranquilo'
                ? 'Devagar e constante. O mais fácil de manter.'
                : 'O equilíbrio que recomendamos para a maioria.'}
          </Text>
        </View>
      );
    }

    case 'rotina':
      return (
        <Group label="Dia a dia">
          {ACTIVITIES.map((o, k) => (
            <ChoiceCard
              key={o.value}
              title={o.title}
              sub={o.sub}
              checked={a.activity === o.value}
              onPress={() => set({ activity: o.value })}
              aside={(color) => (
                <Meter
                  level={k + 1}
                  total={3}
                  color={color}
                  checked={a.activity === o.value}
                />
              )}
            />
          ))}
        </Group>
      );

    case 'experiencia':
      return (
        <Group label="Experiência">
          {LEVELS.map((o, k) => (
            <ChoiceCard
              key={o.value}
              title={o.title}
              sub={o.sub}
              checked={a.level === o.value}
              onPress={() => set({ level: o.value })}
              aside={(color) => (
                <Meter
                  level={k + 1}
                  total={4}
                  color={color}
                  checked={a.level === o.value}
                />
              )}
            />
          ))}
        </Group>
      );

    case 'local':
      return (
        <View style={styles.body}>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Onde você treina"
            style={styles.grid}
          >
            {PLACES.map((o) => (
              <View key={o.value} style={styles.half}>
                <ChoiceCard
                  tall
                  title={o.title}
                  sub={o.sub}
                  checked={a.place === o.value}
                  onPress={() => set({ place: o.value })}
                  art={(color) => (
                    <Glyph d={o.d} color={color} width={64} height={48} />
                  )}
                />
              </View>
            ))}
          </View>
          {a.place === 'casa-equip' ? (
            <View style={styles.body}>
              <Caps color={theme.muted}>O que você tem em casa?</Caps>
              <View style={styles.wrap}>
                {EQUIPMENT.map((e) => {
                  const on = a.equipment.includes(e.value);
                  return (
                    <View key={e.value} style={styles.third}>
                      <Pill
                        label={e.label}
                        selected={on}
                        onPress={() =>
                          set({
                            equipment: on
                              ? a.equipment.filter((x) => x !== e.value)
                              : [...a.equipment, e.value],
                          })
                        }
                      />
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      );

    case 'agenda':
      return (
        <View style={styles.body}>
          <View style={styles.daysHead}>
            <Text
              accessibilityLiveRegion="polite"
              style={[numberType.xl, { color: theme.ink }]}
            >
              {`${a.days.length}×`}
            </Text>
            <View>
              <Text style={[type.headline, { color: theme.ink }]}>
                por semana
              </Text>
              <Text style={[type.caption, { color: theme.blue }]}>
                {daysHint(a.days.length)}
              </Text>
            </View>
          </View>
          <View accessibilityLabel="Dias de treino" style={styles.days}>
            {WEEK_ORDER.map((d) => {
              const on = a.days.includes(d);
              return (
                <Pressable
                  key={d}
                  accessibilityRole="button"
                  accessibilityLabel={DAY_LABEL[d][1]}
                  accessibilityState={{ selected: on }}
                  onPress={() => set({ days: toggleDay(a.days, d) })}
                  style={[
                    styles.dayBar,
                    {
                      height: on ? 168 : 64,
                      backgroundColor: on ? theme.action : theme.card,
                    },
                  ]}
                >
                  <Text
                    style={[
                      type.caption,
                      {
                        fontFamily: fonts.textSemibold,
                        color: on ? theme.onBlue : theme.muted,
                      },
                    ]}
                  >
                    {DAY_LABEL[d][0]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Caps color={theme.muted}>Tempo por treino</Caps>
          <Segments
            label="Tempo por treino"
            value={a.minutes}
            onChange={(minutes) => set({ minutes })}
            options={([30, 45, 60, 90] as const).map((m) => ({
              value: m,
              label: minutesLabel(m),
            }))}
          />
        </View>
      );

    case 'treino': {
      const recommended = recommendedSplit(
        a.days.length,
        a.level ?? 'iniciante',
      );
      return (
        <Group label="Tipo de treino">
          {SPLITS.map((o) => {
            const key = o.value === 'auto' ? recommended : o.value;
            const on = a.split === o.value;
            return (
              <ChoiceCard
                key={o.value}
                title={o.title}
                sub={
                  o.value === 'auto'
                    ? `Recomendado: ${SPLIT_INFO[recommended].label}`
                    : undefined
                }
                checked={on}
                onPress={() => set({ split: o.value })}
              >
                {() => <WeekStrip letters={splitWeek(key, a.days)} on={on} />}
              </ChoiceCard>
            );
          })}
        </Group>
      );
    }

    default:
      return (
        <View style={styles.body}>
          <View style={styles.row}>
            <BodyMap
              selected={a.limits}
              onToggle={(r) => set(toggleLimit(a, r as Region))}
            />
            <View style={styles.painList}>
              {a.limits.length === 0 ? (
                <Text style={[type.callout, { color: theme.muted }]}>
                  Toque nos pontos do corpo que doem ou têm lesão.
                </Text>
              ) : (
                a.limits.map((r) => (
                  <View
                    key={r}
                    style={[styles.chip, { backgroundColor: theme.tint }]}
                  >
                    <Text style={[type.headline, { color: theme.ink }]}>
                      {REGION_LABEL[r]}
                    </Text>
                  </View>
                ))
              )}
            </View>
          </View>
          <Pill
            label="Nenhuma dor"
            selected={a.noPain}
            onPress={() => set(togglePain(a))}
          />
          {a.limits.length > 0 ? (
            <Text style={[type.caption, { color: theme.muted }]}>
              Se a dor for forte ou começou há pouco, fale com um médico ou
              fisioterapeuta antes de treinar.
            </Text>
          ) : null}
        </View>
      );
  }
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={styles.group}
    >
      {children}
    </View>
  );
}

function WeekStrip({ letters, on }: { letters: string[]; on: boolean }) {
  const theme = useTheme();
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={styles.strip}
    >
      {letters.map((t, k) => (
        <View
          key={k}
          style={[
            styles.stripDay,
            {
              backgroundColor: t
                ? on
                  ? theme.tint
                  : theme.tint
                : on
                  ? theme.action
                  : theme.deep,
            },
          ]}
        >
          <Text
            style={[
              type.caption,
              {
                fontFamily: fonts.textSemibold,
                color: on ? theme.onBlue : theme.blue,
              },
            ]}
          >
            {t}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Welcome({
  onStart,
  onSkip,
}: {
  onStart: () => void;
  onSkip: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const perks = [
    'Metas de calorias e proteína',
    'Treino para o seu espaço',
    'Respeita dores e lesões',
  ];
  return (
    <View
      style={[
        styles.fill,
        styles.welcome,
        { backgroundColor: theme.bg, paddingBottom: insets.bottom + space.xl },
      ]}
    >
      <Svg
        style={StyleSheet.absoluteFill}
        viewBox="0 0 390 844"
        preserveAspectRatio="xMidYMin slice"
      >
        <Path
          d="M-10 300 H70 L130 110 L180 250 L230 110 L290 300 H400"
          fill="none"
          stroke={theme.action}
          strokeWidth={22}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <Path
          d="M-10 326 H70 L130 136 L180 276 L230 136 L290 326 H400"
          fill="none"
          stroke={theme.blue}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          opacity={0.7}
        />
      </Svg>
      <Appear>
        <Caps color={theme.blue}>Conta criada</Caps>
        <Text
          accessibilityRole="header"
          style={[
            type.largeTitle,
            { fontFamily: fonts.displayItalic, color: theme.ink },
          ]}
        >
          Agora, o seu ritmo.
        </Text>
        <Text style={[type.body, { color: theme.muted }]}>
          Nove toques e o Move monta um treino do tamanho da sua semana, com
          metas de comida que fazem sentido para o seu corpo.
        </Text>
        <View style={styles.row}>
          {perks.map((p, k) => (
            <View
              key={p}
              style={[styles.perk, { backgroundColor: theme.card }]}
            >
              <Text
                style={[numberType.m, { color: theme.blue }]}
              >{`0${k + 1}`}</Text>
              <Text style={[type.caption, { color: theme.muted }]}>{p}</Text>
            </View>
          ))}
        </View>
        <Button title="Começar" onPress={onStart} />
        <Button
          variant="text"
          title="Agora não, só quero explorar"
          onPress={onSkip}
        />
      </Appear>
    </View>
  );
}

function Generating({
  answers,
  done,
  failed,
  onRetry,
}: {
  answers: Answers;
  done: number;
  failed: boolean;
  onRetry: () => void;
}) {
  const theme = useTheme();
  const items = [
    'Calculando suas calorias',
    'Ajustando proteína e água',
    `Escolhendo exercícios ${answers.place ? placeText(answers.place) : ''}`.trim(),
    `Distribuindo nos seus ${answers.days.length} dias`,
  ];
  return (
    <View
      style={[styles.fill, styles.generating, { backgroundColor: theme.bg }]}
    >
      <Svg width="100%" height={120} viewBox="0 0 334 120">
        <Path
          d="M0 96 H60 L110 14 L150 80 L190 14 L240 96 H334"
          fill="none"
          stroke={theme.line}
          strokeWidth={14}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <Path
          d="M0 96 H60 L110 14 L150 80 L190 14 L240 96 H334"
          fill="none"
          stroke={theme.action}
          strokeWidth={14}
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeDasharray={`${(done / 4) * 520} 600`}
        />
      </Svg>
      <View style={styles.titleGap}>
        <Text
          accessibilityRole="header"
          style={[type.largeTitle, { color: theme.ink }]}
        >
          Montando o seu{' '}
          <Text style={{ fontFamily: fonts.displayItalic, color: theme.blue }}>
            plano
          </Text>
          …
        </Text>
        <Text style={[type.callout, { color: theme.muted }]}>
          Só um instante.
        </Text>
      </View>
      <GeneratingList items={items} done={done} />
      {failed ? (
        <View style={styles.titleGap}>
          <Text
            accessibilityRole="alert"
            style={[type.callout, { color: theme.erro }]}
          >
            Não deu para salvar o seu plano. Confira a internet e tente de novo.
          </Text>
          <Button title="Tentar de novo" onPress={onRetry} />
        </View>
      ) : null}
    </View>
  );
}

function Ready({
  profile,
  onStart,
  onReview,
}: {
  profile: Profile;
  onStart: () => void;
  onReview: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const goals = dailyGoals(profile);
  const summary = planSummary(profile);
  const letters = splitWeek(resolveSplit(profile), profile.days);
  const stats = [
    { label: 'Proteína', value: formatInt(goals.proteinG), unit: 'g' },
    { label: 'Água', value: formatNumber(goals.waterL), unit: 'L' },
    {
      label: 'Treinos',
      value: String(profile.days.length),
      unit: 'por semana',
    },
  ];
  return (
    <View style={[styles.fill, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + space.xl,
            paddingBottom: insets.bottom + 160,
          },
        ]}
      >
        <Appear>
          <Caps color={theme.blue}>Seu plano está pronto</Caps>
          <View style={styles.kcalRow}>
            <Text style={[numberType.xl, { color: theme.ink }]}>
              {formatInt(goals.kcal)}
            </Text>
            <View>
              <Text style={[type.headline, { color: theme.ink }]}>kcal</Text>
              <Text style={[type.caption, { color: theme.muted }]}>
                por dia
              </Text>
            </View>
          </View>
          <View style={styles.row}>
            {stats.map((s) => (
              <View
                key={s.label}
                style={[styles.stat, { backgroundColor: theme.card }]}
              >
                <Text style={[type.caption, { color: theme.muted }]}>
                  {s.label}
                </Text>
                <View style={styles.statValue}>
                  <Text style={[numberType.m, { color: theme.ink }]}>
                    {s.value}
                  </Text>
                  <Text style={[type.caption, { color: theme.muted }]}>
                    {s.unit}
                  </Text>
                </View>
              </View>
            ))}
          </View>
          <View
            accessibilityLabel="Sua semana"
            style={[styles.week, { backgroundColor: theme.card }]}
          >
            <Text style={[type.headline, { color: theme.ink }]}>
              {summary.title}
            </Text>
            <Text style={[type.caption, { color: theme.muted }]}>
              {summary.detail}
            </Text>
            <View
              style={styles.weekBars}
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
            >
              {WEEK_ORDER.map((d, k) => (
                <View key={d} style={styles.weekCol}>
                  <View
                    style={[
                      styles.weekBar,
                      {
                        height: letters[k] ? 80 : 22,
                        backgroundColor: letters[k] ? theme.action : theme.line,
                      },
                    ]}
                  >
                    <Text style={[type.headline, { color: theme.onBlue }]}>
                      {letters[k]}
                    </Text>
                  </View>
                  <Text style={[type.caption, { color: theme.muted }]}>
                    {DAY_LABEL[d][0]}
                  </Text>
                </View>
              ))}
            </View>
          </View>
          <Text style={[type.caption, { color: theme.muted }]}>
            Estimativas a partir das suas respostas. Não substituem
            nutricionista ou médico. Ajuste em Ajustes › Perfil.
          </Text>
        </Appear>
      </ScrollView>
      <View
        style={[
          styles.bottom,
          {
            paddingBottom: insets.bottom + space.md,
            backgroundColor: theme.bg,
          },
        ]}
      >
        <Button title="Começar o primeiro treino" onPress={onStart} />
        <Button variant="text" title="Revisar respostas" onPress={onReview} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm,
  },
  iconButton: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progress: { flex: 1 },
  skip: {
    minHeight: touchTarget,
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  content: { paddingHorizontal: space.lg, paddingTop: space.xl },
  body: { gap: space.lg },
  group: { gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  half: { width: '48.5%' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  third: { width: '31.5%' },
  center: { textAlign: 'center' },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    gap: space.xs,
  },
  glyphTile: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalCard: {
    borderRadius: radius.lg,
    padding: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  goalText: { flex: 1, gap: space.xs, alignItems: 'flex-start' },
  goalNumber: { minWidth: 56, textAlign: 'center' },
  chip: {
    borderRadius: radius.full,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  daysHead: { flexDirection: 'row', alignItems: 'flex-end', gap: space.md },
  days: {
    height: 168,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  dayBar: {
    width: touchTarget,
    borderRadius: touchTarget / 2,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: space.md,
  },
  strip: { flexDirection: 'row', gap: space.xs, marginTop: space.xs },
  stripDay: {
    flex: 1,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  painList: { flex: 1, gap: space.sm, alignItems: 'flex-start' },
  welcome: { justifyContent: 'flex-end', paddingHorizontal: space.xl },
  perk: {
    flex: 1,
    minHeight: 92,
    borderRadius: radius.md,
    padding: space.md,
    gap: space.xs,
  },
  generating: {
    justifyContent: 'center',
    paddingHorizontal: space.xl,
    gap: space.xxl,
  },
  titleGap: { gap: space.sm },
  kcalRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  stat: { flex: 1, borderRadius: radius.md, padding: space.md, gap: space.xs },
  statValue: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: space.xs,
    flexWrap: 'wrap',
  },
  week: { borderRadius: radius.lg, padding: space.lg, gap: space.sm },
  weekBars: {
    height: 110,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  weekCol: { alignItems: 'center', gap: space.xs },
  weekBar: {
    width: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    paddingTop: space.sm,
  },
});
