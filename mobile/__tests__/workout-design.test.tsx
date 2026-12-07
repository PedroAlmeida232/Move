import { render, screen, userEvent } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import Plano from '../app/(tabs)/plano';
import { getPlan, getWorkouts } from '../src/features/workout/api';
import { TodayWorkout } from '../src/features/workout/TodayWorkout';
import { fakeToday } from '../test-utils/fakeToday';
import { renderScreen } from '../test-utils/renderScreen';

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(),
  notificationAsync: jest.fn(),
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('../src/features/workout/api', () => ({
  getPlan: jest.fn(),
  getWorkouts: jest.fn(),
  postWorkout: jest.fn(),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

const dia = {
  weekday: 5,
  name: 'Costas e postura',
  exercises: [
    { id: 'e1', name: 'Serrote', sets: 2, reps: '10 a 12' },
    { id: 'e2', name: 'Face pull', sets: 2, reps: '15' },
  ],
};
const plano = {
  days: [dia, { weekday: 1, name: 'Peito e ombros', exercises: [] }],
};

beforeEach(() => {
  jest.resetAllMocks();
  fakeToday(new Date(2026, 10, 27, 9, 0)); // sexta
  (getWorkouts as jest.Mock).mockResolvedValue([]);
});
afterEach(() => jest.useRealTimers());

describe('treino do dia', () => {
  it('cada exercício fica num card próprio', async () => {
    await render(<TodayWorkout day={dia} />);

    expect(screen.getByTestId('exercicio-e1')).toHaveTextContent(/Serrote/);
    expect(screen.getByTestId('exercicio-e2')).toHaveTextContent(/Face pull/);
  });

  it('marcar uma série atualiza a barra e dá vibração leve', async () => {
    const user = userEvent.setup();
    await render(<TodayWorkout day={dia} />);

    await user.press(
      screen.getByRole('checkbox', { name: 'Concluir série 1 de Serrote' }),
    );

    expect(
      screen.getByRole('progressbar', { name: 'Progresso do treino' }),
    ).toHaveAccessibilityValue({ now: 25 });
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
  });
});

describe('Plano no layout do design', () => {
  it('o topo mostra de quando é a semana', async () => {
    (getPlan as jest.Mock).mockResolvedValue(plano);
    await renderScreen(<Plano />);

    expect(await screen.findByText('Semana de 23/11')).toBeOnTheScreen();
  });

  it('o dia mostra de quando é, o nome em destaque e o tempo estimado', async () => {
    (getPlan as jest.Mock).mockResolvedValue(plano);
    await renderScreen(<Plano />);

    expect(
      await screen.findByRole('header', { name: 'Costas e postura' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('Hoje · Sexta')).toBeOnTheScreen();
    expect(
      screen.getByText('2 exercícios · cerca de 10 min'),
    ).toBeOnTheScreen();
  });

  it('cada exercício vem numerado, com a carga da última vez', async () => {
    (getPlan as jest.Mock).mockResolvedValue(plano);
    (getWorkouts as jest.Mock).mockResolvedValue([
      {
        id: 'w1',
        performedAt: '2026-11-20T15:00:00.000Z',
        finished: true,
        sets: [
          {
            exerciseId: 'Serrote',
            setNumber: 1,
            kg: 12.5,
            reps: 10,
            done: true,
          },
        ],
      },
    ]);
    await renderScreen(<Plano />);

    expect(
      await screen.findByLabelText(
        '1. Serrote, 2 × 10 a 12, da última vez 12,5 kg × 10',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText('Da última vez · 12,5 kg × 10')).toBeOnTheScreen();
    expect(screen.getByLabelText('2. Face pull, 2 × 15')).toBeOnTheScreen();
  });

  it('no dia de hoje, Começar treino leva ao treino no Hoje', async () => {
    (getPlan as jest.Mock).mockResolvedValue(plano);
    const user = userEvent.setup();
    await renderScreen(<Plano />);

    await user.press(
      await screen.findByRole('button', { name: 'Começar treino' }),
    );

    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/',
      params: { iniciar: '1' },
    });
  });

  it('o descanso avisa qual é o próximo treino', async () => {
    (getPlan as jest.Mock).mockResolvedValue(plano);
    const user = userEvent.setup();
    await renderScreen(<Plano />);
    await screen.findByText('Costas e postura');

    await user.press(screen.getByRole('button', { name: /^Seg,/ }));

    expect(
      screen.getByRole('header', { name: 'Dia de descanso' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('Segunda')).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Recuperar também é treino. O próximo é Costas e postura, na sexta.',
      ),
    ).toBeOnTheScreen();
    expect(
      screen.queryByRole('button', { name: 'Começar treino' }),
    ).not.toBeOnTheScreen();
  });
});

describe('tela Plano', () => {
  it('a semana mostra a data de cada dia, marca hoje e os dias com treino', async () => {
    (getPlan as jest.Mock).mockResolvedValue(plano);
    await renderScreen(<Plano />);
    await screen.findByText('Costas e postura');

    expect(
      screen.getByRole('button', { name: 'Sex, dia 27, hoje, com treino' }),
    ).toBeSelected();
    expect(
      screen.getByRole('button', { name: 'Seg, dia 23' }),
    ).not.toBeSelected();
    expect(
      screen.getByRole('button', { name: 'Dom, dia 29' }),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('dia-27')).toHaveTextContent('Sex27');
  });

  it('os exercícios do dia aparecem como linhas de lista', async () => {
    (getPlan as jest.Mock).mockResolvedValue(plano);
    await renderScreen(<Plano />);

    expect(
      await screen.findByLabelText('1. Serrote, 2 × 10 a 12'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('2. Face pull, 2 × 15')).toBeOnTheScreen();
  });

  it('dia sem exercícios mostra o estado vazio de descanso', async () => {
    (getPlan as jest.Mock).mockResolvedValue(plano);
    const user = userEvent.setup();
    await renderScreen(<Plano />);
    await screen.findByText('Costas e postura');

    await user.press(screen.getByRole('button', { name: /^Seg,/ }));

    expect(screen.getByText('Dia de descanso')).toBeOnTheScreen();
  });

  it('carregando, mostra o esqueleto', async () => {
    (getPlan as jest.Mock).mockReturnValue(new Promise(() => {}));
    await renderScreen(<Plano />);

    expect(
      screen.getAllByRole('progressbar', { name: 'Carregando' }).length,
    ).toBeGreaterThan(0);
  });
});
