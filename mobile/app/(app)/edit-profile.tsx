import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { View } from "react-native";
import type { z } from "zod";
import { AppText, Banner, Button, Chip, Reveal, Screen, TextField } from "@/components";
import { profileSchema } from "@/features/auth/schemas";
import { useI18n } from "@/hooks";
import { userApi } from "@/services/endpoints";
import { useAuthStore } from "@/store/authStore";
import { spacing } from "@/theme";
import { errorKey } from "@/utils/errors";

type Form = z.infer<typeof profileSchema>;

export default function EditProfile() {
  const router = useRouter();
  const { t } = useI18n();
  const user = useAuthStore((s) => s.user)!;
  const setUser = useAuthStore((s) => s.setUser);
  const [apiError, setApiError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [gender, setGender] = useState(user.gender);
  const emailLocked = user.authProvider === "GOOGLE";

  const { control, handleSubmit, formState } = useForm<Form>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: user.fullName, email: user.email ?? "" },
  });

  const submit = handleSubmit(async (v) => {
    setApiError(null);
    setSaved(false);
    try {
      const patch: { fullName: string; email?: string | null } = { fullName: v.fullName };
      if (!emailLocked && (v.email || null) !== user.email) patch.email = v.email || null;
      const body: { fullName: string; email?: string | null; gender?: "MALE" | "FEMALE" } = patch;
      if (gender && gender !== user.gender) body.gender = gender;
      setUser({ ...user, ...(await userApi.updateMe(body)) });
      setSaved(true);
      setTimeout(() => router.back(), 700);
    } catch (e) {
      setApiError(errorKey(e));
    }
  });

  return (
    <Screen back title={t("profile.editTitle")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.md }}>
        {apiError && <Banner message={t(apiError)} />}
        {saved && <Banner tone="success" message={t("profile.saved")} />}
        <Reveal style={{ gap: spacing.md }}>
          <Controller
            control={control}
            name="fullName"
            render={({ field, fieldState }) => (
              <TextField
                label={t("fields.fullName")}
                icon="person-outline"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message ? t(fieldState.error.message) : undefined}
              />
            )}
          />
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
                disabled={emailLocked}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                hint={emailLocked ? t("profile.emailManaged") : undefined}
                error={fieldState.error?.message ? t(fieldState.error.message) : undefined}
              />
            )}
          />
          <View style={{ gap: spacing.sm }}>
            <AppText variant="label">{t("profileGender.label")}</AppText>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <Chip label={t("setup.male")} selected={gender === "MALE"} onPress={() => setGender("MALE")} />
              <Chip label={t("setup.female")} selected={gender === "FEMALE"} onPress={() => setGender("FEMALE")} />
            </View>
            <AppText variant="caption" color="textMuted">{t("setup.genderHint")}</AppText>
          </View>
        </Reveal>
        <Button label={t("common.save")} loading={formState.isSubmitting} disabled={saved} onPress={submit} />
      </View>
    </Screen>
  );
}
