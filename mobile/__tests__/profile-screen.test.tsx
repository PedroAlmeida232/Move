import {
  screen,
  userEvent,
  waitFor,
  within,
} from '@testing-library/react-native';

import Perfil from '../app/perfil';
import type { Profile } from '../src/domain/profile';
import { getProfile, saveProfile } from '../src/features/onboarding/api';
import { renderScreen } from '../test-utils/renderScreen';

jest.mock('../src/features/onboarding/api', () => ({
  getProfile: jest.fn(),
  saveProfile: jest.fn(),
}));
const mockRestart = jest.fn();
jest.mock('../src/features/onboarding/OnboardingGate', () => ({
  useOnboarding: () => ({ restart: mockRestart }),
}));

const carregar = getProfile as jest.Mock;
const salvar = saveProfile as jest.Mock;

const perfil: Profile = {
  goal: 'perder',
  sex: 'm',
  age: 29,
  heightCm: 178,
  weightKg: 83.4,
  targetKg: 78,
  pace: 'moderado',
  activity: 'sentado',
  level: 'intermediario',
  place: 'academia',
  equipment: [],
  days: [1, 4],
  minutes: 60,
  split: 'auto',
  limits: ['joelho'],
};
const auto = { auto: true, kcal: 0, proteinG: 0 };

let user: ReturnType<typeof userEvent.setup>;

beforeEach(() => {
  jest.resetAllMocks();
  user = userEvent.setup();
});

async function abrir(goals = auto, p = perfil) {
  carregar.mockResolvedValue({ profile: p, goals });
  await renderScreen(<Perfil />);
  await screen.findByText('Suas metas por dia');
}

const linha = (nome: RegExp) => screen.getByRole('button', { name: nome });
const folha = () => screen.getByTestId('folha-perfil');

describe('Perfil', () => {
  it('mostra as metas calculadas e as respostas em seções', async () => {
    await abrir();
    expect(screen.getByText('Calculadas pelo Move')).toBeOnTheScreen();
    expect(screen.getByText('1.800')).toBeOnTheScreen();
    expect(screen.getByText('165')).toBeOnTheScreen();
    expect(screen.getByText('2,9')).toBeOnTheScreen();
    for (const nome of [
      'Objetivo, Perder gordura',
      'Peso desejado, 78 kg',
      'Ritmo, Moderado',
      'Sexo biológico, Masculino',
      'Idade, 29 anos',
      'Altura, 178 cm',
      'Dia a dia, Sentado',
      'Experiência, De 1 a 3 anos',
      'Onde treina, Academia',
      'Dias, Seg, Qui',
      'Tempo por treino, 1 h',
      'Tipo de treino, Automático',
      'Dores e lesões, Joelho',
    ])
      expect(linha(new RegExp(`^${nome}$`))).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Salvar/ })).toBeNull();
  });

  it('sem peso desejado, esconde peso desejado e ritmo', async () => {
    await abrir(auto, { ...perfil, goal: 'saude', targetKg: 83.4 });
    expect(screen.queryByRole('button', { name: /^Peso desejado/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Ritmo/ })).toBeNull();
  });

  it('mudar o objetivo pede "Salvar e refazer o plano" e salva com o plano novo', async () => {
    salvar.mockResolvedValue(undefined);
    await abrir();
    await user.press(linha(/^Objetivo,/));
    expect(
      within(folha()).getByText('Mudar isso refaz o seu plano de treino.'),
    ).toBeOnTheScreen();
    await user.press(
      within(folha()).getByRole('radio', { name: /^Ganhar massa muscular/ }),
    );
    await user.press(within(folha()).getByRole('button', { name: 'Pronto' }));

    expect(linha(/^Objetivo, Ganhar massa muscular$/)).toBeOnTheScreen();
    expect(
      screen.getByText(/Seu histórico e suas cargas continuam/),
    ).toBeOnTheScreen();
    await user.press(
      screen.getByRole('button', { name: 'Salvar e refazer o plano' }),
    );

    expect(salvar).toHaveBeenCalledWith(
      { ...perfil, goal: 'ganhar', targetKg: 87.4 },
      auto,
      true,
    );
    expect(await screen.findByText('Plano refeito.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Salvar/ })).toBeNull();
  });

  it('mudar só a idade salva sem refazer o plano', async () => {
    salvar.mockResolvedValue(undefined);
    await abrir();
    await user.press(linha(/^Idade,/));
    expect(within(folha()).queryByText(/refaz o seu plano/)).toBeNull();
    await user.press(within(folha()).getByRole('button', { name: 'Aumentar' }));
    expect(within(folha()).getByText('30')).toBeOnTheScreen();
    await user.press(within(folha()).getByRole('button', { name: 'Pronto' }));
    expect(
      screen.getByText('Suas metas do dia serão atualizadas.'),
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Salvar' }));
    expect(salvar).toHaveBeenCalledWith({ ...perfil, age: 30 }, auto, false);
    expect(await screen.findByText('Perfil salvo.')).toBeOnTheScreen();
  });

  it('Desfazer volta ao que estava salvo', async () => {
    await abrir();
    await user.press(linha(/^Altura,/));
    await user.press(within(folha()).getByRole('button', { name: 'Diminuir' }));
    await user.press(within(folha()).getByRole('button', { name: 'Pronto' }));
    expect(linha(/^Altura, 177 cm$/)).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Desfazer' }));
    expect(linha(/^Altura, 178 cm$/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull();
  });

  it('metas manuais: desliga o automático e ajusta calorias e proteína', async () => {
    salvar.mockResolvedValue(undefined);
    await abrir();
    await user.press(
      screen.getByRole('switch', { name: 'Calcular metas automaticamente' }),
    );
    expect(screen.getByText('Definidas por você')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Aumentar 50 kcal' }));
    await user.press(screen.getByRole('button', { name: 'Diminuir 5 g' }));
    expect(screen.getByText('1.850')).toBeOnTheScreen();
    expect(screen.getByText('160')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Diminuir 50 kcal' }));
    await user.press(screen.getByRole('button', { name: 'Aumentar 5 g' }));
    await user.press(screen.getByRole('button', { name: 'Aumentar 5 g' }));
    await user.press(screen.getByRole('button', { name: 'Salvar' }));
    expect(salvar).toHaveBeenCalledWith(
      perfil,
      { auto: false, kcal: 1800, proteinG: 170 },
      false,
    );
  });

  it('metas manuais salvas aparecem como estavam', async () => {
    await abrir({ auto: false, kcal: 2100, proteinG: 150 });
    expect(screen.getByText('Definidas por você')).toBeOnTheScreen();
    expect(screen.getByText('2.100')).toBeOnTheScreen();
    expect(screen.getByText('150')).toBeOnTheScreen();
  });

  it('edita dias, dores, lugar com equipamentos, ritmo e peso desejado', async () => {
    salvar.mockResolvedValue(undefined);
    await abrir();

    await user.press(linha(/^Dias,/));
    await user.press(within(folha()).getByRole('button', { name: 'Sábado' }));
    await user.press(within(folha()).getByRole('button', { name: 'Segunda' }));
    await user.press(within(folha()).getByRole('button', { name: 'Pronto' }));
    expect(linha(/^Dias, Qui, Sáb$/)).toBeOnTheScreen();

    await user.press(linha(/^Dores e lesões,/));
    await user.press(within(folha()).getByRole('button', { name: 'Ombro' }));
    await user.press(within(folha()).getByRole('button', { name: 'Pronto' }));
    expect(
      linha(/^Dores e lesões, Ombro, Joelho$|^Dores e lesões, Joelho, Ombro$/),
    ).toBeOnTheScreen();
    await user.press(linha(/^Dores e lesões,/));
    await user.press(within(folha()).getByRole('button', { name: 'Nenhuma' }));
    await user.press(within(folha()).getByRole('button', { name: 'Pronto' }));
    expect(linha(/^Dores e lesões, Nenhuma$/)).toBeOnTheScreen();

    await user.press(linha(/^Onde treina,/));
    await user.press(
      within(folha()).getByRole('radio', {
        name: /^Em casa, com equipamentos/,
      }),
    );
    await user.press(
      within(folha()).getByRole('button', { name: 'Kettlebell' }),
    );
    await user.press(within(folha()).getByRole('button', { name: 'Pronto' }));
    expect(linha(/^Onde treina, Em casa$/)).toBeOnTheScreen();

    await user.press(linha(/^Ritmo,/));
    await user.press(
      within(folha()).getByRole('radio', { name: /^Acelerado/ }),
    );
    await user.press(within(folha()).getByRole('button', { name: 'Pronto' }));

    await user.press(linha(/^Peso desejado,/));
    await user.press(within(folha()).getByRole('button', { name: 'Diminuir' }));
    await user.press(within(folha()).getByRole('button', { name: 'Pronto' }));
    expect(linha(/^Peso desejado, 77,5 kg$/)).toBeOnTheScreen();

    await user.press(
      screen.getByRole('button', { name: 'Salvar e refazer o plano' }),
    );
    expect(salvar).toHaveBeenCalledWith(
      {
        ...perfil,
        place: 'casa-equip',
        equipment: ['kettlebell'],
        days: [4, 6],
        limits: [],
        pace: 'acelerado',
        targetKg: 77.5,
      },
      auto,
      true,
    );
  });

  it('edita sexo, dia a dia, experiência, tempo e tipo de treino', async () => {
    salvar.mockResolvedValue(undefined);
    await abrir();

    for (const [row, option] of [
      [/^Sexo biológico,/, /^Feminino/],
      [/^Dia a dia,/, /^Me movimento o dia todo/],
      [/^Experiência,/, /^Mais de 3 anos/],
      [/^Tempo por treino,/, /^45 min/],
      [/^Tipo de treino,/, /^Empurrar, puxar e pernas/],
    ] as const) {
      await user.press(linha(row));
      await user.press(within(folha()).getByRole('radio', { name: option }));
      await user.press(within(folha()).getByRole('button', { name: 'Pronto' }));
    }

    await user.press(
      screen.getByRole('button', { name: 'Salvar e refazer o plano' }),
    );
    expect(salvar).toHaveBeenCalledWith(
      {
        ...perfil,
        sex: 'f',
        activity: 'ativo',
        level: 'avancado',
        minutes: 45,
        split: 'ppl',
      },
      auto,
      true,
    );
  });

  it('sem dias de treino, não deixa salvar', async () => {
    await abrir();
    await user.press(linha(/^Dias,/));
    await user.press(within(folha()).getByRole('button', { name: 'Segunda' }));
    await user.press(within(folha()).getByRole('button', { name: 'Quinta' }));
    await user.press(within(folha()).getByRole('button', { name: 'Pronto' }));
    expect(
      screen.getByText('Escolha ao menos um dia de treino.'),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Salvar e refazer o plano' }),
    ).toBeDisabled();
  });

  it('se salvar falhar, avisa e mantém as mudanças', async () => {
    salvar.mockRejectedValue(new Error('falhou'));
    await abrir();
    await user.press(linha(/^Idade,/));
    await user.press(within(folha()).getByRole('button', { name: 'Aumentar' }));
    await user.press(within(folha()).getByRole('button', { name: 'Pronto' }));
    await user.press(screen.getByRole('button', { name: 'Salvar' }));
    expect(
      await screen.findByText('Não deu para salvar. Tente de novo.'),
    ).toBeOnTheScreen();
    expect(linha(/^Idade, 30 anos$/)).toBeOnTheScreen();
  });

  it('"Refazer o questionário do início" reabre o primeiro acesso', async () => {
    await abrir();
    await user.press(
      screen.getByRole('button', { name: 'Refazer o questionário do início' }),
    );
    expect(mockRestart).toHaveBeenCalled();
  });

  it('quem pulou o questionário é convidado a responder', async () => {
    carregar.mockResolvedValue(null);
    await renderScreen(<Perfil />);
    expect(
      await screen.findByText(
        'Você ainda não respondeu o questionário do Move.',
      ),
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Responder agora' }));
    expect(mockRestart).toHaveBeenCalled();
  });

  it('erro ao carregar mostra tentar de novo', async () => {
    carregar.mockRejectedValueOnce(new Error('sem rede'));
    carregar.mockResolvedValueOnce({ profile: perfil, goals: auto });
    await renderScreen(<Perfil />);
    await user.press(
      await screen.findByRole('button', { name: 'Tentar de novo' }),
    );
    await waitFor(() =>
      expect(screen.getByText('Suas metas por dia')).toBeOnTheScreen(),
    );
  });
});
