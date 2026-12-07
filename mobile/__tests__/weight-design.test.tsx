import { screen, userEvent, within } from '@testing-library/react-native';

import Peso from '../app/(tabs)/peso';
import { getWeights, putWeight } from '../src/features/weight/api';
import { fonts, themes } from '../src/lib/theme';
import { fakeToday } from '../test-utils/fakeToday';
import { renderScreen } from '../test-utils/renderScreen';

jest.mock('../src/features/weight/api', () => ({
  getWeights: jest.fn(),
  putWeight: jest.fn(),
}));

const mockGetWeights = getWeights as jest.Mock;
const mockPutWeight = putWeight as jest.Mock;
const HOJE = '2026-11-20';
const registro = (date: string, kg: number) => ({ date, kg, waistCm: null });

beforeEach(() => {
  jest.resetAllMocks();
  fakeToday(new Date('2026-11-20T15:00:00Z'));
});
afterEach(() => jest.useRealTimers());

describe('Peso: resumo', () => {
  it('mostra o peso atual e a variação no período em azul, com sinal de menos', async () => {
    mockGetWeights.mockResolvedValue([
      registro('2026-11-01', 82),
      registro('2026-11-10', 81.2),
    ]);
    await renderScreen(<Peso />);

    expect(
      await screen.findByLabelText('Peso atual: 81,2 kg'),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText('Variação em 90 dias: −0,8 kg'),
    ).toBeOnTheScreen();
    expect(screen.getByText('−0,8 kg em 90 dias')).toHaveStyle({
      color: themes.light.blue,
    });
  });

  it('ganho aparece com sinal de mais, na mesma cor neutra', async () => {
    mockGetWeights.mockResolvedValue([
      registro('2026-11-01', 80),
      registro('2026-11-10', 80.6),
    ]);
    await renderScreen(<Peso />);

    const ganho = await screen.findByText('+0,6 kg em 90 dias');
    expect(ganho).toHaveStyle({ color: themes.light.blue });
  });

  it('carregando, mostra o esqueleto', async () => {
    mockGetWeights.mockReturnValue(new Promise(() => {}));
    await renderScreen(<Peso />);

    expect(
      screen.getAllByRole('progressbar', { name: 'Carregando' }).length,
    ).toBeGreaterThan(0);
  });
});

describe('Peso: número grande', () => {
  it('o peso atual aparece em número grande, de relance', async () => {
    mockGetWeights.mockResolvedValue([registro('2026-11-10', 81.2)]);
    await renderScreen(<Peso />);

    const atual = await screen.findByLabelText('Peso atual: 81,2 kg');
    expect(within(atual).getByText('81,2')).toHaveStyle({
      fontFamily: fonts.number,
    });
  });
});

describe('Peso: filtro do período', () => {
  it('abre em 90 dias e trocar o filtro muda o intervalo pedido', async () => {
    mockGetWeights.mockResolvedValue([registro('2026-11-10', 81.2)]);
    const user = userEvent.setup();
    await renderScreen(<Peso />);
    await screen.findByLabelText('Peso atual: 81,2 kg');

    expect(mockGetWeights).toHaveBeenLastCalledWith('2026-08-23', HOJE);
    expect(screen.getByRole('button', { name: '90 dias' })).toBeSelected();

    await user.press(screen.getByRole('button', { name: '30 dias' }));
    expect(mockGetWeights).toHaveBeenLastCalledWith('2026-10-22', HOJE);
    expect(
      await screen.findByLabelText(/Variação em 30 dias/),
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Tudo' }));
    expect(mockGetWeights).toHaveBeenLastCalledWith();
    expect(await screen.findByLabelText(/Variação no total/)).toBeOnTheScreen();
  });
});

describe('Peso: registrar pela folha', () => {
  it('abre a folha, salva e fecha', async () => {
    mockGetWeights.mockResolvedValue([registro('2026-11-10', 81.2)]);
    mockPutWeight.mockResolvedValue(registro(HOJE, 80.4));
    const user = userEvent.setup();
    await renderScreen(<Peso />);
    await screen.findByLabelText('Peso atual: 81,2 kg');

    expect(screen.queryByLabelText('Peso de hoje (kg)')).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Registrar peso' }));
    await user.clear(screen.getByLabelText('Peso de hoje (kg)'));
    await user.type(screen.getByLabelText('Peso de hoje (kg)'), '80,4');
    await user.press(screen.getByRole('button', { name: 'Salvar peso' }));

    expect(mockPutWeight).toHaveBeenCalledWith(HOJE, 80.4);
    expect(
      await screen.findByLabelText('Peso atual: 80,4 kg'),
    ).toBeOnTheScreen();
    expect(screen.queryByLabelText('Peso de hoje (kg)')).not.toBeOnTheScreen();
  });
});

describe('Peso no layout do design', () => {
  it('Registrar fica no topo, ao lado do título', async () => {
    mockGetWeights.mockResolvedValue([registro('2026-11-10', 81.2)]);
    await renderScreen(<Peso />);

    const botao = await screen.findByRole('button', { name: 'Registrar peso' });
    expect(within(botao).getByText('Registrar')).toBeOnTheScreen();
  });

  it('a lista de registros mostra os três últimos, do mais novo, com a diferença', async () => {
    mockGetWeights.mockResolvedValue([
      registro('2026-10-27', 83),
      registro('2026-11-01', 82),
      registro('2026-11-10', 81.2),
      registro(HOJE, 81.5),
    ]);
    await renderScreen(<Peso />);

    expect(
      await screen.findByRole('header', { name: 'Registros' }),
    ).toBeOnTheScreen();
    const linhas = screen
      .getAllByTestId('registro')
      .map((l) => l.props.accessibilityLabel);
    expect(linhas).toEqual([
      'Hoje: 81,5 kg, +0,3 kg',
      'Terça · 10 nov: 81,2 kg, −0,8 kg',
      'Domingo · 1 nov: 82 kg, −1 kg',
    ]);
  });

  it('a folha começa no último peso e ajusta de 100 em 100 gramas', async () => {
    mockGetWeights.mockResolvedValue([registro('2026-11-10', 81.2)]);
    mockPutWeight.mockResolvedValue(registro(HOJE, 81.3));
    const user = userEvent.setup();
    await renderScreen(<Peso />);

    await user.press(
      await screen.findByRole('button', { name: 'Registrar peso' }),
    );
    expect(screen.getByText('Hoje · Sexta · 20 nov')).toBeOnTheScreen();
    expect(
      screen.getByText('Pese-se no mesmo horário, de preferência ao acordar.'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Peso de hoje (kg)')).toHaveDisplayValue(
      '81,2',
    );

    await user.press(
      screen.getByRole('button', { name: 'Aumentar 100 gramas' }),
    );
    await user.press(
      screen.getByRole('button', { name: 'Aumentar 100 gramas' }),
    );
    await user.press(
      screen.getByRole('button', { name: 'Diminuir 100 gramas' }),
    );
    expect(screen.getByLabelText('Peso de hoje (kg)')).toHaveDisplayValue(
      '81,3',
    );

    await user.press(screen.getByRole('button', { name: 'Salvar peso' }));
    expect(mockPutWeight).toHaveBeenCalledWith(HOJE, 81.3);
  });

  it('sem peso anterior, os botões partem de 70 kg', async () => {
    mockGetWeights.mockResolvedValue([]);
    const user = userEvent.setup();
    await renderScreen(<Peso />);

    await user.press(
      await screen.findByRole('button', { name: 'Registrar peso' }),
    );
    expect(screen.getByLabelText('Peso de hoje (kg)')).toHaveDisplayValue('');
    await user.press(
      screen.getByRole('button', { name: 'Aumentar 100 gramas' }),
    );
    expect(screen.getByLabelText('Peso de hoje (kg)')).toHaveDisplayValue(
      '70,1',
    );
  });
});
