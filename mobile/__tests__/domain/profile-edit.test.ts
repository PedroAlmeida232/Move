import {
  canSave,
  changedKeys,
  changesPlan,
  resolveGoals,
  sameGoals,
  withGoal,
} from '../../src/domain/profile-edit';
import { dailyGoals, type Profile } from '../../src/domain/profile';

const base: Profile = {
  goal: 'perder',
  sex: 'm',
  age: 29,
  heightCm: 178,
  weightKg: 84,
  targetKg: 78,
  pace: 'moderado',
  activity: 'sentado',
  level: 'intermediario',
  place: 'academia',
  equipment: [],
  days: [1, 2, 4, 5],
  minutes: 60,
  split: 'auto',
  limits: [],
};

describe('changedKeys', () => {
  it('lista os campos que mudaram, comparando listas pelo conteúdo', () => {
    expect(changedKeys(base, { ...base })).toEqual([]);
    expect(changedKeys(base, { ...base, age: 30, days: [1, 2, 4, 5] })).toEqual(
      ['age'],
    );
    expect(
      changedKeys(base, { ...base, limits: ['joelho'], minutes: 45 }),
    ).toEqual(['minutes', 'limits']);
  });
});

describe('changesPlan', () => {
  it('objetivo, experiência, lugar, equipamentos, dias, tempo, divisão e dores refazem o plano', () => {
    const muda: Partial<Profile>[] = [
      { goal: 'ganhar' },
      { level: 'avancado' },
      { place: 'livre' },
      { equipment: ['halteres'] },
      { days: [1] },
      { minutes: 30 },
      { split: 'ppl' },
      { limits: ['ombro'] },
    ];
    for (const m of muda)
      expect(changesPlan(base, { ...base, ...m })).toBe(true);
  });

  it('medidas, ritmo, dia a dia e peso desejado só mudam as metas', () => {
    const naoMuda: Partial<Profile>[] = [
      { age: 40 },
      { heightCm: 160 },
      { sex: 'f' },
      { pace: 'acelerado' },
      { activity: 'ativo' },
      { targetKg: 75 },
    ];
    for (const m of naoMuda)
      expect(changesPlan(base, { ...base, ...m })).toBe(false);
  });
});

describe('resolveGoals', () => {
  it('no automático, usa a conta do perfil', () => {
    expect(resolveGoals(base, { auto: true, kcal: 1, proteinG: 1 })).toEqual(
      dailyGoals(base),
    );
  });

  it('no manual, usa calorias e proteína da pessoa; a água segue a conta', () => {
    expect(
      resolveGoals(base, { auto: false, kcal: 2200, proteinG: 150 }),
    ).toEqual({
      kcal: 2200,
      proteinG: 150,
      waterL: dailyGoals(base).waterL,
    });
  });
});

describe('sameGoals', () => {
  it('dois automáticos são iguais, seja qual for o número guardado', () => {
    expect(
      sameGoals(
        { auto: true, kcal: 1, proteinG: 1 },
        { auto: true, kcal: 2, proteinG: 2 },
      ),
    ).toBe(true);
  });

  it('manual compara os valores', () => {
    const m = { auto: false, kcal: 2000, proteinG: 150 };
    expect(sameGoals(m, { ...m })).toBe(true);
    expect(sameGoals(m, { ...m, kcal: 2050 })).toBe(false);
    expect(sameGoals(m, { ...m, proteinG: 155 })).toBe(false);
    expect(sameGoals(m, { ...m, auto: true })).toBe(false);
  });
});

describe('canSave', () => {
  it('pede ao menos um dia de treino e um peso desejado na direção do objetivo', () => {
    expect(canSave(base)).toBe(true);
    expect(canSave({ ...base, days: [] })).toBe(false);
    expect(canSave({ ...base, targetKg: 90 })).toBe(false);
  });
});

describe('withGoal', () => {
  it('troca o objetivo e sugere o peso desejado a partir do peso de hoje', () => {
    expect(withGoal(base, 'ganhar')).toEqual({
      ...base,
      goal: 'ganhar',
      targetKg: 88,
    });
    expect(withGoal(base, 'saude')).toEqual({
      ...base,
      goal: 'saude',
      targetKg: 84,
    });
  });

  it('voltar para perder sugere 6 kg a menos, em uma casa decimal', () => {
    const ganhando: Profile = { ...base, goal: 'ganhar', weightKg: 64.1, targetKg: 68 };
    expect(withGoal(ganhando, 'perder')).toEqual({
      ...ganhando,
      goal: 'perder',
      targetKg: 58.1,
    });
  });

  it('manter o mesmo objetivo não mexe no peso desejado', () => {
    expect(withGoal(base, 'perder')).toBe(base);
  });
});
