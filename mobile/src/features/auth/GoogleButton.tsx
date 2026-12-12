import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { Banner, Button } from "@/components";
import { GOOGLE_CLIENT_IDS } from "@/constants";
import { useI18n } from "@/hooks";
import { authApi } from "@/services/endpoints";
import { useAuthStore } from "@/store/authStore";
import { usePrefsStore } from "@/store/prefsStore";
import { spacing } from "@/theme";
import { errorKey } from "@/utils/errors";

WebBrowser.maybeCompleteAuthSession();

const UNSET = "not-configured"; // the provider hook throws on empty IDs; real checks use `configured`

/** Google sign-in: the ID token is sent to the backend, which verifies it with Google. Nothing from the client is trusted. */
export function GoogleButton() {
  const { t } = useI18n();
  const signIn = useAuthStore((s) => s.signIn);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const configured = !!GOOGLE_CLIENT_IDS.web;

  const [, response, prompt] = Google.useIdTokenAuthRequest({
    clientId: GOOGLE_CLIENT_IDS.web || UNSET,
    webClientId: GOOGLE_CLIENT_IDS.web || UNSET,
    iosClientId: GOOGLE_CLIENT_IDS.ios || UNSET,
    androidClientId: GOOGLE_CLIENT_IDS.android || UNSET,
  });

  useEffect(() => {
    if (!response) return;
    if (response.type === "success") {
      const idToken = response.params.id_token;
      if (!idToken) return setError("errors.INVALID_GOOGLE_TOKEN");
      setBusy(true);
      authApi
        .google({ idToken, language: usePrefsStore.getState().language })
        .then((session) => signIn(session))
        .catch((e) => setError(errorKey(e)))
        .finally(() => setBusy(false));
    } else if (response.type === "error") {
      setError("errors.INVALID_GOOGLE_TOKEN");
    } else if (response.type === "cancel" || response.type === "dismiss") {
      setError("errors.GOOGLE_CANCELLED");
    }
  }, [response, signIn]);

  const onPress = () => {
    setError(null);
    if (!configured) return setError("errors.GOOGLE_APP_NOT_CONFIGURED");
    void prompt();
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <Button variant="outline" icon="logo-google" label={t("welcome.google")} loading={busy} onPress={onPress} />
      {error && <Banner message={t(error)} />}
    </View>
  );
}
