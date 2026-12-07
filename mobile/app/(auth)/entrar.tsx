import { useRouter } from 'expo-router';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { SocialButtons } from '../../src/features/auth/SocialButtons';
import { POLICY_URL } from '../../src/lib/links';
import { fonts, space, type, useTheme } from '../../src/lib/theme';
import { TextLink } from '../../src/lib/ui';
import { Button } from '../../src/lib/ui/Button';
import { Logo } from '../../src/lib/ui/Logo';

/** Boas-vindas: o M de pulso gigante ao fundo, Apple e Google na frente, e-mail como alternativa. */
export default function Entrar() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <Svg
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        viewBox="0 0 390 844"
        preserveAspectRatio="xMidYMin slice"
      >
        <Path
          d="M-10 330 H70 L130 140 L180 280 L230 140 L290 330 H400"
          fill="none"
          stroke={theme.action}
          strokeWidth={22}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </Svg>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + space.xl,
            paddingBottom: insets.bottom + space.xl,
          },
        ]}
      >
        <Logo size={36} />
        <View style={styles.bottom}>
          <View style={styles.texts}>
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: theme.ink }]}
            >
              No mesmo ritmo.
            </Text>
            <Text style={[styles.body, { color: theme.muted }]}>
              Treino, dieta e progresso num lugar só. Abra, veja o que fazer
              hoje e vá.
            </Text>
          </View>
          <SocialButtons divider={false} />
          <Button
            title="Entrar com e-mail"
            variant="text"
            onPress={() => router.push('/entrar-com-email')}
          />
          <Text style={[styles.caption, { color: theme.muted }]}>
            Ao continuar com Apple ou Google, você autoriza o Move a tratar seus
            dados de saúde (peso, treino e dieta) para oferecer o app.
          </Text>
          <TextLink
            title="Política de privacidade"
            onPress={() => Linking.openURL(POLICY_URL)}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    gap: space.xxl,
  },
  bottom: { gap: space.md },
  texts: { gap: space.md, marginBottom: space.md },
  title: { ...type.largeTitle, fontFamily: fonts.displayItalic },
  body: { ...type.body },
  caption: { ...type.caption, textAlign: 'center' },
});
