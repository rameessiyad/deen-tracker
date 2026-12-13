import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";
import { useI18n, useTheme } from "@/hooks";

type IconName = keyof typeof Ionicons.glyphMap;
const icon = (active: IconName, inactive: IconName) =>
  function TabIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
    return <Ionicons name={focused ? active : inactive} color={color as string} size={size + 1} />;
  };

export default function TabsLayout() {
  const { t, rtl } = useI18n();
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarStyle: { backgroundColor: colors.surfaceRaised, borderTopColor: colors.border, borderTopWidth: 1, paddingTop: 4, direction: rtl ? "rtl" : "ltr" },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="home" options={{ title: t("nav.home"), tabBarIcon: icon("home", "home-outline") }} />
      <Tabs.Screen name="profile" options={{ title: t("profile.title"), tabBarIcon: icon("person", "person-outline") }} />
      <Tabs.Screen name="settings" options={{ title: t("settings.title"), tabBarIcon: icon("settings", "settings-outline") }} />
    </Tabs>
  );
}
