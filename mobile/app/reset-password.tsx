import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { View } from "react-native";
import type { z } from "zod";
import { AppText, Banner, Button, PasswordField, Reveal, Screen, TextField } from "@/components";
import { resetSchema } from "@/features/auth/schemas";
import { useI18n } from "@/hooks";
import { authApi } from "@/services/endpoints";
import { useAuthStore } from "@/store/authStore";
import { spacing } from "@/theme";
import { errorKey } from "@/utils/errors";

type Form = z.infer<typeof resetSchema>;

/** Opened from the emailed deep link (?token=...) or manually with a pasted code. */
export default function ResetPassword() {
  const router = useRouter();
  const { t } = useI18n();
  const params = useLocalSearchParams<{ token?: string }>();
  const authed = useAuthStore((s) => s.status === "authenticated");
  const [apiError, setApiError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const { control, handleSubmit, formState } = useForm<Form>({
    resolver: zodResolver(resetSchema),
    defaultValues: { token: typeof params.token === "string" ? params.token : "", newPassword: "", confirmPassword: "" },
  });
  const err = (m?: string) => (m ? t(m) : undefined);

  const submit = handleSubmit(async (v) => {
    setApiError(null);
    try {
      await authApi.resetPassword({ token: v.token, newPassword: v.newPassword });
      setDone(true);
    } catch (e) {
      setApiError(errorKey(e));
    }
  });

  return (
    <Screen back>
      <View style={{ gap: spacing.lg, paddingTop: spacing.md }}>
        <Reveal>
          <AppText variant="title">{t("forgot.resetTitle")}</AppText>
          <AppText color="textMuted">{t("forgot.resetSubtitle")}</AppText>
        </Reveal>

        {done ? (
          <Reveal style={{ gap: spacing.md }}>
            <Banner tone="success" message={t("forgot.success")} />
            <Button label={t("forgot.backToLogin")} onPress={() => router.replace(authed ? "/" : "/(auth)/login")} />
          </Reveal>
        ) : (
          <>
            {apiError && <Banner message={t(apiError)} />}
            {!params.token && (
              <Controller
                control={control}
                name="token"
                render={({ field, fieldState }) => (
                  <TextField
                    label={t("fields.resetCode")}
                    icon="key-outline"
                    ltr
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={err(fieldState.error?.message)}
                  />
                )}
              />
            )}
            <Controller
              control={control}
              name="newPassword"
              render={({ field, fieldState }) => (
                <PasswordField
                  label={t("fields.newPassword")}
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
            <Button label={t("forgot.submit")} loading={formState.isSubmitting} onPress={submit} />
          </>
        )}
      </View>
    </Screen>
  );
}
