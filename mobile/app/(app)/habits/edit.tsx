import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Alert, View } from "react-native";
import { AppText, Async, Banner, Button, Chip, Reveal, Screen, Segmented, TextField } from "@/components";
import { habitDisplayName } from "@/features/tracker/habitName";
import { habitSchema, toTarget, type HabitForm } from "@/features/tracker/schemas";
import { useI18n, useResource } from "@/hooks";
import { habitsApi } from "@/services/endpoints";
import { spacing } from "@/theme";
import { HABIT_CATEGORIES, type Habit, type HabitCategory, type HabitTrackingType } from "@/types/tracker";
import { errorKey } from "@/utils/errors";

function Form({ habit }: { habit?: Habit }) {
  const router = useRouter();
  const { t } = useI18n();
  const displayName = habit ? habitDisplayName(habit, t) : "";
  const [category, setCategory] = useState<HabitCategory>(habit?.category ?? "OTHER");
  const [type, setType] = useState<HabitTrackingType>(habit?.trackingType ?? "SIMPLE");
  const [apiError, setApiError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const { control, handleSubmit, formState } = useForm<HabitForm>({
    resolver: zodResolver(habitSchema),
    defaultValues: { name: displayName, description: habit?.description ?? "", targetCount: habit?.targetCount ? String(habit.targetCount) : "" },
  });

  const submit = handleSubmit(async (v) => {
    setApiError(null);
    const targetCount = type === "COUNT" ? toTarget(v.targetCount) : null;
    const description = v.description.trim() || null;
    try {
      if (habit) {
        // Untouched starter names are not sent, so they keep following the app language.
        await habitsApi.update(habit.id, { ...(v.name.trim() !== displayName ? { name: v.name.trim() } : {}), description, category, trackingType: type, targetCount });
      } else {
        await habitsApi.create({ name: v.name.trim(), description, category, trackingType: type, targetCount });
      }
      setDone(true);
      setTimeout(() => router.back(), 600);
    } catch (e) {
      setApiError(errorKey(e));
    }
  });

  const run = (fn: () => Promise<unknown>) => {
    setBusy(true);
    setApiError(null);
    fn()
      .then(() => router.back())
      .catch((e: unknown) => {
        setApiError(errorKey(e));
        setBusy(false);
      });
  };
  const confirm = (title: string, body: string, action: string, fn: () => Promise<unknown>) =>
    Alert.alert(title, body, [
      { text: t("common.cancel"), style: "cancel" },
      { text: action, style: "destructive", onPress: () => run(fn) },
    ]);

  return (
    <View style={{ gap: spacing.lg, paddingTop: spacing.md }}>
      {apiError && <Banner message={t(apiError)} />}
      {done && <Banner tone="success" message={t("habits.form.saved")} />}
      <Reveal style={{ gap: spacing.md }}>
        <Controller control={control} name="name" render={({ field, fieldState }) => <TextField label={t("habits.form.name")} maxLength={60} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message ? t(fieldState.error.message) : undefined} />} />
        <Controller control={control} name="description" render={({ field }) => <TextField label={t("habits.form.description")} maxLength={200} multiline value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} />} />

        <View style={{ gap: spacing.sm }}>
          <AppText variant="label">{t("habits.form.category")}</AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
            {HABIT_CATEGORIES.map((c) => (
              <Chip key={c} label={t(`habits.categories.${c}`)} selected={category === c} onPress={() => setCategory(c)} />
            ))}
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="label">{t("habits.form.trackingType")}</AppText>
          <Segmented
            value={type}
            onChange={setType}
            options={[
              { key: "SIMPLE", label: t("habits.tracking.SIMPLE"), icon: "checkmark-circle-outline" },
              { key: "COUNT", label: t("habits.tracking.COUNT"), icon: "add-circle-outline" },
            ]}
          />
        </View>

        {type === "COUNT" && (
          <Controller
            control={control}
            name="targetCount"
            render={({ field, fieldState }) => (
              <TextField label={t("habits.form.target")} ltr keyboardType="number-pad" maxLength={7} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message ? t(fieldState.error.message) : undefined} />
            )}
          />
        )}
      </Reveal>

      <Button label={t("common.save")} loading={formState.isSubmitting} disabled={done || busy} onPress={submit} />
      {habit && (
        <View style={{ gap: spacing.sm }}>
          {!habit.archivedOn && <Button variant="outline" icon="archive-outline" label={t("habits.form.archive")} disabled={busy || done} onPress={() => confirm(t("habits.form.archiveTitle"), t("habits.form.archiveBody"), t("habits.form.archive"), () => habitsApi.archive(habit.id))} />}
          <Button variant="danger" icon="trash-outline" label={t("habits.form.delete")} disabled={busy || done} onPress={() => confirm(t("habits.form.deleteTitle"), t("habits.form.deleteBody"), t("habits.form.delete"), () => habitsApi.remove(habit.id))} />
        </View>
      )}
    </View>
  );
}

export default function HabitEdit() {
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const res = useResource(() => (id ? habitsApi.get(id) : Promise.resolve(undefined)), [id]);
  return (
    <Screen back title={id ? t("habits.editTitle") : t("habits.createTitle")}>
      {id ? <Async res={res}>{(h) => <Form habit={h} />}</Async> : <Form />}
    </Screen>
  );
}
