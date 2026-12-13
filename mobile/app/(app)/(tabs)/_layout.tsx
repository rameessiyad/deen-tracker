import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";
import { useI18n, useTheme } from "@/hooks";

export default function TabsLayout() {
  const { t, rtl } = useI18n();
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, direction: rtl ? "rtl" : "ltr" },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="home" options={{ title: t("nav.home"), tabBarIcon: ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name="home-outline" color={color as string} size={size} /> }} />
      <Tabs.Screen name="profile" options={{ title: t("profile.title"), tabBarIcon: ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name="person-outline" color={color as string} size={size} /> }} />
      <Tabs.Screen name="settings" options={{ title: t("settings.title"), tabBarIcon: ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name="settings-outline" color={color as string} size={size} /> }} />
    </Tabs>
  );
}
