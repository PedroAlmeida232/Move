import { act, screen, userEvent, within } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import { WorkoutSession } from '../src/features/workout/WorkoutSession';
import { renderScreen } from '../test-utils/renderScreen';

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(),
  notificationAsync: jest.fn(),
  NotificationFeedbackType: { Success: 'success' },
}));

const dia = {
  weekday: 5,
  name: 'Costas',
  exercises: [
    { id: 'e1', name: 'Remada', sets: 2, reps: '10' },
    { id: 'e2', name: 'Prancha', sets: 1, reps: '30 s' },
  ],
};

const onFinish = jest.fn();
const onExit = jest.fn();

function abrir(extra: Partial<Parameters<typeof WorkoutSession>[0]> = {}) {
  return renderScreen(
    <WorkoutSession day={dia} onFinish={onFinish} onExit={onExit} {...extra} />,
  );
}

const marcar = (user: ReturnType<typeof userEvent.setup>, nome: string) =>
  user.press(screen.getByRole('checkbox', { name: nome }));

beforeEach(() => jest.resetAllMocks());
afterEach(() => jest.useRealTimers());

describe('treino em andamento: um exercício por vez', () => {
  it('o topo mostra o dia, o exercício da vez e quantos são', async () => {
    await abrir();

    expect(screen.getByText('Costas')).toBeOnTheScreen();
    expect(screen.getByText('1/2')).toBeOnTheScreen();
    expect(screen.getByText('Exercício 1 de 2')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Remada' })).toBeOnTheScreen();
    expect(screen.queryByText('Prancha')).not.toBeOnTheScreen();
  });

  it('a carga da última vez aparece e sugere o campo de carga', async () => {
    await abrir({ lastLoads: { Remada: { kg: 12.5, reps: 10 } } });

    expect(screen.getByText('Da última vez · 12,5 kg × 10')).toBeOnTheScreen();
    expect(
      screen.getByLabelText('Carga da série 1 de Remada').props.placeholder,
    ).toBe('12,5');
    expect(
      screen.getByLabelText('Repetições da série 1 de Remada').props
        .placeholder,
    ).toBe('10');
  });

  it('a série da vez fica em destaque e anda ao marcar, com vibração leve', async () => {
    const user = userEvent.setup();
    await abrir();

    expect(screen.getByTestId('serie-e1-0')).toBeSelected();
    await marcar(user, 'Concluir série 1 de Remada');

    expect(screen.getByTestId('serie-e1-0')).not.toBeSelected();
    expect(screen.getByTestId('serie-e1-1')).toBeSelected();
    expect(
      screen.getByRole('progressbar', { name: 'Progresso do treino' }),
    ).toHaveAccessibilityValue({ now: 33 });
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
  });

  it('Próximo exercício e Exercício anterior trocam o exercício da vez', async () => {
    const user = userEvent.setup();
    await abrir();

    expect(screen.getByText('Prancha · 1 × 30 s')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Próximo exercício' }));

    expect(screen.getByRole('header', { name: 'Prancha' })).toBeOnTheScreen();
    expect(screen.getByText('2/2')).toBeOnTheScreen();
    await user.press(
      screen.getByRole('button', { name: 'Exercício anterior' }),
    );
    expect(screen.getByRole('header', { name: 'Remada' })).toBeOnTheScreen();
  });

  it('o botão de voltar sai do treino', async () => {
    const user = userEvent.setup();
    await abrir();

    await user.press(screen.getByRole('button', { name: 'Voltar para Hoje' }));
    expect(onExit).toHaveBeenCalled();
  });

  it('os campos de carga e repetições encolhem para caber na linha', async () => {
    await abrir();

    expect(screen.getByLabelText('Carga da série 1 de Remada')).toHaveStyle({
      minWidth: 0,
    });
  });
});

describe('treino em andamento: descanso', () => {
  it('marcar uma série abre o descanso de 90 s, em anel, que conta para baixo', async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await abrir();

    await marcar(user, 'Concluir série 1 de Remada');
    expect(
      screen.getByRole('timer', { name: 'Descanso: 1:30' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('Respire. Próxima série já já.')).toBeOnTheScreen();

    await act(async () => {
      jest.advanceTimersByTime(45_000);
    });
    expect(
      screen.getByRole('timer', { name: 'Descanso: 0:45' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('progressbar', { name: 'Descanso restante' }),
    ).toHaveAccessibilityValue({ now: 50 });
  });

  it('+15 s estica e Pular encerra', async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await abrir();
    await marcar(user, 'Concluir série 1 de Remada');

    const mais = screen.getByRole('button', { name: 'Mais 15 segundos' });
    expect(within(mais).getByText('+15 s')).toBeOnTheScreen();
    await user.press(mais);
    expect(
      screen.getByRole('timer', { name: 'Descanso: 1:45' }),
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Pular descanso' }));
    expect(screen.queryByRole('timer')).not.toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Próximo exercício' }),
    ).toBeOnTheScreen();
  });

  it('ao chegar a zero, vibra e some', async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await abrir();
    await marcar(user, 'Concluir série 1 de Remada');

    await act(async () => {
      jest.advanceTimersByTime(90_000);
    });

    expect(screen.queryByRole('timer')).not.toBeOnTheScreen();
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('success');
  });

  it('desmarcar uma série não abre descanso', async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await abrir();
    await marcar(user, 'Concluir série 1 de Remada');
    await user.press(screen.getByRole('button', { name: 'Pular descanso' }));

    await marcar(user, 'Concluir série 1 de Remada');

    expect(screen.queryByRole('timer')).not.toBeOnTheScreen();
  });
});

describe('treino em andamento: concluir', () => {
  async function fazerTudo(user: ReturnType<typeof userEvent.setup>) {
    await user.type(
      screen.getByLabelText('Carga da série 1 de Remada'),
      '12,5',
    );
    await user.type(
      screen.getByLabelText('Repetições da série 1 de Remada'),
      '10',
    );
    await marcar(user, 'Concluir série 1 de Remada');
    await user.press(screen.getByRole('button', { name: 'Pular descanso' }));
    await marcar(user, 'Concluir série 2 de Remada');
    await user.press(screen.getByRole('button', { name: 'Pular descanso' }));
    await user.press(screen.getByRole('button', { name: 'Próximo exercício' }));
    await marcar(user, 'Concluir série 1 de Prancha');
    await user.press(screen.getByRole('button', { name: 'Pular descanso' }));
  }

  it('Concluir treino só aparece no último exercício e só vale com tudo feito', async () => {
    const user = userEvent.setup();
    await abrir();

    expect(
      screen.queryByRole('button', { name: 'Concluir treino' }),
    ).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Próximo exercício' }));
    expect(
      screen.getByRole('button', { name: 'Concluir treino' }),
    ).toBeDisabled();
  });

  it('com tudo feito, entrega o treino com as cargas e mostra a confirmação', async () => {
    jest.useFakeTimers({ now: new Date('2026-11-20T15:00:00Z') });
    onFinish.mockResolvedValue(undefined);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await abrir();

    await fazerTudo(user);
    await user.press(screen.getByRole('button', { name: 'Concluir treino' }));

    expect(onFinish).toHaveBeenCalledWith({
      performedAt: expect.stringMatching(/^2026-11-20T15:00/),
      finished: true,
      sets: [
        { exerciseId: 'e1', setNumber: 1, kg: 12.5, reps: 10, done: true },
        { exerciseId: 'e1', setNumber: 2, kg: null, reps: null, done: true },
        { exerciseId: 'e2', setNumber: 1, kg: null, reps: null, done: true },
      ],
    });
    expect(await screen.findByText('Treino concluído!')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Voltar para Hoje' }));
    expect(onExit).toHaveBeenCalled();
  });

  it('se salvar falhar, avisa e deixa tentar de novo', async () => {
    jest.useFakeTimers();
    onFinish
      .mockRejectedValueOnce(new Error('rede'))
      .mockResolvedValueOnce(undefined);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await abrir();

    await fazerTudo(user);
    await user.press(screen.getByRole('button', { name: 'Concluir treino' }));
    expect(
      await screen.findByText(
        'Não foi possível salvar o treino. Tente de novo.',
      ),
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Concluir treino' }));
    expect(await screen.findByText('Treino concluído!')).toBeOnTheScreen();
    expect(onFinish).toHaveBeenCalledTimes(2);
  });
});
