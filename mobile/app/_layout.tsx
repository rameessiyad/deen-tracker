import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useTheme } from "@/hooks";
import { useStackOptions } from "@/hooks/useStackOptions";
import { useAuthStore } from "@/store/authStore";
import { usePrefsStore } from "@/store/prefsStore";

export default function RootLayout() {
  const hydrated = usePrefsStore((s) => s.hydrated);
  const authed = useAuthStore((s) => s.status === "authenticated");
  const { isDark } = useTheme();
  const options = useStackOptions();

  // Restore saved language/theme first, then the session (so the splash already speaks the right language).
  useEffect(() => {
    void usePrefsStore
      .getState()
      .hydrate()
      .then(() => useAuthStore.getState().bootstrap());
  }, []);

  if (!hydrated) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack screenOptions={options}>
        <Stack.Screen name="index" options={{ animation: "fade" }} />
        <Stack.Screen name="reset-password" />
        <Stack.Protected guard={!authed}>
          <Stack.Screen name="(onboarding)" />
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={authed}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
      </Stack>
    </SafeAreaProvider>
  );
}
