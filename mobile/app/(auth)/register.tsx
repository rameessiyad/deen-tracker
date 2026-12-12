import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Pressable, View } from "react-native";
import type { z } from "zod";
import { AppText, Banner, Button, PasswordField, PhoneField, Reveal, Screen, TextField, dialCodeFor } from "@/components";
import { DEFAULT_COUNTRY } from "@/constants";
import { GoogleButton } from "@/features/auth/GoogleButton";
import { registerSchema } from "@/features/auth/schemas";
import { useI18n } from "@/hooks";
import { authApi } from "@/services/endpoints";
import { useAuthStore } from "@/store/authStore";
import { usePrefsStore } from "@/store/prefsStore";
import { spacing } from "@/theme";
import { errorKey } from "@/utils/errors";

type Form = z.infer<typeof registerSchema>;

export default function Register() {
  const router = useRouter();
  const { t } = useI18n();
  const signIn = useAuthStore((s) => s.signIn);
  const [apiError, setApiError] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm<Form>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", country: DEFAULT_COUNTRY, mobileNumber: "", password: "", confirmPassword: "" },
  });
  const err = (m?: string) => (m ? t(m) : undefined);

  const submit = handleSubmit(async (v) => {
    setApiError(null);
    try {
      const hasPhone = v.mobileNumber.length > 0;
      const session = await authApi.register({
        fullName: v.fullName,
        email: v.email || undefined,
        countryCode: hasPhone ? dialCodeFor(v.country) : undefined,
        mobileNumber: hasPhone ? v.mobileNumber : undefined,
        password: v.password,
        language: usePrefsStore.getState().language,
      });
      await signIn(session); // the auth guard moves the user into the app
    } catch (e) {
      setApiError(errorKey(e));
    }
  });

  return (
    <Screen back>
      <View style={{ gap: spacing.lg, paddingTop: spacing.md }}>
        <Reveal>
          <AppText variant="title">{t("register.title")}</AppText>
          <AppText color="textMuted">{t("register.subtitle")}</AppText>
        </Reveal>

        {apiError && <Banner message={t(apiError)} />}

        <Reveal delay={80} style={{ gap: spacing.md }}>
          <Controller
            control={control}
            name="fullName"
            render={({ field, fieldState }) => (
              <TextField
                label={t("fields.fullName")}
                placeholder={t("fields.fullNamePlaceholder")}
                icon="person-outline"
                autoComplete="name"
                textContentType="name"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={err(fieldState.error?.message)}
              />
            )}
          />
          <Controller
            control={control}
            name="email"
            render={({ field, fieldState }) => (
              <TextField
                label={`${t("fields.email")} (${t("fields.optional")})`}
                placeholder={t("fields.emailPlaceholder")}
                icon="mail-outline"
                ltr
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={err(fieldState.error?.message)}
                hint={t("register.contactHint")}
              />
            )}
          />
          <Controller
            control={control}
            name="mobileNumber"
            render={({ field, fieldState }) => (
              <Controller
                control={control}
                name="country"
                render={({ field: country }) => (
                  <PhoneField
                    optional
                    country={country.value}
                    onCountryChange={country.onChange}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={err(fieldState.error?.message)}
                  />
                )}
              />
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field, fieldState }) => (
              <PasswordField
                label={t("fields.password")}
                autoComplete="new-password"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={err(fieldState.error?.message)}
                hint={t("fields.passwordHint")}
              />
            )}
          />
          <Controller
            control={control}
            name="confirmPassword"
            render={({ field, fieldState }) => (
              <PasswordField
                label={t("fields.confirmPassword")}
                autoComplete="new-password"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={err(fieldState.error?.message)}
              />
            )}
          />
        </Reveal>

        {/* isSubmitting disables the button, preventing duplicate submissions. */}
        <Button label={t("register.submit")} loading={formState.isSubmitting} onPress={submit} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
          <View style={{ flex: 1, height: 1, backgroundColor: "#8884" }} />
          <AppText variant="caption" color="textMuted">
            {t("common.or")}
          </AppText>
          <View style={{ flex: 1, height: 1, backgroundColor: "#8884" }} />
        </View>
        <GoogleButton />
        <Pressable onPress={() => router.replace("/(auth)/login")} accessibilityRole="link" style={{ flexDirection: "row", justifyContent: "center", gap: spacing.xs }}>
          <AppText color="textMuted">{t("register.haveAccount")}</AppText>
          <AppText color="primary" style={{ fontWeight: "600" }}>
            {t("login.submit")}
          </AppText>
        </Pressable>
      </View>
    </Screen>
  );
}
