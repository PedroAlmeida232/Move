import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatInt, formatNumber } from '../src/domain/format';
import {
  SPLIT_INFO,
  WEEK_ORDER,
  adjust,
  minutesLabel,
  toggleDay,
} from '../src/domain/onboarding';
import {
  goalLabel,
  hasTargetWeight,
  weeklyRate,
  type Profile,
  type Region,
} from '../src/domain/profile';
import {
  canSave,
  changedKeys,
  changesPlan,
  resolveGoals,
  sameGoals,
  withGoal,
  type GoalsMode,
} from '../src/domain/profile-edit';
import { getProfile, saveProfile } from '../src/features/onboarding/api';
import { useOnboarding } from '../src/features/onboarding/OnboardingGate';
import { Caps, Pill, RoundButton } from '../src/features/onboarding/parts';
import {
  fonts,
  numberType,
  radius,
  space,
  type,
  useTheme,
} from '../src/lib/theme';
import { useResource } from '../src/lib/useResource';
import { Button } from '../src/lib/ui/Button';
import { Card } from '../src/lib/ui/Card';
import { ErrorState } from '../src/lib/ui/ErrorState';
import { Icon } from '../src/lib/ui/Icon';
import { ListRow } from '../src/lib/ui/ListRow';
import { Sheet } from '../src/lib/ui/Sheet';
import { Skeleton } from '../src/lib/ui/Skeleton';
import { SwitchRow } from '../src/lib/ui/SwitchRow';

type Option<T> = { value: T; title: string; sub?: string };

const DAYS: Record<number, [string, string]> = {
  0: ['Dom', 'Domingo'],
  1: ['Seg', 'Segunda'],
  2: ['Ter', 'Terça'],
  3: ['Qua', 'Quarta'],
  4: ['Qui', 'Quinta'],
  5: ['Sex', 'Sexta'],
  6: ['Sáb', 'Sábado'],
};

const LIMITS: { value: Region; label: string }[] = [
  { value: 'joelho', label: 'Joelho' },
  { value: 'ombro', label: 'Ombro' },
  { value: 'lombar', label: 'Lombar' },
  { value: 'punho', label: 'Punho' },
  { value: 'quadril', label: 'Quadril' },
  { value: 'pescoco', label: 'Pescoço' },
];

const EQUIPMENT: { value: Profile['equipment'][number]; label: string }[] = [
  { value: 'halteres', label: 'Halteres' },
  { value: 'elasticos', label: 'Elásticos' },
  { value: 'barra', label: 'Barra fixa' },
  { value: 'kettlebell', label: 'Kettlebell' },
  { value: 'banco', label: 'Banco' },
  { value: 'corda', label: 'Corda' },
];

type EnumField =
  | 'goal'
  | 'pace'
  | 'sex'
  | 'activity'
  | 'level'
  | 'place'
  | 'minutes'
  | 'split';
type NumField = 'targetKg' | 'age' | 'heightCm';
type SheetKey = EnumField | NumField | 'days' | 'limits';

/** Folhas de escolha: título, explicação, opções e se mexem no plano. */
function enumSheet(field: EnumField, p: Profile) {
  const pace = (v: Profile['pace']) =>
    `Cerca de ${formatNumber(weeklyRate(p.goal, v))} kg por semana`;
  const sheets: Record<
    EnumField,
    { title: string; sub: string; plan: boolean; options: Option<unknown>[] }
  > = {
    goal: {
      title: 'Objetivo',
      sub: 'Muda as metas de alimentação e o estilo do treino.',
      plan: true,
      options: (
        ['perder', 'ganhar', 'forca', 'condicionamento', 'saude'] as const
      ).map((value) => ({ value, title: goalLabel(value) })),
    },
    pace: {
      title: 'Ritmo',
      sub: 'Quanto mais rápido, maior a diferença nas calorias.',
      plan: false,
      options: [
        { value: 'tranquilo', title: 'Tranquilo', sub: pace('tranquilo') },
        { value: 'moderado', title: 'Moderado', sub: pace('moderado') },
        { value: 'acelerado', title: 'Acelerado', sub: pace('acelerado') },
      ],
    },
    sex: {
      title: 'Sexo biológico',
      sub: 'Só entra no cálculo de calorias.',
      plan: false,
      options: [
        { value: 'f', title: 'Feminino' },
        { value: 'm', title: 'Masculino' },
      ],
    },
    activity: {
      title: 'Dia a dia',
      sub: 'Fora do treino, como é a sua rotina?',
      plan: false,
      options: [
        {
          value: 'sentado',
          title: 'Passo a maior parte sentado',
          sub: 'Escritório, estudo, home office',
        },
        {
          value: 'misto',
          title: 'Fico em pé ou ando parte do dia',
          sub: 'Professor, vendedor, atendimento',
        },
        {
          value: 'ativo',
          title: 'Me movimento o dia todo',
          sub: 'Entregas, obra, trabalho braçal',
        },
      ],
    },
    level: {
      title: 'Experiência',
      sub: 'Há quanto tempo você treina musculação.',
      plan: true,
      options: [
        {
          value: 'iniciante',
          title: 'Estou começando',
          sub: 'Nunca treinei ou parei há mais de 6 meses',
        },
        {
          value: 'basico',
          title: 'Menos de 1 ano',
          sub: 'Conheço os exercícios principais',
        },
        {
          value: 'intermediario',
          title: 'De 1 a 3 anos',
          sub: 'Treino com regularidade',
        },
        {
          value: 'avancado',
          title: 'Mais de 3 anos',
          sub: 'Quero mais volume e progressão',
        },
      ],
    },
    place: {
      title: 'Onde você treina',
      sub: 'Só sugerimos exercícios que dão para fazer no seu espaço.',
      plan: true,
      options: [
        {
          value: 'academia',
          title: 'Academia',
          sub: 'Máquinas, barras e halteres',
        },
        {
          value: 'casa-equip',
          title: 'Em casa, com equipamentos',
          sub: 'Halteres, elásticos, barra',
        },
        {
          value: 'casa-livre',
          title: 'Em casa, sem equipamentos',
          sub: 'Só o peso do corpo',
        },
        { value: 'livre', title: 'Ao ar livre', sub: 'Parque, praça ou rua' },
      ],
    },
    minutes: {
      title: 'Tempo por treino',
      sub: 'Contando aquecimento e descanso.',
      plan: true,
      options: ([30, 45, 60, 90] as const).map((value) => ({
        value,
        title: minutesLabel(value),
      })),
    },
    split: {
      title: 'Tipo de treino',
      sub: 'Como os grupos musculares se dividem na semana.',
      plan: true,
      options: [
        {
          value: 'auto',
          title: 'Deixa o Move escolher',
          sub: 'Recomendado pelos seus dias',
        },
        { value: 'corpo', title: 'Corpo inteiro', sub: 'Bom para 2 ou 3 dias' },
        {
          value: 'supinf',
          title: 'Superior e inferior',
          sub: 'Bom para 4 dias',
        },
        {
          value: 'ppl',
          title: 'Empurrar, puxar e pernas',
          sub: 'Bom para 3 ou 6 dias',
        },
        { value: 'grupo', title: 'Um grupo por dia', sub: 'Bom para 5 dias' },
      ],
    },
  };
  return sheets[field];
}

const NUMS: Record<
  NumField,
  { title: string; unit: string; step: number; min: number; max: number }
> = {
  targetKg: {
    title: 'Peso desejado',
    unit: 'kg',
    step: 0.5,
    min: 35,
    max: 250,
  },
  age: { title: 'Idade', unit: 'anos', step: 1, min: 14, max: 90 },
  heightCm: { title: 'Altura', unit: 'cm', step: 1, min: 120, max: 220 },
};

const ACTIVITY_SHORT = {
  sentado: 'Sentado',
  misto: 'Em pé às vezes',
  ativo: 'Muito ativo',
};
const PLACE_SHORT = {
  academia: 'Academia',
  'casa-equip': 'Em casa',
  'casa-livre': 'Em casa, sem equip.',
  livre: 'Ao ar livre',
};

function titleOf(field: EnumField, p: Profile) {
  const o = enumSheet(field, p).options.find((x) => x.value === p[field]);
  return o?.title ?? '';
}

export default function Perfil() {
  const { state, retry } = useResource(getProfile);
  const { restart } = useOnboarding();
  const theme = useTheme();

  if (state.status === 'loading')
    return (
      <View style={[styles.screen, { backgroundColor: theme.bg }]}>
        <Skeleton height={180} />
        <Skeleton height={220} />
      </View>
    );
  if (state.status === 'error')
    return (
      <View style={[styles.screen, { backgroundColor: theme.bg }]}>
        <ErrorState
          message="Não deu para carregar o seu perfil."
          onRetry={retry}
        />
      </View>
    );
  if (!state.data)
    return (
      <View style={[styles.screen, { backgroundColor: theme.bg }]}>
        <Card>
          <Text style={[type.headline, { color: theme.ink }]}>
            Você ainda não respondeu o questionário do Move.
          </Text>
          <Text style={[type.callout, { color: theme.muted }]}>
            Leva um minuto e monta o seu treino e as suas metas.
          </Text>
          <Button title="Responder agora" onPress={restart} />
        </Card>
      </View>
    );
  return <Editor initial={state.data} onRestart={restart} />;
}

function Editor({
  initial,
  onRestart,
}: {
  initial: { profile: Profile; goals: GoalsMode };
  onRestart: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial.profile);
  const [goals, setGoals] = useState(initial.goals);
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const daily = resolveGoals(draft, goals);
  const dirty =
    changedKeys(saved.profile, draft).length > 0 ||
    !sameGoals(saved.goals, goals);
  const rebuild = changesPlan(saved.profile, draft);
  const valid = canSave(draft);

  const edit = (next: Profile) => {
    setDraft(next);
    setMessage(null);
    setFailed(false);
  };
  const editGoals = (next: GoalsMode) => {
    setGoals(next);
    setMessage(null);
    setFailed(false);
  };

  async function save() {
    setSaving(true);
    setFailed(false);
    try {
      await saveProfile(draft, goals, rebuild);
      setSaved({ profile: draft, goals });
      setMessage(rebuild ? 'Plano refeito.' : 'Perfil salvo.');
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  const row = (title: string, value: string, key: SheetKey) => (
    <ListRow
      key={key}
      title={title}
      value={value}
      onPress={() => setSheet(key)}
    />
  );
  const days =
    WEEK_ORDER.filter((d) => draft.days.includes(d))
      .map((d) => DAYS[d][0])
      .join(', ') || 'Nenhum';
  const limits =
    LIMITS.filter((l) => draft.limits.includes(l.value))
      .map((l) => l.label)
      .join(', ') || 'Nenhuma';
  const goalRows = hasTargetWeight(draft.goal);

  const tiles = [
    {
      label: 'Calorias',
      value: formatInt(daily.kcal),
      unit: 'kcal',
      field: 'kcal' as const,
      step: 50,
      unitStep: '50 kcal',
    },
    {
      label: 'Proteína',
      value: formatInt(daily.proteinG),
      unit: 'g',
      field: 'proteinG' as const,
      step: 5,
      unitStep: '5 g',
    },
    {
      label: 'Água',
      value: formatNumber(daily.waterL),
      unit: 'L',
      field: null,
      step: 0,
      unitStep: '',
    },
  ];

  return (
    <View style={[styles.fill, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.screen,
          { paddingBottom: insets.bottom + (dirty ? 180 : space.xl) },
        ]}
      >
        <Card>
          <View style={styles.between}>
            <Caps color={theme.muted}>Suas metas por dia</Caps>
            <Text style={[type.caption, { color: theme.blue }]}>
              {goals.auto ? 'Calculadas pelo Move' : 'Definidas por você'}
            </Text>
          </View>
          <View style={styles.tiles}>
            {tiles.map((t) => (
              <View
                key={t.label}
                style={[styles.tile, { backgroundColor: theme.deep }]}
              >
                <Text style={[type.caption, { color: theme.muted }]}>
                  {t.label}
                </Text>
                <View style={styles.tileValue}>
                  <Text style={[numberType.m, { color: theme.ink }]}>
                    {t.value}
                  </Text>
                  <Text style={[type.caption, { color: theme.muted }]}>
                    {t.unit}
                  </Text>
                </View>
                {!goals.auto && t.field ? (
                  <View style={styles.tileButtons}>
                    <RoundButton
                      label={`Diminuir ${t.unitStep}`}
                      text="−"
                      onPress={() =>
                        editGoals({
                          ...goals,
                          [t.field!]: Math.max(0, goals[t.field!] - t.step),
                        })
                      }
                    />
                    <RoundButton
                      label={`Aumentar ${t.unitStep}`}
                      text="+"
                      onPress={() =>
                        editGoals({
                          ...goals,
                          [t.field!]: goals[t.field!] + t.step,
                        })
                      }
                    />
                  </View>
                ) : null}
              </View>
            ))}
          </View>
          <SwitchRow
            title="Calcular metas automaticamente"
            subtitle={
              goals.auto
                ? 'Recalcula quando você muda o peso ou o objetivo.'
                : 'Use os valores do seu nutricionista.'
            }
            value={goals.auto}
            onChange={(on) =>
              editGoals({
                auto: on,
                kcal: daily.kcal,
                proteinG: daily.proteinG,
              })
            }
          />
        </Card>

        <Section title="Objetivo">
          {row('Objetivo', goalLabel(draft.goal), 'goal')}
          {goalRows
            ? row(
                'Peso desejado',
                `${formatNumber(draft.targetKg)} kg`,
                'targetKg',
              )
            : null}
          {goalRows ? row('Ritmo', titleOf('pace', draft), 'pace') : null}
        </Section>
        <Section title="Sobre você">
          {row('Sexo biológico', titleOf('sex', draft), 'sex')}
          {row('Idade', `${draft.age} anos`, 'age')}
          {row('Altura', `${draft.heightCm} cm`, 'heightCm')}
          {row('Dia a dia', ACTIVITY_SHORT[draft.activity], 'activity')}
        </Section>
        <Section title="Treino">
          {row('Experiência', titleOf('level', draft), 'level')}
          {row('Onde treina', PLACE_SHORT[draft.place], 'place')}
          {row('Dias', days, 'days')}
          {row('Tempo por treino', minutesLabel(draft.minutes), 'minutes')}
          {row(
            'Tipo de treino',
            draft.split === 'auto'
              ? 'Automático'
              : SPLIT_INFO[draft.split].label,
            'split',
          )}
          {row('Dores e lesões', limits, 'limits')}
        </Section>

        <Button
          variant="text"
          title="Refazer o questionário do início"
          onPress={onRestart}
        />
        {message ? (
          <View
            accessibilityLiveRegion="polite"
            style={[styles.toast, { backgroundColor: theme.card }]}
          >
            <Icon name="checkmark-circle" color={theme.blue} />
            <Text style={[type.callout, { color: theme.ink }]}>{message}</Text>
          </View>
        ) : null}
      </ScrollView>

      {dirty ? (
        <View
          style={[
            styles.bar,
            {
              paddingBottom: insets.bottom + space.md,
              backgroundColor: theme.card,
              borderTopColor: theme.line,
            },
          ]}
        >
          <Text
            accessibilityLiveRegion="polite"
            style={[
              type.caption,
              { color: failed || !valid ? theme.erro : theme.muted },
            ]}
          >
            {failed
              ? 'Não deu para salvar. Tente de novo.'
              : draft.days.length === 0
                ? 'Escolha ao menos um dia de treino.'
                : !valid
                  ? 'O peso desejado não combina com o objetivo.'
                  : rebuild
                    ? 'O plano de treino será refeito. Seu histórico e suas cargas continuam.'
                    : 'Suas metas do dia serão atualizadas.'}
          </Text>
          <View style={styles.barButtons}>
            <View style={styles.barUndo}>
              <Button
                variant="secondary"
                title="Desfazer"
                onPress={() => {
                  edit(saved.profile);
                  setGoals(saved.goals);
                }}
              />
            </View>
            <View style={styles.barSave}>
              <Button
                title={rebuild ? 'Salvar e refazer o plano' : 'Salvar'}
                loading={saving}
                disabled={!valid}
                onPress={save}
              />
            </View>
          </View>
        </View>
      ) : null}

      <Sheet
        visible={sheet !== null}
        title={sheetTitle(sheet, draft)}
        onClose={() => setSheet(null)}
      >
        <View testID="folha-perfil" style={styles.sheet}>
          {sheet ? <SheetBody field={sheet} p={draft} onChange={edit} /> : null}
          <Button title="Pronto" onPress={() => setSheet(null)} />
        </View>
      </Sheet>
    </View>
  );
}

function sheetTitle(key: SheetKey | null, p: Profile) {
  if (!key) return '';
  if (key === 'days') return 'Dias de treino';
  if (key === 'limits') return 'Dores e lesões';
  if (key in NUMS) return NUMS[key as NumField].title;
  return enumSheet(key as EnumField, p).title;
}

function SheetBody({
  field,
  p,
  onChange,
}: {
  field: SheetKey;
  p: Profile;
  onChange: (p: Profile) => void;
}) {
  const theme = useTheme();
  const replan = (
    <View style={styles.replan}>
      <Icon name="refresh" color={theme.blue} />
      <Text style={[type.caption, styles.flex, { color: theme.muted }]}>
        Mudar isso refaz o seu plano de treino.
      </Text>
    </View>
  );

  if (field === 'days')
    return (
      <>
        <Text style={[type.callout, { color: theme.muted }]}>
          {`${p.days.length} ${p.days.length === 1 ? 'dia' : 'dias'} por semana.`}
        </Text>
        <View style={styles.days}>
          {WEEK_ORDER.map((d) => {
            const on = p.days.includes(d);
            return (
              <Pressable
                key={d}
                accessibilityRole="button"
                accessibilityLabel={DAYS[d][1]}
                accessibilityState={{ selected: on }}
                onPress={() => onChange({ ...p, days: toggleDay(p.days, d) })}
                style={[
                  styles.day,
                  { backgroundColor: on ? theme.action : theme.deep },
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
                  {DAYS[d][0]}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {replan}
      </>
    );

  if (field === 'limits')
    return (
      <>
        <Text style={[type.callout, { color: theme.muted }]}>
          Trocamos os exercícios que forçam essas regiões.
        </Text>
        <View style={styles.wrap}>
          <View style={styles.chip}>
            <Pill
              label="Nenhuma"
              selected={p.limits.length === 0}
              onPress={() => onChange({ ...p, limits: [] })}
            />
          </View>
          {LIMITS.map((l) => {
            const on = p.limits.includes(l.value);
            return (
              <View key={l.value} style={styles.chip}>
                <Pill
                  label={l.label}
                  selected={on}
                  onPress={() =>
                    onChange({
                      ...p,
                      limits: on
                        ? p.limits.filter((r) => r !== l.value)
                        : [...p.limits, l.value],
                    })
                  }
                />
              </View>
            );
          })}
        </View>
        {replan}
      </>
    );

  if (field in NUMS) {
    const n = NUMS[field as NumField];
    const key = field as NumField;
    const sub =
      key === 'targetKg'
        ? `Hoje você está com ${formatNumber(p.weightKg)} kg.`
        : 'Usada no cálculo de calorias.';
    return (
      <>
        <Text style={[type.callout, { color: theme.muted }]}>{sub}</Text>
        <View style={styles.stepper}>
          <RoundButton
            deep
            label="Diminuir"
            text="−"
            onPress={() =>
              onChange({ ...p, [key]: adjust(p[key], -n.step, n.min, n.max) })
            }
          />
          <View style={styles.tileValue}>
            <Text
              accessibilityLiveRegion="polite"
              style={[numberType.l, { color: theme.ink }]}
            >
              {formatNumber(p[key])}
            </Text>
            <Text style={[type.headline, { color: theme.muted }]}>
              {n.unit}
            </Text>
          </View>
          <RoundButton
            deep
            label="Aumentar"
            text="+"
            onPress={() =>
              onChange({ ...p, [key]: adjust(p[key], n.step, n.min, n.max) })
            }
          />
        </View>
      </>
    );
  }

  const e = enumSheet(field as EnumField, p);
  const key = field as EnumField;
  return (
    <>
      <Text style={[type.callout, { color: theme.muted }]}>{e.sub}</Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={e.title}
        style={[styles.options, { backgroundColor: theme.deep }]}
      >
        {e.options.map((o) => {
          const on = p[key] === o.value;
          return (
            <Pressable
              key={String(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={o.sub ? `${o.title}, ${o.sub}` : o.title}
              onPress={() =>
                onChange(
                  key === 'goal'
                    ? withGoal(p, o.value as Profile['goal'])
                    : { ...p, [key]: o.value },
                )
              }
              style={styles.option}
            >
              <View style={styles.flex}>
                <Text
                  style={[on ? type.headline : type.body, { color: theme.ink }]}
                >
                  {o.title}
                </Text>
                {o.sub ? (
                  <Text style={[type.caption, { color: theme.muted }]}>
                    {o.sub}
                  </Text>
                ) : null}
              </View>
              {on ? <Icon name="checkmark" color={theme.blue} /> : null}
            </Pressable>
          );
        })}
      </View>
      {key === 'place' && p.place === 'casa-equip' ? (
        <View style={styles.wrap}>
          {EQUIPMENT.map((q) => {
            const on = p.equipment.includes(q.value);
            return (
              <View key={q.value} style={styles.chip}>
                <Pill
                  label={q.label}
                  selected={on}
                  onPress={() =>
                    onChange({
                      ...p,
                      equipment: on
                        ? p.equipment.filter((x) => x !== q.value)
                        : [...p.equipment, q.value],
                    })
                  }
                />
              </View>
            );
          })}
        </View>
      ) : null}
      {e.plan ? replan : null}
    </>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={styles.section}>
      <View style={styles.sectionTitle}>
        <Caps color={theme.muted}>{title}</Caps>
      </View>
      <Card>{children}</Card>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  flex: { flex: 1 },
  screen: { flexGrow: 1, padding: space.lg, gap: space.lg },
  between: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tiles: { flexDirection: 'row', gap: space.sm },
  tile: { flex: 1, borderRadius: radius.md, padding: space.md, gap: space.xs },
  tileValue: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs },
  tileButtons: { flexDirection: 'row', gap: space.xs, marginTop: space.xs },
  section: { gap: space.sm },
  sectionTitle: { paddingHorizontal: space.lg },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: radius.md,
    padding: space.md,
  },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    gap: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  barButtons: { flexDirection: 'row', gap: space.sm },
  barUndo: { flex: 1 },
  barSave: { flex: 2 },
  sheet: { gap: space.lg },
  replan: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  day: {
    width: 44,
    height: 56,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: { minWidth: '30%' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  options: { borderRadius: radius.md, paddingHorizontal: space.lg },
  option: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.sm,
  },
});
