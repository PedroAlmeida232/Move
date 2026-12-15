import {
  resolveSplit,
  type Equipment,
  type Goal,
  type Level,
  type Profile,
  type Region,
  type Split,
} from './profile';

/**
 * Monta o plano semanal a partir das respostas do primeiro acesso.
 * Cada treino é uma sequência de movimentos (slots); em cada slot entra o
 * primeiro exercício do catálogo que cabe no espaço da pessoa, não força
 * os pontos com dor e ainda não está no treino do dia.
 */
export type Slot =
  | 'agachar'
  | 'quadril'
  | 'gluteo'
  | 'panturrilha'
  | 'empurrarH'
  | 'empurrarV'
  | 'puxarH'
  | 'puxarV'
  | 'lateral'
  | 'posterior'
  | 'biceps'
  | 'triceps'
  | 'core'
  | 'cardio';

/** `academia` resume o que só existe lá: máquinas, polias e barra olímpica. */
export type Need = 'academia' | Equipment;

export type CatalogExercise = {
  slot: Slot;
  name: string;
  needs: Need[];
  stresses: Region[];
  /** Repetições fixas (tempo, por lado); sem isso, valem as do objetivo. */
  reps?: string;
  sets?: number;
};

export type GeneratedExercise = { name: string; sets: number; reps: string };
export type GeneratedDay = {
  weekday: number;
  name: string;
  exercises: GeneratedExercise[];
};

const ex = (
  slot: Slot,
  name: string,
  needs: Need[],
  stresses: Region[],
  extra: { reps?: string; sets?: number } = {},
): CatalogExercise => ({ slot, name, needs, stresses, ...extra });

/** Em cada slot, da opção preferida para a de menos recursos. */
export const EXERCISES: CatalogExercise[] = [
  ex(
    'agachar',
    'Agachamento livre',
    ['academia'],
    ['joelho', 'lombar', 'pescoco'],
  ),
  ex('agachar', 'Leg press', ['academia'], ['joelho']),
  ex('agachar', 'Agachamento goblet com halter', ['halteres'], ['joelho']),
  ex(
    'agachar',
    'Agachamento goblet com kettlebell',
    ['kettlebell'],
    ['joelho'],
  ),
  ex('agachar', 'Agachamento com elástico', ['elasticos'], ['joelho']),
  ex('agachar', 'Agachamento sem peso', [], ['joelho']),

  ex('quadril', 'Levantamento terra romeno', ['academia'], ['lombar']),
  ex('quadril', 'Stiff com halteres', ['halteres'], ['lombar']),
  ex('quadril', 'Kettlebell swing', ['kettlebell'], ['lombar']),
  ex('quadril', 'Mesa flexora', ['academia'], ['joelho']),
  ex('quadril', 'Ponte de glúteos', [], []),

  ex('gluteo', 'Elevação de quadril com barra', ['academia'], []),
  ex('gluteo', 'Afundo com halteres', ['halteres'], ['joelho', 'quadril']),
  ex('gluteo', 'Afundo', [], ['joelho', 'quadril']),
  ex('gluteo', 'Abdução com elástico', ['elasticos'], ['quadril']),
  ex('gluteo', 'Ponte de glúteos unilateral', [], [], { reps: '12 por lado' }),

  ex('panturrilha', 'Panturrilha na máquina', ['academia'], []),
  ex('panturrilha', 'Panturrilha em pé', [], []),

  ex('empurrarH', 'Supino reto com barra', ['academia'], ['ombro', 'punho']),
  ex('empurrarH', 'Supino com halteres', ['halteres', 'banco'], ['ombro']),
  ex('empurrarH', 'Supino no chão com halteres', ['halteres'], ['ombro']),
  ex('empurrarH', 'Supino na máquina', ['academia'], ['ombro']),
  ex('empurrarH', 'Flexão de braço', [], ['ombro', 'punho']),
  ex('empurrarH', 'Flexão com joelhos no chão', [], ['ombro', 'punho']),

  ex('empurrarV', 'Desenvolvimento na máquina', ['academia'], ['ombro']),
  ex('empurrarV', 'Desenvolvimento com halteres', ['halteres'], ['ombro']),
  ex('empurrarV', 'Desenvolvimento com elástico', ['elasticos'], ['ombro']),
  ex('empurrarV', 'Flexão pike', [], ['ombro', 'punho']),

  ex('puxarV', 'Puxada na polia alta', ['academia'], ['ombro']),
  ex('puxarV', 'Barra fixa', ['barra'], ['ombro']),
  ex('puxarV', 'Puxada com elástico', ['elasticos'], ['ombro']),

  ex('puxarH', 'Remada baixa na polia', ['academia'], []),
  ex('puxarH', 'Remada unilateral com halter', ['halteres'], [], {
    reps: '10 por lado',
  }),
  ex('puxarH', 'Remada com elástico', ['elasticos'], []),
  ex('puxarH', 'Remada invertida', [], []),
  ex('puxarH', 'Superman com puxada', [], ['lombar']),

  ex('lateral', 'Elevação lateral na polia', ['academia'], ['ombro']),
  ex('lateral', 'Elevação lateral com halteres', ['halteres'], ['ombro']),
  ex('lateral', 'Elevação lateral com elástico', ['elasticos'], ['ombro']),

  ex('posterior', 'Face pull', ['academia'], []),
  ex('posterior', 'Crucifixo inverso com halteres', ['halteres'], []),
  ex('posterior', 'Face pull com elástico', ['elasticos'], []),
  ex('posterior', 'Y-T-W deitado', [], []),

  ex('biceps', 'Rosca direta na barra', ['academia'], ['punho']),
  ex('biceps', 'Rosca alternada com halteres', ['halteres'], []),
  ex('biceps', 'Rosca com elástico', ['elasticos'], []),
  ex('biceps', 'Remada invertida supinada', [], []),

  ex('triceps', 'Tríceps corda na polia', ['academia'], []),
  ex('triceps', 'Tríceps francês com halter', ['halteres'], ['ombro']),
  ex('triceps', 'Tríceps com elástico', ['elasticos'], []),
  ex('triceps', 'Mergulho no banco', [], ['ombro', 'punho']),

  ex('core', 'Prancha frontal', [], [], { reps: '30-40s' }),
  ex('core', 'Dead bug', [], [], { reps: '10 por lado' }),
  ex('core', 'Pallof press', ['academia'], [], { reps: '10 por lado' }),
  ex('core', 'Bird dog', [], [], { reps: '10 por lado' }),
  ex('core', 'Abdominal supra', [], ['pescoco'], { reps: '15' }),

  ex('cardio', 'Bicicleta ergométrica', ['academia'], [], {
    sets: 1,
    reps: '10-15 min',
  }),
  ex('cardio', 'Pular corda', ['corda'], ['joelho'], { reps: '1 min' }),
  ex('cardio', 'Polichinelo', [], ['joelho'], { reps: '40s' }),
  ex('cardio', 'Mountain climber', [], ['punho', 'ombro'], { reps: '30s' }),
  ex('cardio', 'Caminhada rápida', [], [], { sets: 1, reps: '10-15 min' }),
];

type Session = { name: string; slots: Slot[] };

const LEGS: Slot[] = [
  'agachar',
  'quadril',
  'gluteo',
  'panturrilha',
  'core',
  'agachar',
  'gluteo',
  'core',
];

const SESSIONS: Record<Split, Session[]> = {
  corpo: [
    {
      name: 'Corpo inteiro A',
      slots: [
        'agachar',
        'empurrarH',
        'puxarV',
        'quadril',
        'lateral',
        'core',
        'biceps',
        'triceps',
      ],
    },
    {
      name: 'Corpo inteiro B',
      slots: [
        'quadril',
        'empurrarV',
        'puxarH',
        'gluteo',
        'posterior',
        'core',
        'triceps',
        'biceps',
      ],
    },
  ],
  supinf: [
    {
      name: 'Superior',
      slots: [
        'empurrarH',
        'puxarH',
        'empurrarV',
        'puxarV',
        'lateral',
        'biceps',
        'triceps',
        'core',
      ],
    },
    { name: 'Inferior', slots: LEGS },
  ],
  ppl: [
    {
      name: 'Empurrar',
      slots: [
        'empurrarH',
        'empurrarV',
        'lateral',
        'triceps',
        'empurrarH',
        'triceps',
        'core',
        'core',
      ],
    },
    {
      name: 'Puxar',
      slots: [
        'puxarV',
        'puxarH',
        'posterior',
        'biceps',
        'puxarH',
        'biceps',
        'core',
        'core',
      ],
    },
    { name: 'Pernas', slots: LEGS },
  ],
  grupo: [
    {
      name: 'Peito e tríceps',
      slots: [
        'empurrarH',
        'empurrarH',
        'empurrarH',
        'triceps',
        'triceps',
        'core',
        'triceps',
        'core',
      ],
    },
    {
      name: 'Costas e bíceps',
      slots: [
        'puxarV',
        'puxarH',
        'puxarH',
        'biceps',
        'biceps',
        'posterior',
        'puxarV',
        'core',
      ],
    },
    { name: 'Pernas', slots: LEGS },
    {
      name: 'Ombros',
      slots: [
        'empurrarV',
        'lateral',
        'posterior',
        'empurrarV',
        'lateral',
        'posterior',
        'core',
        'core',
      ],
    },
    {
      name: 'Braços e abdômen',
      slots: [
        'biceps',
        'triceps',
        'biceps',
        'triceps',
        'core',
        'core',
        'biceps',
        'triceps',
      ],
    },
  ],
};

const COUNT_BY_MINUTES: Record<Profile['minutes'], number> = {
  30: 4,
  45: 5,
  60: 6,
  90: 8,
};

const SETS_BY_LEVEL: Record<Level, number> = {
  iniciante: 3,
  basico: 3,
  intermediario: 4,
  avancado: 4,
};

const REPS_BY_GOAL: Record<Goal, string> = {
  forca: '6-8',
  ganhar: '8-12',
  perder: '10-12',
  saude: '10-12',
  condicionamento: '12-15',
};

const ALL_NEEDS: Need[] = [
  'academia',
  'halteres',
  'elasticos',
  'barra',
  'kettlebell',
  'banco',
  'corda',
];

/** A semana do app começa na segunda; na API, 0 é domingo. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** O que dá para usar no lugar escolhido. Peso do corpo vale sempre. */
export function availableEquipment(p: Profile): Need[] {
  if (p.place === 'academia') return ALL_NEEDS;
  if (p.place === 'casa-equip') return p.equipment;
  return [];
}

export function buildPlan(p: Profile): GeneratedDay[] {
  const have = new Set(availableEquipment(p));
  const fits = (e: CatalogExercise, used: Set<string>) =>
    !used.has(e.name) &&
    e.needs.every((n) => have.has(n)) &&
    !e.stresses.some((r) => p.limits.includes(r));
  const pick = (slot: Slot, used: Set<string>) =>
    EXERCISES.find((e) => e.slot === slot && fits(e, used));

  const sets = SETS_BY_LEVEL[p.level];
  const reps = REPS_BY_GOAL[p.goal];
  const toPlan = (e: CatalogExercise): GeneratedExercise => ({
    name: e.name,
    sets: e.sets ?? sets,
    reps: e.reps ?? reps,
  });

  const total = COUNT_BY_MINUTES[p.minutes];
  const cardio = p.goal === 'condicionamento';
  const sessions = SESSIONS[resolveSplit(p)];
  const days = WEEK_ORDER.filter((d) => p.days.includes(d));

  return days.map((weekday, i) => {
    const session = sessions[i % sessions.length];
    const used = new Set<string>();
    const chosen: CatalogExercise[] = [];
    for (const slot of session.slots) {
      if (chosen.length === total - (cardio ? 1 : 0)) break;
      const e = pick(slot, used);
      if (!e) continue;
      used.add(e.name);
      chosen.push(e);
    }
    // A caminhada não tem requisito nem força nada: sempre há um cardio.
    if (cardio) chosen.push(pick('cardio', used)!);
    return { weekday, name: session.name, exercises: chosen.map(toPlan) };
  });
}
