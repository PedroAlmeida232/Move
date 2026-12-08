import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

/** Segue o "Reduzir movimento" do iPhone (Ajustes > Acessibilidade > Movimento). */
export function useReducedMotion(): boolean | null {
  // null enquanto o sistema não respondeu: quem anima espera para não piscar.
  const [reduced, setReduced] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    // Em alguns ambientes (testes, web antigo) a resposta pode faltar: aí anima normal.
    Promise.resolve(AccessibilityInfo.isReduceMotionEnabled?.()).then(
      (on) => active && setReduced(on === true),
      () => active && setReduced(false),
    );
    const sub = AccessibilityInfo.addEventListener?.(
      'reduceMotionChanged',
      setReduced,
    );
    return () => {
      active = false;
      sub?.remove();
    };
  }, []);
  return reduced;
}

export const duration = { fast: 180, base: 320, slow: 700 } as const;

/** Valor de 0 a 1 que anima uma vez ao montar; com movimento reduzido, já nasce em 1. */
export function useAppear(ms: number = duration.base) {
  const reduced = useReducedMotion();
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced === null) return;
    if (reduced) {
      value.setValue(1);
      return;
    }
    Animated.timing(value, {
      toValue: 1,
      duration: ms,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [reduced, ms, value]);
  return value;
}

type TabSceneProps = { current: { progress: Animated.Value } };

/**
 * Troca de aba do Ritmo: a tela nova desliza pouco (24 px) do lado da aba
 * tocada e cresce de 98% para 100%; a antiga some na primeira parte do
 * caminho, então as duas nunca aparecem misturadas.
 */
export function forTabShift({ current }: TabSceneProps) {
  const { progress } = current;
  return {
    sceneStyle: {
      opacity: progress.interpolate({
        inputRange: [-1, -0.7, 0, 0.7, 1],
        outputRange: [0, 0, 1, 0, 0],
      }),
      transform: [
        {
          translateX: progress.interpolate({
            inputRange: [-1, 0, 1],
            outputRange: [-24, 0, 24],
          }),
        },
        {
          scale: progress.interpolate({
            inputRange: [-1, 0, 1],
            outputRange: [0.98, 1, 0.98],
          }),
        },
      ],
    },
  };
}

/** Curva da troca de aba: começa rápida e pousa devagar (ease-out quint). */
export const tabTransition = {
  animation: 'timing' as const,
  config: { duration: duration.base, easing: Easing.bezier(0.22, 1, 0.36, 1) },
};

/** Opções das abas; com Reduzir movimento (ou sem resposta ainda) a troca é direta. */
export function tabScreenOptions(reduced: boolean | null) {
  if (reduced !== false) return { animation: 'none' as const };
  return {
    animation: 'shift' as const,
    sceneStyleInterpolator: forTabShift,
    transitionSpec: tabTransition,
  };
}
