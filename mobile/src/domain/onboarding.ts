import {
  hasTargetWeight,
  resolveSplit,
  validTarget,
  type Activity,
  type Equipment,
  type Goal,
  type Level,
  type Pace,
  type Place,
  type Profile,
  type Region,
  type Sex,
  type Split,
} from './profile';

/**
 * Passos e respostas do primeiro acesso (canvas "Primeiro acesso").
 * Dias da semana seguem a API: 0 = domingo.
 */
export type Step =
  | 'inicio'
  | 'objetivo'
  | 'voce'
  | 'peso'
  | 'previsao'
  | 'rotina'
  | 'experiencia'
  | 'local'
  | 'agenda'
  | 'treino'
  | 'limites'
  | 'gerando'
  | 'pronto';

export type Answers = {
  goal: Goal | null;
  sex: Sex | null;
  age: number;
  heightCm: number;
  weightKg: number;
  targetKg: number;
  pace: Pace;
  activity: Activity | null;
  level: Level | null;
  place: Place | null;
  equipment: Equipment[];
  days: number[];
  minutes: Profile['minutes'];
  split: Split | 'auto' | null;
  limits: Region[];
  /** "Nenhuma dor": responde os cuidados sem marcar ponto. */
  noPain: boolean;
};

const STEPS: Step[] = [
  'inicio',
  'objetivo',
  'voce',
  'peso',
  'previsao',
  'rotina',
  'experiencia',
  'local',
  'agenda',
  'treino',
  'limites',
  'gerando',
  'pronto',
];

const NUMBER: Partial<Record<Step, number>> = {
  objetivo: 1,
  voce: 2,
  peso: 3,
  previsao: 3,
  rotina: 4,
  experiencia: 5,
  local: 6,
  agenda: 7,
  treino: 8,
  limites: 9,
};

export const QUESTION_COUNT = 9;

/** A semana do app começa na segunda. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function initialAnswers(): Answers {
  return {
    goal: null,
    sex: null,
    age: 25,
    heightCm: 170,
    weightKg: 70,
    targetKg: 70,
    pace: 'moderado',
    activity: null,
    level: null,
    place: null,
    equipment: [],
    days: [],
    minutes: 60,
    split: null,
    limits: [],
    noPain: false,
  };
}

const withTarget = (a: Answers) => a.goal !== null && hasTargetWeight(a.goal);

export function nextStep(step: Step, a: Answers): Step | null {
  if (step === 'peso') return withTarget(a) ? 'previsao' : 'rotina';
  return STEPS[STEPS.indexOf(step) + 1] ?? null;
}

export function prevStep(step: Step, a: Answers): Step | null {
  if (step === 'rotina') return withTarget(a) ? 'previsao' : 'peso';
  return STEPS[STEPS.indexOf(step) - 1] ?? null;
}

/** De 1 a 9 nas perguntas; 0 fora delas. */
export function questionNumber(step: Step): number {
  return NUMBER[step] ?? 0;
}

/** Perguntas de um toque seguem sozinhas; em casa com equipamentos falta escolher quais. */
export function autoAdvances(step: Step, a: Answers): boolean {
  if (step === 'local') return a.place !== 'casa-equip';
  return (
    step === 'objetivo' ||
    step === 'rotina' ||
    step === 'experiencia' ||
    step === 'treino'
  );
}

export function canContinue(step: Step, a: Answers): boolean {
  switch (step) {
    case 'objetivo':
      return a.goal !== null;
    case 'voce':
      return a.sex !== null;
    case 'peso':
      return a.goal === null || validTarget(a.goal, a.weightKg, a.targetKg);
    case 'rotina':
      return a.activity !== null;
    case 'experiencia':
      return a.level !== null;
    case 'local':
      return a.place !== null;
    case 'agenda':
      return a.days.length > 0;
    case 'treino':
      return a.split !== null;
    case 'limites':
      return a.noPain || a.limits.length > 0;
    default:
      return true;
  }
}

/** Ao escolher o objetivo, sugere uma meta: 6 kg a menos para perder, 4 a mais para ganhar. */
export function chooseGoal(a: Answers, goal: Goal): Answers {
  const delta = goal === 'perder' ? -6 : goal === 'ganhar' ? 4 : 0;
  return { ...a, goal, targetKg: Math.round((a.weightKg + delta) * 10) / 10 };
}

/** Soma `delta` com uma casa decimal, dentro de [min, max]. */
export function adjust(value: number, delta: number, min: number, max: number) {
  const next = Math.round((value + delta) * 10) / 10;
  return Math.min(max, Math.max(min, next));
}

export function toggleDay(days: number[], day: number): number[] {
  return days.includes(day)
    ? days.filter((d) => d !== day)
    : [...days, day].sort((x, y) => x - y);
}

export function toggleLimit(a: Answers, region: Region): Answers {
  const limits = a.limits.includes(region)
    ? a.limits.filter((r) => r !== region)
    : [...a.limits, region];
  return { ...a, limits, noPain: false };
}

export function togglePain(a: Answers): Answers {
  return { ...a, limits: [], noPain: !a.noPain };
}

const HINTS = [
  'Toque nos dias abaixo',
  'Um começo. Corpo inteiro.',
  'Ótimo para criar o hábito.',
  'Ótimo para criar o hábito.',
  'Equilíbrio entre treino e descanso.',
];

export function daysHint(count: number): string {
  return HINTS[count] ?? 'Ritmo forte. Vamos cuidar do descanso.';
}

export const SPLIT_INFO: Record<Split, { label: string; short: string[] }> = {
  corpo: { label: 'Corpo inteiro', short: ['A', 'B'] },
  supinf: { label: 'Superior e inferior', short: ['S', 'I'] },
  ppl: { label: 'Empurrar, puxar e pernas', short: ['E', 'P', 'L'] },
  grupo: { label: 'Um grupo por dia', short: ['1', '2', '3', '4', '5'] },
};

/** Letra do treino em cada dia, de segunda a domingo ('' no descanso). */
export function splitWeek(split: Split, days: number[]): string[] {
  const short = SPLIT_INFO[split].short;
  let n = 0;
  return WEEK_ORDER.map((d) =>
    days.includes(d) ? short[n++ % short.length] : '',
  );
}

const PLACE_TEXT: Record<Place, string> = {
  academia: 'na academia',
  'casa-equip': 'em casa',
  'casa-livre': 'em casa, sem equipamentos',
  livre: 'ao ar livre',
};

const MINUTES_TEXT: Record<Profile['minutes'], string> = {
  30: '30 min',
  45: '45 min',
  60: '1 h',
  90: '1h30',
};

export function minutesLabel(minutes: Profile['minutes']): string {
  return MINUTES_TEXT[minutes];
}

export function placeText(place: Place): string {
  return PLACE_TEXT[place];
}

export function planSummary(p: Profile): { title: string; detail: string } {
  const n = p.days.length;
  return {
    title: SPLIT_INFO[resolveSplit(p)].label,
    detail: `${n} ${n === 1 ? 'treino' : 'treinos'} de ${MINUTES_TEXT[p.minutes]} por semana, ${PLACE_TEXT[p.place]}`,
  };
}

/** Respostas completas viram o perfil das contas; falta algo, null. */
export function toProfile(a: Answers): Profile | null {
  const { goal, sex, activity, level, place, split } = a;
  if (!goal || !sex || !activity || !level || !place || !split) return null;
  if (a.days.length === 0) return null;
  return {
    goal,
    sex,
    age: a.age,
    heightCm: a.heightCm,
    weightKg: a.weightKg,
    targetKg: hasTargetWeight(goal) ? a.targetKg : a.weightKg,
    pace: a.pace,
    activity,
    level,
    place,
    equipment: place === 'casa-equip' ? a.equipment : [],
    days: a.days,
    minutes: a.minutes,
    split,
    limits: a.limits,
  };
}
