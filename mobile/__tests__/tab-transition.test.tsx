import { screen, userEvent } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, LayoutAnimation } from 'react-native';

import { forTabShift, tabScreenOptions, tabTransition } from '../src/lib/motion';
import { FloatingTabBar } from '../src/lib/ui/FloatingTabBar';
import { renderScreen } from '../test-utils/renderScreen';

type Style = {
  opacity: { __getValue(): number };
  transform: { [k: string]: { __getValue(): number } }[];
};

function estiloEm(progress: number) {
  const { sceneStyle } = forTabShift({
    current: { progress: new Animated.Value(progress) },
  });
  const s = sceneStyle as unknown as Style;
  return {
    opacity: s.opacity.__getValue(),
    x: s.transform[0].translateX.__getValue(),
    scale: s.transform[1].scale.__getValue(),
  };
}

describe('transição entre abas', () => {
  it('a aba ativa fica inteira, no lugar e opaca', () => {
    expect(estiloEm(0)).toEqual({ opacity: 1, x: 0, scale: 1 });
  });

  it('a aba à direita entra pela direita e a da esquerda pela esquerda', () => {
    expect(estiloEm(1)).toEqual({ opacity: 0, x: 24, scale: 0.98 });
    expect(estiloEm(-1)).toEqual({ opacity: 0, x: -24, scale: 0.98 });
  });

  it('a tela que sai some antes de chegar ao fim, sem duas telas misturadas', () => {
    expect(estiloEm(0.7).opacity).toBe(0);
    expect(estiloEm(0.35).opacity).toBeCloseTo(0.5);
  });

  it('usa uma curva curta e suave', () => {
    expect(tabTransition.animation).toBe('timing');
    expect(tabTransition.config.duration).toBe(320);
    expect(tabTransition.config.easing?.(1)).toBeCloseTo(1);
    expect(tabTransition.config.easing?.(0.5)).toBeGreaterThan(0.8);
  });

  it('anima as abas normalmente', () => {
    expect(tabScreenOptions(false)).toEqual({
      animation: 'shift',
      sceneStyleInterpolator: forTabShift,
      transitionSpec: tabTransition,
    });
  });

  it('respeita o Reduzir movimento e enquanto o sistema não responde não anima', () => {
    expect(tabScreenOptions(true)).toEqual({ animation: 'none' });
    expect(tabScreenOptions(null)).toEqual({ animation: 'none' });
  });
});

describe('pílula da barra de abas', () => {
  const rotas = [
    { key: 'a', name: 'index' },
    { key: 'b', name: 'plano' },
  ];
  async function barra() {
    const navigateToTab = jest.fn();
    const props = {
      state: { index: 0, routes: rotas },
      descriptors: {
        a: { options: { title: 'Hoje' } },
        b: { options: { title: 'Plano' } },
      },
      emitter: { emit: () => ({ defaultPrevented: false }) },
      navigateToTab,
      icon: () => 'today',
    } as unknown as Parameters<typeof FloatingTabBar>[0];
    await renderScreen(<FloatingTabBar {...props} />);
    return navigateToTab;
  }

  afterEach(() => jest.restoreAllMocks());

  it('se estica até a aba nova com uma mola ao trocar de aba', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
    const mola = jest.spyOn(LayoutAnimation, 'configureNext');
    const navigateToTab = await barra();
    await screen.findByLabelText('Plano');
    await userEvent.press(screen.getByLabelText('Plano'));
    expect(mola).toHaveBeenCalledTimes(1);
    expect(navigateToTab).toHaveBeenCalledWith('b');
  });

  it('não anima a pílula com Reduzir movimento', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
    const mola = jest.spyOn(LayoutAnimation, 'configureNext');
    const navigateToTab = await barra();
    await userEvent.press(await screen.findByLabelText('Plano'));
    expect(mola).not.toHaveBeenCalled();
    expect(navigateToTab).toHaveBeenCalledWith('b');
  });
});
