// Os ícones carregam uma fonte nativa que não existe no Jest. Viram um texto com
// o nome, escondido do leitor de tela como no app, para o teste ver qual foi desenhado.
jest.mock('@expo/vector-icons/Ionicons', () => {
  const { Text } = jest.requireActual('react-native');
  function Ionicons({ name }: { name: string }) {
    return <Text testID={`icone-${name}`}>{name}</Text>;
  }
  return Ionicons;
});

// Módulos nativos do login: no Jest não existem. Os testes de login trocam por mocks próprios.
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {},
  statusCodes: {},
}));
jest.mock('expo-apple-authentication', () => ({}));
jest.mock('expo-crypto', () => ({}));
jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(),
  onAuthStateChanged: jest.fn(),
  signOut: jest.fn(),
}));

// Notificações locais: no Jest não há agendador. Os testes de lembretes trocam por mocks próprios.
jest.mock('expo-notifications', () => ({
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  requestPermissionsAsync: jest.fn(async () => ({ granted: false })),
  scheduleNotificationAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  SchedulableTriggerInputTypes: { WEEKLY: 'weekly' },
}));

// Fontes: no Jest não há arquivo para carregar; contam como carregadas.
jest.mock('expo-font', () => ({
  useFonts: () => [true, null],
  isLoaded: () => true,
  loadAsync: async () => {},
}));

// Vidro: no Jest o desfoque nativo vira uma View comum com as mesmas props.
jest.mock('expo-blur', () => {
  const { View } = jest.requireActual('react-native');
  return { BlurView: View };
});

// Arquivo da aparência: por padrão, nada salvo. Os testes que precisam trocam o mock.
jest.mock('expo-file-system', () => ({
  Paths: { document: 'doc', cache: 'cache' },
  File: function File() {
    return { exists: false, text: async () => '', create() {}, write() {} };
  },
}));
