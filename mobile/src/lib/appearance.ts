import { File, Paths } from 'expo-file-system';
import { Appearance } from 'react-native';

export type AppearanceChoice = 'auto' | 'escuro' | 'claro';

const SCHEME = { auto: 'unspecified', escuro: 'dark', claro: 'light' } as const;

// A escolha fica num arquivo do app: é preferência do aparelho, não da conta.
const file = () => new File(Paths.document, 'aparencia.txt');

const isChoice = (v: unknown): v is AppearanceChoice =>
  v === 'auto' || v === 'escuro' || v === 'claro';

/** Troca o tema do app inteiro (telas e componentes nativos) e guarda a escolha. */
export async function applyAppearance(choice: AppearanceChoice) {
  Appearance.setColorScheme(SCHEME[choice]);
  const f = file();
  if (!f.exists) f.create();
  f.write(choice);
}

/** Na abertura: aplica a escolha salva. Sem escolha válida, segue o iPhone. */
export async function loadAppearance(): Promise<AppearanceChoice> {
  try {
    const f = file();
    if (!f.exists) return 'auto';
    const saved = (await f.text()).trim();
    if (!isChoice(saved)) return 'auto';
    if (saved !== 'auto') Appearance.setColorScheme(SCHEME[saved]);
    return saved;
  } catch {
    return 'auto';
  }
}
