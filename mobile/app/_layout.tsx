import { Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';

import {
  OnboardingProvider,
  useOnboardingGate,
} from '../src/features/onboarding/OnboardingGate';
import { AuthProvider, useAuth } from '../src/lib/auth';
import { FontGate } from '../src/lib/fonts';
import { navigationTheme } from '../src/lib/navigationTheme';

function Navigator() {
  const { user, loading } = useAuth();
  const scheme = useColorScheme();
  const gate = useOnboardingGate(user?.uid ?? null);

  // Espera o Firebase e o perfil para não piscar a tela errada.
  if (loading || gate.status === 'carregando') return null;
  const onboarding = !!user && gate.status === 'pendente';

  return (
    <ThemeProvider value={navigationTheme(scheme)}>
      <OnboardingProvider value={gate}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={!!user && !onboarding}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="treino"
              options={{
                presentation: 'fullScreenModal',
                gestureEnabled: false,
              }}
            />
            <Stack.Screen
              name="perfil"
              options={{
                headerShown: true,
                title: 'Perfil',
                headerBackTitle: 'Ajustes',
              }}
            />
            <Stack.Screen
              name="ajustes"
              options={{
                headerShown: true,
                title: 'Ajustes',
                headerBackTitle: 'Voltar',
              }}
            />
            {/* Toda rota precisa estar num grupo: uma rota solta vira o destino
                quando a tela pedida está bloqueada (era o catálogo no lugar do
                primeiro acesso). */}
            <Stack.Screen name="catalogo" />
          </Stack.Protected>
          <Stack.Protected guard={onboarding}>
            <Stack.Screen
              name="primeiro-acesso"
              options={{ gestureEnabled: false }}
            />
          </Stack.Protected>
          <Stack.Protected guard={!user}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
        </Stack>
      </OnboardingProvider>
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
