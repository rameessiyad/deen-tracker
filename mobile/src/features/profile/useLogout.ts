import { Alert } from "react-native";
import { useI18n } from "@/hooks";
import { useAuthStore } from "@/store/authStore";

/** Confirms, then revokes the refresh token server-side and clears the device session. */
export function useLogout() {
  const { t } = useI18n();
  return () =>
    Alert.alert(t("settings.logoutTitle"), t("settings.logoutBody"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("settings.logout"), style: "destructive", onPress: () => void useAuthStore.getState().logout() },
    ]);
}
