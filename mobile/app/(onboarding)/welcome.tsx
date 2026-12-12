import { useRouter } from "expo-router";
import { View } from "react-native";
import { AppText, Button, Logo, Reveal, Screen } from "@/components";
import { BRAND } from "@/constants";
import { useI18n } from "@/hooks";
import { GoogleButton } from "@/features/auth/GoogleButton";
import { spacing } from "@/theme";

export default function Welcome() {
  const router = useRouter();
  const { t } = useI18n();
  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: "space-between", paddingVertical: spacing.xxl, gap: spacing.xxl }}>
        <Reveal style={{ alignItems: "center", gap: spacing.md, marginTop: spacing.xxl }}>
          <Logo size={96} />
          <AppText variant="display" center>
            {BRAND.appName}
          </AppText>
          <AppText variant="heading" color="primary" center>
            {t("welcome.title")}
          </AppText>
          <AppText color="textMuted" center style={{ maxWidth: 320 }}>
            {t("welcome.intro")}
          </AppText>
        </Reveal>
        <Reveal delay={150} style={{ gap: spacing.md }}>
          <Button label={t("welcome.createAccount")} onPress={() => router.push("/(auth)/register")} />
          <Button variant="outline" label={t("welcome.login")} onPress={() => router.push("/(auth)/login")} />
          <GoogleButton />
        </Reveal>
      </View>
    </Screen>
  );
}
