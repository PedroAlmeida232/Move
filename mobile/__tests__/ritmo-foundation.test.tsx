import { render, screen } from '@testing-library/react-native';
import { useFonts } from 'expo-font';
import { Text } from 'react-native';

import { FontGate } from '../src/lib/fonts';
import { Logo, LogoMark } from '../src/lib/ui/Logo';

jest.mock('expo-font', () => ({ useFonts: jest.fn() }));

describe('carregamento das fontes', () => {
  it('não mostra o app enquanto as fontes carregam', async () => {
    (useFonts as jest.Mock).mockReturnValue([false, null]);
    await render(
      <FontGate>
        <Text>App</Text>
      </FontGate>,
    );

    expect(screen.queryByText('App')).not.toBeOnTheScreen();
  });

  it('mostra o app quando as fontes carregam', async () => {
    (useFonts as jest.Mock).mockReturnValue([true, null]);
    await render(
      <FontGate>
        <Text>App</Text>
      </FontGate>,
    );

    expect(screen.getByText('App')).toBeOnTheScreen();
  });

  it('se uma fonte falhar, abre o app com a fonte do sistema', async () => {
    (useFonts as jest.Mock).mockReturnValue([false, new Error('fonte')]);
    await render(
      <FontGate>
        <Text>App</Text>
      </FontGate>,
    );

    expect(screen.getByText('App')).toBeOnTheScreen();
  });
});

describe('logo do Move', () => {
  it('o símbolo é uma imagem com o nome do app para o leitor de tela', async () => {
    await render(<LogoMark size={40} color="#FFFFFF" />);

    expect(screen.getByRole('image', { name: 'Move' })).toBeOnTheScreen();
  });

  it('a assinatura junta símbolo e nome e é lida uma vez só', async () => {
    await render(<Logo />);

    expect(screen.getAllByRole('image', { name: 'Move' })).toHaveLength(1);
    expect(screen.queryByText('move')).not.toBeOnTheScreen();
  });
});
