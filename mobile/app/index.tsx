import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { BRAND } from "@/constants";
import { useI18n } from "@/hooks";
import { useAuthStore } from "@/store/authStore";
import { usePrefsStore } from "@/store/prefsStore";
import { spacing } from "@/theme";

const SPLASH_BG = "#063D2F"; // keep in sync with app.config.ts
const GOLD = "#E2BE68";
const MIN_SPLASH_MS = 1400;
let splashShown = false; // after the first launch, later visits (e.g. after logout) route immediately

export default function Splash() {
  const router = useRouter();
  const { t } = useI18n();
  const status = useAuthStore((s) => s.status);
  const hasChosenLanguage = usePrefsStore((s) => s.hasChosenLanguage);
  const [minElapsed, setMinElapsed] = useState(splashShown);

  useEffect(() => {
    const id = setTimeout(() => {
      splashShown = true;
      setMinElapsed(true);
    }, splashShown ? 0 : MIN_SPLASH_MS);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!minElapsed) return;
    if (status === "authenticated") {
      const u = useAuthStore.getState().user;
      router.replace(u && (!u.gender || !u.madhabSet) ? "/(app)/profile-setup" : "/(app)/(tabs)/home");
    }
    else if (status === "unauthenticated") router.replace(hasChosenLanguage ? "/(onboarding)/welcome" : "/(onboarding)/language");
  }, [minElapsed, status, hasChosenLanguage, router]);

  // Matches the native splash (same emerald, same 200dp symbol centred) so there is no visual jump on handoff.
  return (
    <View style={{ flex: 1, backgroundColor: SPLASH_BG, alignItems: "center", justifyContent: "center" }}>
      <Image source={require("../assets/splash-icon.png")} style={{ width: 200, height: 200 }} resizeMode="contain" />
      <Animated.View entering={FadeIn.duration(500)} style={{ position: "absolute", top: "50%", marginTop: 112, alignItems: "center", gap: spacing.xs }}>
        <Text style={{ color: "#FFFFFF", fontFamily: "serif", fontSize: 30, letterSpacing: 1.5 }}>{BRAND.appName}</Text>
        <Text style={{ color: "rgba(255,255,255,0.65)", fontSize: 14, textAlign: "center" }}>{t("common.tagline")}</Text>
      </Animated.View>
      <View style={{ position: "absolute", bottom: 72, alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.xl }}>
        {status === "offline" ? (
          <>
            <Text style={{ color: "#FFFFFF", textAlign: "center" }}>{`${t("splash.offline")}. ${t("splash.offlineHint")}`}</Text>
            <Pressable
              onPress={() => void useAuthStore.getState().bootstrap()}
              style={{ borderColor: GOLD, borderWidth: 1, borderRadius: 999, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm }}
            >
              <Text style={{ color: GOLD, fontWeight: "600" }}>{t("common.retry")}</Text>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator color={GOLD} />
        )}
      </View>
    </View>
  );
}
