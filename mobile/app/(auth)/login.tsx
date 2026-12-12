import { zodResolver } from "@hookform/resolvers/zod";
import * as Localization from "expo-localization";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Pressable, View } from "react-native";
import type { z } from "zod";
import { AppText, Banner, Button, PasswordField, Reveal, Screen, TextField } from "@/components";
import { DEFAULT_COUNTRY } from "@/constants";
import { GoogleButton } from "@/features/auth/GoogleButton";
import { loginSchema } from "@/features/auth/schemas";
import { useI18n } from "@/hooks";
import { authApi } from "@/services/endpoints";
import { useAuthStore } from "@/store/authStore";
import { spacing } from "@/theme";
import { errorKey } from "@/utils/errors";

type Form = z.infer<typeof loginSchema>;

export default function Login() {
  const router = useRouter();
  const { t } = useI18n();
  const signIn = useAuthStore((s) => s.signIn);
  const [apiError, setApiError] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm<Form>({ resolver: zodResolver(loginSchema), defaultValues: { identifier: "", password: "" } });
  const err = (m?: string) => (m ? t(m) : undefined);

  const submit = handleSubmit(async (v) => {
    setApiError(null);
    try {
      // Numbers typed without "+" are parsed in the device's region.
      const session = await authApi.login({ ...v, defaultCountry: Localization.getLocales()[0]?.regionCode ?? DEFAULT_COUNTRY });
      await signIn(session);
    } catch (e) {
      setApiError(errorKey(e));
    }
  });

  return (
    <Screen back>
      <View style={{ gap: spacing.lg, paddingTop: spacing.md }}>
        <Reveal>
          <AppText variant="title">{t("login.title")}</AppText>
          <AppText color="textMuted">{t("login.subtitle")}</AppText>
        </Reveal>

        {apiError && <Banner message={t(apiError)} />}

        <Reveal delay={80} style={{ gap: spacing.md }}>
          <Controller
            control={control}
            name="identifier"
            render={({ field, fieldState }) => (
              <TextField
                label={t("fields.identifier")}
                placeholder={t("fields.identifierPlaceholder")}
                icon="person-outline"
                ltr
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="username"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={err(fieldState.error?.message)}
              />
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field, fieldState }) => (
              <PasswordField
                label={t("fields.password")}
                autoComplete="current-password"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={err(fieldState.error?.message)}
              />
            )}
          />
          <Pressable onPress={() => router.push("/(auth)/forgot-password")} accessibilityRole="link" style={{ alignSelf: "flex-start" }}>
            <AppText color="primary" style={{ fontWeight: "600" }}>
              {t("login.forgot")}
            </AppText>
          </Pressable>
        </Reveal>

        <Button label={t("login.submit")} loading={formState.isSubmitting} onPress={submit} />
        <GoogleButton />
        <Pressable onPress={() => router.replace("/(auth)/register")} accessibilityRole="link" style={{ flexDirection: "row", justifyContent: "center", gap: spacing.xs }}>
          <AppText color="textMuted">{t("login.noAccount")}</AppText>
          <AppText color="primary" style={{ fontWeight: "600" }}>
            {t("welcome.createAccount")}
          </AppText>
        </Pressable>
      </View>
    </Screen>
  );
}
