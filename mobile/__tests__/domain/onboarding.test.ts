import {
  QUESTION_COUNT,
  adjust,
  autoAdvances,
  canContinue,
  chooseGoal,
  daysHint,
  initialAnswers,
  minutesLabel,
  placeText,
  nextStep,
  planSummary,
  prevStep,
  questionNumber,
  splitWeek,
  toggleDay,
  toggleLimit,
  toProfile,
  togglePain,
  WEEK_ORDER,
  type Answers,
} from '../../src/domain/onboarding';

// Respostas completas da pessoa do desenho: perder gordura, 84 kg querendo 78.
const completas: Answers = {
  ...initialAnswers(),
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
  days: [1, 2, 4, 5],
  minutes: 60,
  split: 'auto',
  limits: [],
  noPain: true,
};

describe('initialAnswers', () => {
  it('começa sem escolhas e com valores médios nas rodas e na régua', () => {
    expect(initialAnswers()).toEqual({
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
    });
  });
});

describe('ordem dos passos', () => {
  it('vai das boas-vindas ao plano pronto, com a previsão só para perder ou ganhar', () => {
    const perder = { ...completas, goal: 'perder' as const };
    const passos = ['inicio'];
    let passo = nextStep('inicio', perder);
    while (passo) {
      passos.push(passo);
      passo = nextStep(passo, perder);
    }
    expect(passos).toEqual([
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
    ]);
  });

  it('pula a previsão quando o objetivo não tem peso desejado', () => {
    const forca = { ...completas, goal: 'forca' as const };
    expect(nextStep('peso', forca)).toBe('rotina');
    expect(prevStep('rotina', forca)).toBe('peso');
  });

  it('volta pela previsão quando o objetivo tem peso desejado', () => {
    expect(nextStep('peso', completas)).toBe('previsao');
    expect(prevStep('rotina', completas)).toBe('previsao');
  });

  it('volta um passo e não passa das boas-vindas', () => {
    expect(prevStep('voce', completas)).toBe('objetivo');
    expect(prevStep('objetivo', completas)).toBe('inicio');
    expect(prevStep('inicio', completas)).toBeNull();
  });

  it('não há passo depois do plano pronto', () => {
    expect(nextStep('pronto', completas)).toBeNull();
  });
});

describe('questionNumber', () => {
  it('numera as nove perguntas; a previsão divide o número do peso', () => {
    expect(QUESTION_COUNT).toBe(9);
    expect(questionNumber('objetivo')).toBe(1);
    expect(questionNumber('peso')).toBe(3);
    expect(questionNumber('previsao')).toBe(3);
    expect(questionNumber('limites')).toBe(9);
  });

  it('boas-vindas, montagem e plano pronto não são perguntas', () => {
    expect(questionNumber('inicio')).toBe(0);
    expect(questionNumber('gerando')).toBe(0);
    expect(questionNumber('pronto')).toBe(0);
  });
});

describe('autoAdvances', () => {
  it('perguntas de um toque avançam sozinhas', () => {
    for (const passo of [
      'objetivo',
      'rotina',
      'experiencia',
      'treino',
    ] as const)
      expect(autoAdvances(passo, completas)).toBe(true);
  });

  it('o local avança sozinho, menos em casa com equipamentos', () => {
    expect(autoAdvances('local', completas)).toBe(true);
    expect(autoAdvances('local', { ...completas, place: 'casa-equip' })).toBe(
      false,
    );
  });

  it('perguntas com mais de um campo esperam o Continuar', () => {
    for (const passo of [
      'voce',
      'peso',
      'previsao',
      'agenda',
      'limites',
    ] as const)
      expect(autoAdvances(passo, completas)).toBe(false);
  });
});

describe('canContinue', () => {
  const vazias = initialAnswers();

  it('cada pergunta pede a sua resposta', () => {
    expect(canContinue('objetivo', vazias)).toBe(false);
    expect(canContinue('objetivo', { ...vazias, goal: 'saude' })).toBe(true);
    expect(canContinue('voce', vazias)).toBe(false);
    expect(canContinue('voce', { ...vazias, sex: 'f' })).toBe(true);
    expect(canContinue('rotina', vazias)).toBe(false);
    expect(canContinue('rotina', { ...vazias, activity: 'ativo' })).toBe(true);
    expect(canContinue('experiencia', vazias)).toBe(false);
    expect(canContinue('experiencia', { ...vazias, level: 'basico' })).toBe(
      true,
    );
    expect(canContinue('local', vazias)).toBe(false);
    expect(canContinue('local', { ...vazias, place: 'livre' })).toBe(true);
    expect(canContinue('agenda', vazias)).toBe(false);
    expect(canContinue('agenda', { ...vazias, days: [3] })).toBe(true);
    expect(canContinue('treino', vazias)).toBe(false);
    expect(canContinue('treino', { ...vazias, split: 'ppl' })).toBe(true);
  });

  it('o peso desejado precisa ir na direção do objetivo', () => {
    expect(canContinue('peso', completas)).toBe(true);
    expect(canContinue('peso', { ...completas, targetKg: 90 })).toBe(false);
    expect(
      canContinue('peso', { ...completas, goal: 'saude', targetKg: 90 }),
    ).toBe(true);
  });

  it('nos cuidados vale marcar um ponto ou "nenhuma dor"', () => {
    expect(canContinue('limites', vazias)).toBe(false);
    expect(canContinue('limites', { ...vazias, limits: ['joelho'] })).toBe(
      true,
    );
    expect(canContinue('limites', { ...vazias, noPain: true })).toBe(true);
  });

  it('a previsão e as telas sem pergunta sempre seguem', () => {
    for (const passo of ['inicio', 'previsao', 'gerando', 'pronto'] as const)
      expect(canContinue(passo, vazias)).toBe(true);
  });
});

describe('chooseGoal', () => {
  it('sugere 6 kg a menos para perder e 4 a mais para ganhar', () => {
    const a = { ...initialAnswers(), weightKg: 84 };
    expect(chooseGoal(a, 'perder')).toMatchObject({
      goal: 'perder',
      targetKg: 78,
    });
    expect(chooseGoal(a, 'ganhar')).toMatchObject({
      goal: 'ganhar',
      targetKg: 88,
    });
    expect(chooseGoal(a, 'forca')).toMatchObject({
      goal: 'forca',
      targetKg: 84,
    });
  });

  it('o peso sugerido tem uma casa decimal, que é o que a API aceita', () => {
    const a = { ...initialAnswers(), weightKg: 64.1 };
    expect(chooseGoal(a, 'perder').targetKg).toBe(58.1);
    expect(chooseGoal({ ...a, weightKg: 35.2 }, 'ganhar').targetKg).toBe(39.2);
  });
});

describe('adjust', () => {
  it('soma o passo, arredonda a uma casa e respeita os limites', () => {
    expect(adjust(84, 0.1, 35, 250)).toBe(84.1);
    expect(adjust(0.3, -0.1, 0, 10)).toBe(0.2);
    expect(adjust(250, 1, 35, 250)).toBe(250);
    expect(adjust(35, -1, 35, 250)).toBe(35);
  });
});

describe('toggleDay', () => {
  it('marca e desmarca dias, mantendo a ordem da API', () => {
    expect(toggleDay([1, 5], 3)).toEqual([1, 3, 5]);
    expect(toggleDay([1, 3, 5], 3)).toEqual([1, 5]);
    expect(toggleDay([1], 0)).toEqual([0, 1]);
  });
});

describe('toggleLimit e togglePain', () => {
  it('marcar um ponto tira o "nenhuma dor"', () => {
    const a = { ...initialAnswers(), noPain: true };
    expect(toggleLimit(a, 'ombro')).toMatchObject({
      limits: ['ombro'],
      noPain: false,
    });
  });

  it('tocar de novo no ponto desmarca', () => {
    const a = {
      ...initialAnswers(),
      limits: ['ombro' as const, 'joelho' as const],
    };
    expect(toggleLimit(a, 'ombro').limits).toEqual(['joelho']);
  });

  it('"nenhuma dor" limpa os pontos e alterna', () => {
    const a = { ...initialAnswers(), limits: ['lombar' as const] };
    expect(togglePain(a)).toMatchObject({ limits: [], noPain: true });
    expect(togglePain({ ...a, noPain: true })).toMatchObject({ noPain: false });
  });
});

describe('daysHint', () => {
  it('comenta a quantidade de dias', () => {
    expect(daysHint(0)).toBe('Toque nos dias abaixo');
    expect(daysHint(1)).toBe('Um começo. Corpo inteiro.');
    expect(daysHint(2)).toBe('Ótimo para criar o hábito.');
    expect(daysHint(3)).toBe('Ótimo para criar o hábito.');
    expect(daysHint(4)).toBe('Equilíbrio entre treino e descanso.');
    expect(daysHint(6)).toBe('Ritmo forte. Vamos cuidar do descanso.');
  });
});

describe('splitWeek', () => {
  it('mostra a letra do treino em cada dia, de segunda a domingo', () => {
    expect(WEEK_ORDER).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(splitWeek('supinf', [1, 2, 4, 5])).toEqual([
      'S',
      'I',
      '',
      'S',
      'I',
      '',
      '',
    ]);
    expect(splitWeek('ppl', [0, 1, 3])).toEqual([
      'E',
      '',
      'P',
      '',
      '',
      '',
      'L',
    ]);
  });
});

describe('planSummary', () => {
  it('resume a divisão, os dias, o tempo e o lugar', () => {
    expect(planSummary(toProfile(completas)!)).toEqual({
      title: 'Superior e inferior',
      detail: '4 treinos de 1 h por semana, na academia',
    });
    expect(
      planSummary(
        toProfile({
          ...completas,
          days: [2],
          minutes: 90,
          place: 'casa-livre',
          split: 'grupo',
        })!,
      ),
    ).toEqual({
      title: 'Um grupo por dia',
      detail: '1 treino de 1h30 por semana, em casa, sem equipamentos',
    });
    expect(
      planSummary(toProfile({ ...completas, minutes: 45, place: 'livre' })!)
        .detail,
    ).toBe('4 treinos de 45 min por semana, ao ar livre');
  });
});

describe('toProfile', () => {
  it('vira o perfil das contas quando tudo foi respondido', () => {
    expect(toProfile(completas)).toEqual({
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
    });
  });

  it('só leva os equipamentos quando treina em casa com eles', () => {
    expect(
      toProfile({ ...completas, place: 'academia', equipment: ['halteres'] })!
        .equipment,
    ).toEqual([]);
    expect(
      toProfile({ ...completas, place: 'casa-equip', equipment: ['halteres'] })!
        .equipment,
    ).toEqual(['halteres']);
  });

  it('sem peso desejado, a meta é o peso de hoje', () => {
    expect(
      toProfile({ ...completas, goal: 'saude', targetKg: 90 })!.targetKg,
    ).toBe(84);
  });

  it('devolve null quando falta resposta', () => {
    for (const falta of [
      'goal',
      'sex',
      'activity',
      'level',
      'place',
      'split',
    ] as const)
      expect(toProfile({ ...completas, [falta]: null })).toBeNull();
    expect(toProfile({ ...completas, days: [] })).toBeNull();
  });
});

describe('minutesLabel e placeText', () => {
  it('escrevem o tempo e o lugar do treino', () => {
    expect([30, 45, 60, 90].map((m) => minutesLabel(m as 30))).toEqual([
      '30 min',
      '45 min',
      '1 h',
      '1h30',
    ]);
    expect(placeText('casa-equip')).toBe('em casa');
  });
});
