import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { getOnboardingStatus, type OnboardingStatus } from './api';

type GateStatus = OnboardingStatus | 'carregando';
type Gate = { status: GateStatus; finish: () => void; restart: () => void };

const OnboardingContext = createContext<Gate>({
  status: 'feito',
  finish: () => {},
  restart: () => {},
});

export const OnboardingProvider = OnboardingContext.Provider;

/** Para o primeiro acesso avisar que acabou e para o Perfil reabri-lo. */
export function useOnboarding() {
  return useContext(OnboardingContext);
}

/**
 * Pergunta à API, uma vez por conta, se o primeiro acesso já foi feito.
 * Se a API falhar, abre o app: na próxima vez pergunta de novo.
 */
export function useOnboardingGate(uid: string | null): Gate {
  const [state, setState] = useState<{ uid: string; status: GateStatus }>();

  useEffect(() => {
    if (!uid) return;
    let active = true;
    getOnboardingStatus().then(
      (status) => active && setState({ uid, status }),
      () => active && setState({ uid, status: 'feito' }),
    );
    return () => {
      active = false;
    };
  }, [uid]);

  const finish = useCallback(() => {
    if (uid) setState({ uid, status: 'feito' });
  }, [uid]);

  const restart = useCallback(() => {
    if (uid) setState({ uid, status: 'pendente' });
  }, [uid]);

  const status: GateStatus = !uid
    ? 'feito'
    : state?.uid === uid
      ? state.status
      : 'carregando';

  return useMemo(
    () => ({ status, finish, restart }),
    [status, finish, restart],
  );
}
