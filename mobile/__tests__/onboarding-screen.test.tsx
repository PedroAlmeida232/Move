import { act, screen, userEvent } from '@testing-library/react-native';

import PrimeiroAcesso from '../app/primeiro-acesso';
import { saveOnboarding, skipOnboarding } from '../src/features/onboarding/api';
import { renderScreen } from '../test-utils/renderScreen';

jest.mock('../src/features/onboarding/api', () => ({
  saveOnboarding: jest.fn(),
  skipOnboarding: jest.fn(),
}));
const mockFinish = jest.fn();
jest.mock('../src/features/onboarding/OnboardingGate', () => ({
  useOnboarding: () => ({ finish: mockFinish }),
}));
jest.mock('../src/lib/time', () => ({ todayKey: () => '2026-12-14' }));

const save = saveOnboarding as jest.Mock;
const skip = skipOnboarding as jest.Mock;

let user: ReturnType<typeof userEvent.setup>;

beforeEach(() => {
  jest.resetAllMocks();
  jest.useFakeTimers();
  user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
});
afterEach(() => jest.useRealTimers());

// Em passos curtos: cada passo deixa o React desenhar e marcar o próximo timer.
async function esperar(ms: number) {
  for (let t = 0; t <= ms; t += 100)
    await act(async () => {
      await jest.advanceTimersByTimeAsync(Math.min(100, ms - t));
    });
}
const titulo = (texto: RegExp) => screen.getByRole('header', { name: texto });
const tocar = (role: 'radio' | 'button', name: RegExp) =>
  user.press(screen.getByRole(role, { name }));
const continuar = () => tocar('button', /^Continuar$/);

async function abrir() {
  await renderScreen(<PrimeiroAcesso />);
  await esperar(0);
}

/** Do começo até os cuidados, com respostas que levam a 1.600 kcal. */
async function responderTudo() {
  await tocar('button', /^Começar$/);
  expect(titulo(/Qual é o seu objetivo\?/)).toBeOnTheScreen();
  await tocar('radio', /Perder gordura/);
  await esperar(420);

  expect(titulo(/Um pouco sobre você/)).toBeOnTheScreen();
  await tocar('radio', /Masculino/);
  await continuar();

  expect(titulo(/Quanto você pesa hoje\?/)).toBeOnTheScreen();
  expect(screen.getByText('64')).toBeOnTheScreen();
  await continuar();

  expect(titulo(/Você chega a 64 kg em 12 semanas\./)).toBeOnTheScreen();
  await continuar();

  expect(titulo(/Fora do treino/)).toBeOnTheScreen();
  await tocar('radio', /Mais sentado/);
  await esperar(420);

  expect(titulo(/Há quanto tempo você treina\?/)).toBeOnTheScreen();
  await tocar('radio', /De 1 a 3 anos/);
  await esperar(420);

  expect(titulo(/Onde vai ser o treino\?/)).toBeOnTheScreen();
  await tocar('radio', /Academia/);
  await esperar(420);

  expect(titulo(/Qual é o seu ritmo na semana\?/)).toBeOnTheScreen();
  await tocar('button', /^Segunda$/);
  await tocar('button', /^Quinta$/);
  expect(screen.getByText('2×')).toBeOnTheScreen();
  await continuar();

  expect(titulo(/Como dividir os treinos\?/)).toBeOnTheScreen();
  await tocar('radio', /Deixa o Move escolher/);
  await esperar(420);

  expect(titulo(/Alguma dor que devemos respeitar\?/)).toBeOnTheScreen();
  await tocar('button', /Nenhuma dor/);
}

describe('primeiro acesso', () => {
  it('abre nas boas-vindas', async () => {
    await abrir();
    expect(titulo(/Agora, o seu ritmo\./)).toBeOnTheScreen();
    expect(screen.getByText('Conta criada')).toBeOnTheScreen();
  });

  it('"Agora não" pula o primeiro acesso e abre o app', async () => {
    skip.mockResolvedValue(undefined);
    await abrir();
    await tocar('button', /Agora não, só quero explorar/);
    expect(skip).toHaveBeenCalled();
    expect(mockFinish).toHaveBeenCalled();
  });

  it('"Pular" no meio das perguntas também abre o app, mesmo sem rede', async () => {
    skip.mockRejectedValue(new Error('sem rede'));
    await abrir();
    await tocar('button', /^Começar$/);
    await tocar('button', /^Pular$/);
    await esperar(0);
    expect(mockFinish).toHaveBeenCalled();
  });

  it('responde as nove perguntas, salva tudo e mostra o plano pronto', async () => {
    save.mockResolvedValue(undefined);
    await abrir();
    await responderTudo();
    await tocar('button', /Montar meu plano/);

    expect(titulo(/Montando o seu plano/)).toBeOnTheScreen();
    expect(save).toHaveBeenCalledWith(
      {
        goal: 'perder',
        sex: 'm',
        age: 25,
        heightCm: 170,
        weightKg: 70,
        targetKg: 64,
        pace: 'moderado',
        activity: 'sentado',
        level: 'intermediario',
        place: 'academia',
        equipment: [],
        days: [1, 4],
        minutes: 60,
        split: 'auto',
        limits: [],
      },
      '2026-12-14',
    );

    await esperar(3000);
    expect(screen.getByText('Seu plano está pronto')).toBeOnTheScreen();
    expect(screen.getByText('1.600')).toBeOnTheScreen();
    expect(screen.getByText('140')).toBeOnTheScreen();
    expect(screen.getByText('2,5')).toBeOnTheScreen();
    expect(screen.getByText('Corpo inteiro')).toBeOnTheScreen();
    expect(
      screen.getByText('2 treinos de 1 h por semana, na academia'),
    ).toBeOnTheScreen();

    await tocar('button', /Começar o primeiro treino/);
    expect(mockFinish).toHaveBeenCalled();
  });

  it('se salvar falhar, avisa e deixa tentar de novo', async () => {
    save.mockRejectedValueOnce(new Error('falhou'));
    save.mockResolvedValueOnce(undefined);
    await abrir();
    await responderTudo();
    await tocar('button', /Montar meu plano/);
    await esperar(3000);

    expect(
      screen.getByText(/Não deu para salvar o seu plano/),
    ).toBeOnTheScreen();
    await tocar('button', /Tentar de novo/);
    await esperar(3000);
    expect(save).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Seu plano está pronto')).toBeOnTheScreen();
  });

  it('"Revisar respostas" volta para a primeira pergunta', async () => {
    save.mockResolvedValue(undefined);
    await abrir();
    await responderTudo();
    await tocar('button', /Montar meu plano/);
    await esperar(3000);
    await tocar('button', /Revisar respostas/);
    expect(titulo(/Qual é o seu objetivo\?/)).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: /Perder gordura/ })).toBeChecked();
  });

  it('Continuar fica bloqueado até responder', async () => {
    await abrir();
    await tocar('button', /^Começar$/);
    await tocar('radio', /Manter a forma/);
    await esperar(420);
    expect(screen.getByRole('button', { name: /^Continuar$/ })).toBeDisabled();
    await tocar('radio', /Feminino/);
    expect(screen.getByRole('button', { name: /^Continuar$/ })).toBeEnabled();
  });

  it('sem peso desejado, pula a previsão; Voltar desfaz o caminho', async () => {
    await abrir();
    await tocar('button', /^Começar$/);
    await tocar('radio', /Ficar mais forte/);
    await esperar(420);
    await tocar('radio', /Feminino/);
    await continuar();
    expect(screen.queryByText(/E onde quer chegar\?/)).toBeNull();
    await continuar();
    expect(titulo(/Fora do treino/)).toBeOnTheScreen();
    await tocar('button', /^Voltar$/);
    expect(titulo(/Quanto você pesa hoje\?/)).toBeOnTheScreen();
  });

  it('a idade, a altura e os pesos mudam nos botões', async () => {
    await abrir();
    await tocar('button', /^Começar$/);
    await tocar('radio', /Perder gordura/);
    await esperar(420);
    await tocar('button', /^Idade 26 anos$/);
    expect(
      screen.getByRole('button', { name: /^Idade 26 anos$/ }),
    ).toBeSelected();
    await tocar('button', /^Altura 168 cm$/);
    await tocar('radio', /Masculino/);
    await continuar();

    await tocar('button', /Aumentar 100 gramas/);
    expect(screen.getByText('70,1')).toBeOnTheScreen();
    await tocar('button', /Diminuir 100 gramas/);
    await tocar('button', /Diminuir 100 gramas/);
    expect(screen.getByText('69,9')).toBeOnTheScreen();

    // Meta acima do peso de hoje não serve para perder.
    for (let i = 0; i < 12; i++)
      await tocar('button', /Aumentar peso desejado/);
    expect(screen.getByText('Precisa ser menor que hoje')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Continuar$/ })).toBeDisabled();
    for (let i = 0; i < 3; i++) await tocar('button', /Diminuir peso desejado/);
    expect(screen.getByText('−1,4 kg')).toBeOnTheScreen();
  });

  it('o ritmo muda a previsão', async () => {
    await abrir();
    await tocar('button', /^Começar$/);
    await tocar('radio', /Ganhar massa muscular/);
    await esperar(420);
    await tocar('radio', /Masculino/);
    await continuar();
    await continuar();
    expect(titulo(/Você chega a 74 kg em 16 semanas\./)).toBeOnTheScreen();
    await tocar('radio', /Acelerado/);
    expect(titulo(/em 10 semanas\./)).toBeOnTheScreen();
    expect(
      screen.getByText('Mais rápido, porém mais difícil de manter.'),
    ).toBeOnTheScreen();
    await tocar('radio', /Tranquilo/);
    expect(
      screen.getByText('Devagar e constante. O mais fácil de manter.'),
    ).toBeOnTheScreen();
  });

  it('em casa com equipamentos, escolhe os equipamentos antes de seguir', async () => {
    await abrir();
    await tocar('button', /^Começar$/);
    await tocar('radio', /Manter a forma/);
    await esperar(420);
    await tocar('radio', /Feminino/);
    await continuar();
    await continuar();
    await tocar('radio', /Em movimento o dia todo/);
    await esperar(420);
    await tocar('radio', /Estou começando/);
    await esperar(420);
    await tocar('radio', /Com alguns equipamentos/);
    await esperar(420);
    expect(titulo(/Onde vai ser o treino\?/)).toBeOnTheScreen();
    await tocar('button', /^Halteres$/);
    expect(screen.getByRole('button', { name: /^Halteres$/ })).toBeSelected();
    await tocar('button', /^Halteres$/);
    await continuar();
    expect(titulo(/Qual é o seu ritmo na semana\?/)).toBeOnTheScreen();
    await tocar('radio', /^30 min$/);
    expect(screen.getByRole('radio', { name: /^30 min$/ })).toBeChecked();
  });

  it('nos cuidados, marca os pontos do corpo e avisa para procurar um profissional', async () => {
    await abrir();
    await tocar('button', /^Começar$/);
    await tocar('radio', /Ter mais fôlego/);
    await esperar(420);
    await tocar('radio', /Feminino/);
    await continuar();
    await continuar();
    await tocar('radio', /Mais sentado/);
    await esperar(420);
    await tocar('radio', /Menos de 1 ano/);
    await esperar(420);
    await tocar('radio', /Parque, praça ou rua/);
    await esperar(420);
    await tocar('button', /^Sábado$/);
    await continuar();
    await tocar('radio', /^Corpo inteiro$/);
    await esperar(420);

    expect(
      screen.getByRole('button', { name: /Montar meu plano/ }),
    ).toBeDisabled();
    await user.press(screen.getAllByRole('button', { name: /^Joelho$/ })[0]);
    expect(
      screen.getByText(/fale com um médico ou fisioterapeuta/),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: /Montar meu plano/ }),
    ).toBeEnabled();
    await tocar('button', /Nenhuma dor/);
    expect(screen.queryByText(/fale com um médico/)).toBeNull();
  });
});
