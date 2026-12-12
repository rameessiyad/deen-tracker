import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { AppText, Button, Logo, Screen } from "@/components";
import { BRAND } from "@/constants";
import { useI18n, useTheme } from "@/hooks";
import { useAuthStore } from "@/store/authStore";
import { usePrefsStore } from "@/store/prefsStore";
import { spacing } from "@/theme";

const MIN_SPLASH_MS = 1400;
let splashShown = false; // after the first launch, later visits (e.g. after logout) route immediately

export default function Splash() {
  const router = useRouter();
  const { t } = useI18n();
  const { colors } = useTheme();
  const status = useAuthStore((s) => s.status);
  const hasChosenLanguage = usePrefsStore((s) => s.hasChosenLanguage);
  const [minElapsed, setMinElapsed] = useState(splashShown);

  const pulse = useSharedValue(1);
  const logoStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  useEffect(() => {
    pulse.value = withRepeat(withSequence(withTiming(1.06, { duration: 900 }), withTiming(1, { duration: 900 })), -1);
    const id = setTimeout(() => {
      splashShown = true;
      setMinElapsed(true);
    }, splashShown ? 0 : MIN_SPLASH_MS);
    return () => clearTimeout(id);
  }, [pulse]);

  useEffect(() => {
    if (!minElapsed) return;
    if (status === "authenticated") router.replace("/(app)/(tabs)/profile");
    else if (status === "unauthenticated") router.replace(hasChosenLanguage ? "/(onboarding)/welcome" : "/(onboarding)/language");
  }, [minElapsed, status, hasChosenLanguage, router]);

  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.lg }}>
        <Animated.View style={logoStyle}>
          <Logo size={104} />
        </Animated.View>
        <Animated.View entering={FadeIn.delay(250).duration(500)} style={{ alignItems: "center", gap: spacing.xs }}>
          <AppText variant="title">{BRAND.appName}</AppText>
          <AppText color="textMuted" center>
            {t("common.tagline")}
          </AppText>
        </Animated.View>
        <View style={{ height: 80, justifyContent: "center", alignItems: "center", gap: spacing.md }}>
          {status === "offline" ? (
            <>
              <AppText color="danger" center>{`${t("splash.offline")}. ${t("splash.offlineHint")}`}</AppText>
              <Button variant="secondary" label={t("common.retry")} onPress={() => void useAuthStore.getState().bootstrap()} />
            </>
          ) : (
            <ActivityIndicator color={colors.primary} />
          )}
        </View>
      </View>
    </Screen>
  );
}
