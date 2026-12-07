import { Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';

import { AuthProvider, useAuth } from '../src/lib/auth';
import { FontGate } from '../src/lib/fonts';
import { navigationTheme } from '../src/lib/navigationTheme';

function Navigator() {
  const { user, loading } = useAuth();
  const scheme = useColorScheme();

  // Espera o Firebase informar a sessão para não piscar a tela errada.
  if (loading) return null;

  return (
    <ThemeProvider value={navigationTheme(scheme)}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="treino"
            options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
          />
          <Stack.Screen
            name="ajustes"
            options={{
              headerShown: true,
              title: 'Ajustes',
              headerBackTitle: 'Voltar',
            }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!user}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <FontGate>
      <AuthProvider>
        <Navigator />
      </AuthProvider>
    </FontGate>
  );
}
