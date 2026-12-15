import {
  dailyGoals,
  goalLabel,
  hasTargetWeight,
  recommendedSplit,
  resolveSplit,
  targetDate,
  validTarget,
  weeklyRate,
  weeksToTarget,
  type Profile,
} from '../../src/domain/profile';

// Pessoa do desenho do primeiro acesso: perder gordura, 84 kg querendo 78.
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

describe('hasTargetWeight', () => {
  it('só perder gordura e ganhar massa têm peso desejado', () => {
    expect(hasTargetWeight('perder')).toBe(true);
    expect(hasTargetWeight('ganhar')).toBe(true);
    expect(hasTargetWeight('forca')).toBe(false);
    expect(hasTargetWeight('condicionamento')).toBe(false);
    expect(hasTargetWeight('saude')).toBe(false);
  });
});

describe('goalLabel', () => {
  it('dá o nome de cada objetivo como aparece nas telas', () => {
    expect(goalLabel('perder')).toBe('Perder gordura');
    expect(goalLabel('ganhar')).toBe('Ganhar massa muscular');
    expect(goalLabel('forca')).toBe('Ficar mais forte');
    expect(goalLabel('condicionamento')).toBe('Ter mais fôlego');
    expect(goalLabel('saude')).toBe('Manter a forma');
  });
});

describe('weeklyRate', () => {
  it('perder: 0,25, 0,5 e 0,75 kg por semana', () => {
    expect(weeklyRate('perder', 'tranquilo')).toBe(0.25);
    expect(weeklyRate('perder', 'moderado')).toBe(0.5);
    expect(weeklyRate('perder', 'acelerado')).toBe(0.75);
  });

  it('ganhar: 0,1, 0,25 e 0,4 kg por semana', () => {
    expect(weeklyRate('ganhar', 'tranquilo')).toBe(0.1);
    expect(weeklyRate('ganhar', 'moderado')).toBe(0.25);
    expect(weeklyRate('ganhar', 'acelerado')).toBe(0.4);
  });

  it('objetivos sem peso desejado não têm ritmo', () => {
    expect(weeklyRate('forca', 'acelerado')).toBe(0);
    expect(weeklyRate('saude', 'moderado')).toBe(0);
  });
});

describe('validTarget', () => {
  it('perder exige peso desejado menor que o de hoje', () => {
    expect(validTarget('perder', 84, 78)).toBe(true);
    expect(validTarget('perder', 84, 84)).toBe(false);
    expect(validTarget('perder', 84, 85)).toBe(false);
  });

  it('ganhar exige peso desejado maior que o de hoje', () => {
    expect(validTarget('ganhar', 70, 72)).toBe(true);
    expect(validTarget('ganhar', 70, 70)).toBe(false);
    expect(validTarget('ganhar', 70, 69)).toBe(false);
  });

  it('os outros objetivos não dependem do peso desejado', () => {
    expect(validTarget('forca', 70, 50)).toBe(true);
    expect(validTarget('saude', 70, 90)).toBe(true);
  });
});

describe('weeksToTarget', () => {
  it('divide a diferença pelo ritmo: 6 kg a 0,5 kg/sem são 12 semanas', () => {
    expect(weeksToTarget(base)).toBe(12);
  });

  it('arredonda para cima: 2 kg a 0,75 kg/sem são 3 semanas', () => {
    expect(weeksToTarget({ ...base, targetKg: 82, pace: 'acelerado' })).toBe(3);
  });

  it('ganhar 2 kg a 0,1 kg/sem são 20 semanas', () => {
    expect(
      weeksToTarget({
        ...base,
        goal: 'ganhar',
        weightKg: 70,
        targetKg: 72,
        pace: 'tranquilo',
      }),
    ).toBe(20);
  });

  it('não soma uma semana por erro de vírgula: 80,1 → 80,4 a 0,1 kg/sem são 3', () => {
    expect(
      weeksToTarget({
        ...base,
        goal: 'ganhar',
        weightKg: 80.1,
        targetKg: 80.4,
        pace: 'tranquilo',
      }),
    ).toBe(3);
  });

  it('diferença pequena conta como ao menos 1 semana', () => {
    expect(weeksToTarget({ ...base, targetKg: 83.9 })).toBe(1);
  });

  it('é 0 sem peso desejado ou com peso desejado inválido', () => {
    expect(weeksToTarget({ ...base, goal: 'forca' })).toBe(0);
    expect(weeksToTarget({ ...base, targetKg: 90 })).toBe(0);
  });
});

describe('targetDate', () => {
  it('soma as semanas a partir de hoje', () => {
    expect(targetDate('2026-12-11', 12)).toBe('2027-03-05');
    expect(targetDate('2026-12-11', 0)).toBe('2026-12-11');
  });
});

describe('dailyGoals', () => {
  it('perder, moderado: gasto menos 500 kcal, 2 g de proteína por kg', () => {
    // TMB 1812,5 × (1,2 + 4 × 0,035) = 2428,75; − 500 = 1928,75 → 1950
    expect(dailyGoals(base)).toEqual({
      kcal: 1950,
      proteinG: 170,
      waterL: 2.9,
    });
  });

  it('ganhar, moderado: gasto mais 300 kcal, 1,8 g por kg', () => {
    // TMB 1642,5 × (1,5 + 5 × 0,035) = 2751,19; + 300 = 3051,19 → 3050
    expect(
      dailyGoals({
        ...base,
        goal: 'ganhar',
        age: 25,
        heightCm: 170,
        weightKg: 70,
        targetKg: 75,
        activity: 'ativo',
        days: [1, 2, 3, 4, 5],
      }),
    ).toEqual({ kcal: 3050, proteinG: 125, waterL: 2.5 });
  });

  it('manter a forma: sem ajuste, 1,6 g por kg, fórmula feminina', () => {
    // TMB 1320,25 × (1,35 + 3 × 0,035) = 1920,96 → 1900
    expect(
      dailyGoals({
        ...base,
        goal: 'saude',
        sex: 'f',
        age: 30,
        heightCm: 165,
        weightKg: 60,
        activity: 'misto',
        days: [1, 3, 5],
      }),
    ).toEqual({ kcal: 1900, proteinG: 95, waterL: 2.1 });
  });

  it('ficar mais forte usa 1,8 g por kg e não mexe nas calorias', () => {
    const forte = dailyGoals({ ...base, goal: 'forca' });
    expect(forte.proteinG).toBe(150);
    // TMB 1812,5 × 1,34 = 2428,75 → 2450
    expect(forte.kcal).toBe(2450);
  });

  it('ter mais fôlego usa 1,6 g por kg', () => {
    expect(dailyGoals({ ...base, goal: 'condicionamento' }).proteinG).toBe(135);
  });

  it('nunca fica abaixo de 1200 kcal para mulheres nem de 1500 para homens', () => {
    const pequena: Profile = {
      ...base,
      sex: 'f',
      age: 60,
      heightCm: 150,
      weightKg: 45,
      targetKg: 40,
      pace: 'acelerado',
      days: [],
    };
    expect(dailyGoals(pequena).kcal).toBe(1200);
    expect(dailyGoals({ ...pequena, sex: 'm' }).kcal).toBe(1500);
  });
});

describe('recommendedSplit', () => {
  it('até 3 dias: corpo inteiro', () => {
    expect(recommendedSplit(0, 'iniciante')).toBe('corpo');
    expect(recommendedSplit(2, 'avancado')).toBe('corpo');
    expect(recommendedSplit(3, 'intermediario')).toBe('corpo');
  });

  it('4 dias: superior e inferior', () => {
    expect(recommendedSplit(4, 'avancado')).toBe('supinf');
  });

  it('5 ou mais: superior e inferior para quem começa, senão empurrar, puxar e pernas', () => {
    expect(recommendedSplit(5, 'iniciante')).toBe('supinf');
    expect(recommendedSplit(5, 'basico')).toBe('ppl');
    expect(recommendedSplit(6, 'avancado')).toBe('ppl');
  });
});

describe('resolveSplit', () => {
  it('"Deixa o Move escolher" vira a divisão recomendada', () => {
    expect(resolveSplit(base)).toBe('supinf');
  });

  it('a escolha da pessoa vale quando não é automática', () => {
    expect(resolveSplit({ ...base, split: 'grupo' })).toBe('grupo');
  });
});
