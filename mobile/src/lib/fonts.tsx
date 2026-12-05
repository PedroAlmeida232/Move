import { useFonts } from 'expo-font';
import { type ReactNode, useEffect, useState } from 'react';

import { loadAppearance } from './appearance';
import { FONT_ASSETS } from './theme';

/**
 * Segura o app até as fontes do Ritmo carregarem e a aparência salva ser aplicada,
 * para não piscar a fonte do sistema nem o tema errado.
 * Se o carregamento das fontes falhar, abre assim mesmo: o texto cai na fonte do sistema.
 */
export function FontGate({ children }: { children: ReactNode }) {
  const [loaded, error] = useFonts(FONT_ASSETS);
  const [aparenciaPronta, setAparenciaPronta] = useState(false);

  useEffect(() => {
    loadAppearance().finally(() => setAparenciaPronta(true));
  }, []);

  if ((!loaded && !error) || !aparenciaPronta) return null;
  return <>{children}</>;
}
