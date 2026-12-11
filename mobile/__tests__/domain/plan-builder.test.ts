import {
  EXERCISES,
  availableEquipment,
  buildPlan,
  type GeneratedDay,
} from '../../src/domain/plan-builder';
import type { Profile, Region } from '../../src/domain/profile';

const base: Profile = {
  goal: 'ganhar',
  sex: 'm',
  age: 29,
  heightCm: 178,
  weightKg: 75,
  targetKg: 80,
  pace: 'moderado',
  activity: 'sentado',
  level: 'intermediario',
  place: 'academia',
  equipment: [],
  days: [1, 3, 5],
  minutes: 60,
  split: 'auto',
  limits: [],
};

const byName = new Map(EXERCISES.map((e) => [e.name, e]));
const allExercises = (plan: GeneratedDay[]) =>
  plan.flatMap((d) => d.exercises.map((e) => byName.get(e.name)!));

describe('availableEquipment', () => {
  it('academia tem tudo', () => {
    expect(availableEquipment({ ...base, place: 'academia' })).toEqual([
      'academia',
      'halteres',
      'elasticos',
      'barra',
      'kettlebell',
      'banco',
      'corda',
    ]);
  });

  it('em casa com equipamentos: só o que a pessoa marcou', () => {
    expect(
      availableEquipment({
        ...base,
        place: 'casa-equip',
        equipment: ['halteres', 'banco'],
      }),
    ).toEqual(['halteres', 'banco']);
  });

  it('em casa sem equipamentos e ao ar livre: só o peso do corpo', () => {
    const marcado = { ...base, equipment: ['halteres' as const] };
    expect(availableEquipment({ ...marcado, place: 'casa-livre' })).toEqual([]);
    expect(availableEquipment({ ...marcado, place: 'livre' })).toEqual([]);
  });
});

describe('buildPlan: dias e divisão', () => {
  it('3 dias em corpo inteiro alternam A e B', () => {
    expect(buildPlan(base).map((d) => [d.weekday, d.name])).toEqual([
      [1, 'Corpo inteiro A'],
      [3, 'Corpo inteiro B'],
      [5, 'Corpo inteiro A'],
    ]);
  });

  it('a semana começa na segunda: domingo (0) é o último dia', () => {
    const plan = buildPlan({ ...base, days: [0, 6, 2, 4], split: 'supinf' });
    expect(plan.map((d) => [d.weekday, d.name])).toEqual([
      [2, 'Superior'],
      [4, 'Inferior'],
      [6, 'Superior'],
      [0, 'Inferior'],
    ]);
  });

  it('empurrar, puxar e pernas em 6 dias repete o ciclo', () => {
    const plan = buildPlan({
      ...base,
      days: [1, 2, 3, 4, 5, 6],
      split: 'auto',
    });
    expect(plan.map((d) => d.name)).toEqual([
      'Empurrar',
      'Puxar',
      'Pernas',
      'Empurrar',
      'Puxar',
      'Pernas',
    ]);
  });

  it('um grupo por dia segue a ordem dos grupos', () => {
    const plan = buildPlan({ ...base, days: [1, 2, 3, 4, 5], split: 'grupo' });
    expect(plan.map((d) => d.name)).toEqual([
      'Peito e tríceps',
      'Costas e bíceps',
      'Pernas',
      'Ombros',
      'Braços e abdômen',
    ]);
  });

  it('ignora dias repetidos ou fora de 0 a 6', () => {
    const plan = buildPlan({ ...base, days: [1, 1, 7, -1, 3] });
    expect(plan.map((d) => d.weekday)).toEqual([1, 3]);
  });

  it('sem dias, não há treino', () => {
    expect(buildPlan({ ...base, days: [] })).toEqual([]);
  });
});

describe('buildPlan: exercícios', () => {
  it('monta o corpo inteiro A da academia na ordem dos movimentos', () => {
    const [a] = buildPlan(base);
    expect(a.exercises).toEqual([
      { name: 'Agachamento livre', sets: 4, reps: '8-12' },
      { name: 'Supino reto com barra', sets: 4, reps: '8-12' },
      { name: 'Puxada na polia alta', sets: 4, reps: '8-12' },
      { name: 'Levantamento terra romeno', sets: 4, reps: '8-12' },
      { name: 'Elevação lateral na polia', sets: 4, reps: '8-12' },
      { name: 'Prancha frontal', sets: 4, reps: '30-40s' },
    ]);
  });

  it.each([
    [30, 4],
    [45, 5],
    [60, 6],
    [90, 8],
  ] as const)('%i min de treino têm %i exercícios', (minutes, count) => {
    for (const day of buildPlan({ ...base, minutes, days: [1, 2, 3, 4, 5] }))
      expect(day.exercises).toHaveLength(count);
  });

  it('séries pela experiência: 3 para quem começa ou tem menos de 1 ano, 4 depois', () => {
    const series = (level: Profile['level']) =>
      buildPlan({ ...base, level })[0].exercises[0].sets;
    expect(series('iniciante')).toBe(3);
    expect(series('basico')).toBe(3);
    expect(series('intermediario')).toBe(4);
    expect(series('avancado')).toBe(4);
  });

  it('repetições pelo objetivo', () => {
    const reps = (goal: Profile['goal']) =>
      buildPlan({ ...base, goal })[0].exercises[0].reps;
    expect(reps('forca')).toBe('6-8');
    expect(reps('ganhar')).toBe('8-12');
    expect(reps('perder')).toBe('10-12');
    expect(reps('saude')).toBe('10-12');
    expect(reps('condicionamento')).toBe('12-15');
  });

  it('não repete exercício no mesmo dia', () => {
    const splits = ['corpo', 'supinf', 'ppl', 'grupo'] as const;
    const places = ['academia', 'casa-livre'] as const;
    for (const split of splits)
      for (const place of places)
        for (const day of buildPlan({
          ...base,
          split,
          place,
          minutes: 90,
          days: [1, 2, 3, 4, 5, 6],
        })) {
          const nomes = day.exercises.map((e) => e.name);
          expect(new Set(nomes).size).toBe(nomes.length);
        }
  });

  it('em casa sem equipamentos, só entram exercícios com o peso do corpo', () => {
    const plan = buildPlan({
      ...base,
      place: 'casa-livre',
      split: 'ppl',
      minutes: 90,
      days: [1, 2, 3, 4, 5, 6],
    });
    for (const e of allExercises(plan)) expect(e.needs).toEqual([]);
    expect(plan[0].exercises[0].name).toBe('Flexão de braço');
  });

  it('em casa com equipamentos, usa o que a pessoa tem', () => {
    const plan = buildPlan({
      ...base,
      place: 'casa-equip',
      equipment: ['halteres', 'banco'],
      split: 'supinf',
      days: [1, 4],
    });
    expect(plan[0].exercises[0].name).toBe('Supino com halteres');
    for (const e of allExercises(plan))
      for (const need of e.needs) expect(['halteres', 'banco']).toContain(need);
  });

  it('com halteres sem banco, o supino vai para o chão', () => {
    const plan = buildPlan({
      ...base,
      place: 'casa-equip',
      equipment: ['halteres'],
      split: 'supinf',
      days: [1, 4],
    });
    expect(plan[0].exercises[0].name).toBe('Supino no chão com halteres');
  });

  it.each([
    'pescoco',
    'ombro',
    'lombar',
    'punho',
    'quadril',
    'joelho',
  ] as const)(
    'com dor em %s, nenhum exercício força esse ponto',
    (limit: Region) => {
      for (const place of ['academia', 'casa-livre'] as const) {
        const plan = buildPlan({
          ...base,
          place,
          limits: [limit],
          split: 'grupo',
          minutes: 90,
          days: [1, 2, 3, 4, 5],
        });
        for (const e of allExercises(plan))
          expect(e.stresses).not.toContain(limit);
      }
    },
  );

  it('com dor no joelho, o corpo inteiro A pula o agachamento', () => {
    const [a] = buildPlan({ ...base, limits: ['joelho'] });
    expect(a.exercises[0].name).toBe('Supino reto com barra');
    expect(a.exercises.map((e) => e.name)).not.toContain('Agachamento livre');
  });

  it('ter mais fôlego termina cada treino com um exercício de cardio', () => {
    for (const place of ['academia', 'casa-livre'] as const) {
      const plan = buildPlan({
        ...base,
        goal: 'condicionamento',
        place,
        days: [1, 3, 5],
      });
      for (const day of plan) {
        expect(day.exercises).toHaveLength(6);
        const ultimo = byName.get(day.exercises[5].name)!;
        expect(ultimo.slot).toBe('cardio');
      }
    }
    const [academia] = buildPlan({ ...base, goal: 'condicionamento' });
    expect(academia.exercises[5]).toEqual({
      name: 'Bicicleta ergométrica',
      sets: 1,
      reps: '10-15 min',
    });
  });

  it('cardio respeita as dores: joelho e punho deixam a caminhada', () => {
    const [a] = buildPlan({
      ...base,
      goal: 'condicionamento',
      place: 'casa-livre',
      limits: ['joelho', 'punho'],
    });
    expect(a.exercises.at(-1)!.name).toBe('Caminhada rápida');
  });

  it('nomes e repetições cabem nos limites da API', () => {
    for (const e of EXERCISES) {
      expect(e.name.length).toBeLessThanOrEqual(100);
      expect((e.reps ?? '').length).toBeLessThanOrEqual(30);
    }
  });
});
