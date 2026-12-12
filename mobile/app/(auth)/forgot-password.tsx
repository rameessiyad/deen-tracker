import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Pressable, View } from "react-native";
import type { z } from "zod";
import { AppText, Banner, Button, Card, Icon, Reveal, Screen, TextField } from "@/components";
import { forgotSchema } from "@/features/auth/schemas";
import { useI18n } from "@/hooks";
import { authApi } from "@/services/endpoints";
import { spacing } from "@/theme";
import { errorKey } from "@/utils/errors";

type Form = z.infer<typeof forgotSchema>;

export default function ForgotPassword() {
  const router = useRouter();
  const { t } = useI18n();
  const [apiError, setApiError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm<Form>({ resolver: zodResolver(forgotSchema), defaultValues: { email: "" } });

  const submit = handleSubmit(async ({ email }) => {
    setApiError(null);
    try {
      await authApi.forgotPassword(email);
      setSentTo(email);
    } catch (e) {
      setApiError(errorKey(e));
    }
  });

  return (
    <Screen back>
      <View style={{ gap: spacing.lg, paddingTop: spacing.md }}>
        <Reveal>
          <AppText variant="title">{t("forgot.title")}</AppText>
          <AppText color="textMuted">{t("forgot.subtitle")}</AppText>
        </Reveal>

        {sentTo ? (
          <Reveal style={{ gap: spacing.md }}>
            <Card style={{ alignItems: "center", gap: spacing.sm }}>
              <Icon name="mail-open-outline" size={36} color="primary" />
              <AppText variant="heading" center>
                {t("forgot.sentTitle")}
              </AppText>
              <AppText color="textMuted" center>
                {t("forgot.sentBody", { email: sentTo })}
              </AppText>
            </Card>
            <Button label={t("forgot.haveCode")} variant="secondary" onPress={() => router.push("/reset-password")} />
            <Button label={t("forgot.backToLogin")} variant="ghost" onPress={() => router.replace("/(auth)/login")} />
          </Reveal>
        ) : (
          <>
            {apiError && <Banner message={t(apiError)} />}
            <Controller
              control={control}
              name="email"
              render={({ field, fieldState }) => (
                <TextField
                  label={t("fields.email")}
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
                  error={fieldState.error?.message ? t(fieldState.error.message) : undefined}
                />
              )}
            />
            <Button label={t("forgot.send")} loading={formState.isSubmitting} onPress={submit} />
            {/* Mobile-only accounts cannot be recovered without a verified channel; say so plainly. */}
            <Banner tone="info" message={t("forgot.limitation")} />
            <Pressable onPress={() => router.push("/reset-password")} accessibilityRole="link" style={{ alignSelf: "center" }}>
              <AppText color="primary" style={{ fontWeight: "600" }}>
                {t("forgot.haveCode")}
              </AppText>
            </Pressable>
          </>
        )}
      </View>
    </Screen>
  );
}
