import { useFonts } from 'expo-font';
import { type ReactNode } from 'react';

import { FONT_ASSETS } from './theme';

/**
 * Segura o app até as fontes do Ritmo carregarem, para não piscar a fonte do sistema.
 * Se o carregamento falhar, abre assim mesmo: o texto cai na fonte do sistema.
 */
export function FontGate({ children }: { children: ReactNode }) {
  const [loaded, error] = useFonts(FONT_ASSETS);
  if (!loaded && !error) return null;
  return <>{children}</>;
}
