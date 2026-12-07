import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Button } from '../src/lib/ui/Button';
import { FLOATING_TAB_SPACE } from '../src/lib/ui/FloatingTabBar';
import { PulseProgress } from '../src/lib/ui/PulseProgress';
import { Screen } from '../src/lib/ui/Screen';
import { radius } from '../src/lib/theme';
import { renderScreen } from '../test-utils/renderScreen';

describe('PulseProgress', () => {
  it('é uma barra de progresso com nome e valor', async () => {
    await render(<PulseProgress label="Missões do dia" value={67} />);

    expect(
      screen.getByRole('progressbar', { name: 'Missões do dia' }),
    ).toHaveAccessibilityValue({ min: 0, max: 100, now: 67 });
  });

  it('limita o valor entre 0 e 100', async () => {
    await render(<PulseProgress label="XP" value={140} />);

    expect(
      screen.getByRole('progressbar', { name: 'XP' }),
    ).toHaveAccessibilityValue({
      now: 100,
    });
  });
});

describe('botão no Ritmo', () => {
  it('tem 56 de altura e cantos de 18', async () => {
    await render(<Button title="Salvar" onPress={() => {}} />);

    expect(screen.getByRole('button', { name: 'Salvar' })).toHaveStyle({
      minHeight: 56,
      borderRadius: radius.button,
    });
  });
});

describe('tela com barra de abas flutuante', () => {
  it('deixa espaço embaixo para a barra não cobrir o conteúdo', async () => {
    await renderScreen(
      <Screen title="Hoje" testID="tela">
        <Text>conteúdo</Text>
      </Screen>,
    );

    const estilo = [
      screen.getByTestId('tela').props.contentContainerStyle,
    ].flat(3);
    const fundo = Object.assign({}, ...estilo);
    expect(fundo.paddingBottom).toBeGreaterThanOrEqual(FLOATING_TAB_SPACE);
  });
});
