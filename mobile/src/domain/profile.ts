import { addDays } from './streak';

/**
 * Perfil do primeiro acesso e de Ajustes › Perfil, com as contas de metas.
 * As regras seguem o desenho "Primeiro acesso" do canvas de Design.
 * Dias da semana seguem a API: 0 = domingo.
 */
export type Goal = 'perder' | 'ganhar' | 'forca' | 'condicionamento' | 'saude';
export type Sex = 'f' | 'm';
export type Pace = 'tranquilo' | 'moderado' | 'acelerado';
export type Activity = 'sentado' | 'misto' | 'ativo';
export type Level = 'iniciante' | 'basico' | 'intermediario' | 'avancado';
export type Place = 'academia' | 'casa-equip' | 'casa-livre' | 'livre';
export type Equipment =
  'halteres' | 'elasticos' | 'barra' | 'kettlebell' | 'banco' | 'corda';
export type Split = 'corpo' | 'supinf' | 'ppl' | 'grupo';
export type Region =
  'pescoco' | 'ombro' | 'lombar' | 'punho' | 'quadril' | 'joelho';

export type Profile = {
  goal: Goal;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  targetKg: number;
  pace: Pace;
  activity: Activity;
  level: Level;
  place: Place;
  equipment: Equipment[];
  days: number[];
  minutes: 30 | 45 | 60 | 90;
  split: Split | 'auto';
  limits: Region[];
};

export type DailyGoals = { kcal: number; proteinG: number; waterL: number };

const GOAL_LABEL: Record<Goal, string> = {
  perder: 'Perder gordura',
  ganhar: 'Ganhar massa muscular',
  forca: 'Ficar mais forte',
  condicionamento: 'Ter mais fôlego',
  saude: 'Manter a forma',
};

/** kg por semana em cada ritmo. */
const RATES: Record<'perder' | 'ganhar', Record<Pace, number>> = {
  perder: { tranquilo: 0.25, moderado: 0.5, acelerado: 0.75 },
  ganhar: { tranquilo: 0.1, moderado: 0.25, acelerado: 0.4 },
};

const ACTIVITY_FACTOR: Record<Activity, number> = {
  sentado: 1.2,
  misto: 1.35,
  ativo: 1.5,
};

/** Cada dia de treino na semana soma isto ao fator de atividade. */
const PER_TRAINING_DAY = 0.035;

/** kcal por kg de diferença semanal: déficit para perder, superávit para ganhar. */
const KCAL_PER_KG = { perder: 1000, ganhar: 1200 };

const PROTEIN_PER_KG: Partial<Record<Goal, number>> = {
  perder: 2.0,
  ganhar: 1.8,
  forca: 1.8,
};
const DEFAULT_PROTEIN_PER_KG = 1.6;

const MIN_KCAL: Record<Sex, number> = { f: 1200, m: 1500 };

const roundTo = (value: number, step: number) =>
  Math.round(value / step) * step;

export function goalLabel(goal: Goal): string {
  return GOAL_LABEL[goal];
}

export function hasTargetWeight(goal: Goal): goal is 'perder' | 'ganhar' {
  return goal === 'perder' || goal === 'ganhar';
}

export function weeklyRate(goal: Goal, pace: Pace): number {
  return hasTargetWeight(goal) ? RATES[goal][pace] : 0;
}

/** Para perder, o peso desejado fica abaixo do atual; para ganhar, acima. */
export function validTarget(
  goal: Goal,
  weightKg: number,
  targetKg: number,
): boolean {
  if (goal === 'perder') return targetKg < weightKg;
  if (goal === 'ganhar') return targetKg > weightKg;
  return true;
}

/** Semanas até o peso desejado no ritmo escolhido (ao menos 1). 0 quando não se aplica. */
export function weeksToTarget(p: Profile): number {
  if (!hasTargetWeight(p.goal) || !validTarget(p.goal, p.weightKg, p.targetKg))
    return 0;
  // Arredonda antes do teto para 80,4 − 80,1 não virar 0,30000000000000426.
  const weeks = Math.abs(p.targetKg - p.weightKg) / weeklyRate(p.goal, p.pace);
  return Math.max(1, Math.ceil(Number(weeks.toFixed(6))));
}

/** Dia (`YYYY-MM-DD`) em que a meta é atingida, contando de `today`. */
export function targetDate(today: string, weeks: number): string {
  return addDays(today, weeks * 7);
}

/**
 * Metas do dia. Calorias: TMB de Mifflin-St Jeor × fator de atividade
 * (mais 0,035 por dia de treino), com déficit ou superávit do ritmo,
 * arredondadas a 50 e nunca abaixo do mínimo seguro.
 * Proteína em g por kg, arredondada a 5. Água: 35 ml por kg, em litros.
 */
export function dailyGoals(p: Profile): DailyGoals {
  const bmr =
    10 * p.weightKg +
    6.25 * p.heightCm -
    5 * p.age +
    (p.sex === 'f' ? -161 : 5);
  const spent =
    bmr * (ACTIVITY_FACTOR[p.activity] + PER_TRAINING_DAY * p.days.length);
  const rate = weeklyRate(p.goal, p.pace);
  const adjust =
    p.goal === 'perder'
      ? -rate * KCAL_PER_KG.perder
      : p.goal === 'ganhar'
        ? rate * KCAL_PER_KG.ganhar
        : 0;
  const perKg = PROTEIN_PER_KG[p.goal] ?? DEFAULT_PROTEIN_PER_KG;
  return {
    kcal: roundTo(Math.max(MIN_KCAL[p.sex], spent + adjust), 50),
    proteinG: roundTo(p.weightKg * perKg, 5),
    waterL: Math.round(p.weightKg * 0.35) / 10,
  };
}

/** Divisão que o Move escolhe pelos dias de treino e pela experiência. */
export function recommendedSplit(days: number, level: Level): Split {
  if (days <= 3) return 'corpo';
  if (days === 4) return 'supinf';
  return level === 'iniciante' ? 'supinf' : 'ppl';
}

export function resolveSplit(p: Profile): Split {
  return p.split === 'auto'
    ? recommendedSplit(p.days.length, p.level)
    : p.split;
}
