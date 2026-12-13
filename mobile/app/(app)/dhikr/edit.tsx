import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Alert, View } from "react-native";
import { Async, Banner, Button, EmptyState, Reveal, Screen, TextField } from "@/components";
import { dhikrSchema, toTarget, type DhikrForm } from "@/features/tracker/schemas";
import { useI18n, useResource } from "@/hooks";
import { dhikrApi } from "@/services/endpoints";
import { spacing } from "@/theme";
import type { Dhikr } from "@/types/tracker";
import { errorKey } from "@/utils/errors";

function Form({ existing }: { existing?: Dhikr }) {
  const router = useRouter();
  const { t } = useI18n();
  const [apiError, setApiError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { control, handleSubmit, formState } = useForm<DhikrForm>({
    resolver: zodResolver(dhikrSchema),
    defaultValues: {
      arabic: existing?.arabic ?? "",
      transliteration: existing?.transliteration ?? "",
      translation: existing?.translation ?? "",
      targetCount: existing?.targetCount ? String(existing.targetCount) : "",
    },
  });

  const submit = handleSubmit(async (v) => {
    setApiError(null);
    const body = { arabic: v.arabic.trim() || null, transliteration: v.transliteration.trim(), translation: v.translation.trim() || null, targetCount: toTarget(v.targetCount) };
    try {
      if (existing) await dhikrApi.update(existing.id, body);
      else await dhikrApi.create(body);
      setDone(true);
      setTimeout(() => router.back(), 600);
    } catch (e) {
      setApiError(errorKey(e));
    }
  });

  const remove = () =>
    Alert.alert(t("dhikr.form.deleteTitle"), t("dhikr.form.deleteBody"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("dhikr.form.delete"),
        style: "destructive",
        onPress: () => {
          setDeleting(true);
          dhikrApi
            .remove(existing!.id)
            .then(() => router.dismissTo("/(app)/dhikr"))
            .catch((e: unknown) => {
              setApiError(errorKey(e));
              setDeleting(false);
            });
        },
      },
    ]);

  const field = (name: keyof DhikrForm, label: string, extra: object = {}) => (
    <Controller
      control={control}
      name={name}
      render={({ field: f, fieldState }) => (
        <TextField label={label} value={f.value} onChangeText={f.onChange} onBlur={f.onBlur} error={fieldState.error?.message ? t(fieldState.error.message) : undefined} {...extra} />
      )}
    />
  );

  return (
    <View style={{ gap: spacing.lg, paddingTop: spacing.md }}>
      {apiError && <Banner message={t(apiError)} />}
      {done && <Banner tone="success" message={t("dhikr.form.saved")} />}
      <Reveal style={{ gap: spacing.md }}>
        {field("transliteration", t("dhikr.form.transliteration"), { maxLength: 120 })}
        {/* Arabic is always typed right-to-left, whatever the app language. */}
        {field("arabic", t("dhikr.form.arabic"), { arabic: true, multiline: true, maxLength: 1000, autoCorrect: false })}
        {field("translation", t("dhikr.form.translation"), { multiline: true, maxLength: 500 })}
        {field("targetCount", t("dhikr.form.target"), { ltr: true, keyboardType: "number-pad", maxLength: 7 })}
      </Reveal>
      <Button label={t("common.save")} loading={formState.isSubmitting} disabled={done || deleting} onPress={submit} />
      {existing && <Button variant="danger" icon="trash-outline" label={t("dhikr.form.delete")} loading={deleting} disabled={done} onPress={remove} />}
    </View>
  );
}

export default function DhikrEdit() {
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const list = useResource(() => dhikrApi.list(), []);

  return (
    <Screen back title={id ? t("dhikr.editTitle") : t("dhikr.createTitle")}>
      {id ? <Async res={list}>
          {(data) => {
            const existing = data.custom.find((d) => d.id === id);
            return existing ? <Form existing={existing} /> : <EmptyState icon="alert-circle-outline" title={t("errors.NOT_FOUND")} />;
          }}
        </Async> : <Form />}
    </Screen>
  );
}
