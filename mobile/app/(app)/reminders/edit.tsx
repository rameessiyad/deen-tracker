import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";
import { AppText, Async, Banner, Button, Card, Chip, OptionRow, Reveal, Screen, Segmented, SectionTitle, Stepper, TextField } from "@/components";
import { useNotificationPermission } from "@/features/notifications/Sync";
import { requestReschedule } from "@/features/notifications/scheduler";
import { habitDisplayName } from "@/features/tracker/habitName";
import { useI18n, useResource } from "@/hooks";
import { dhikrApi, habitsApi, remindersApi } from "@/services/endpoints";
import { usePrayerStore } from "@/store/prayerStore";
import { spacing } from "@/theme";
import type { Recurrence, Reminder, ReminderType } from "@/types/prayer";
import type { AdhkarCategoryKey } from "@/types/tracker";
import { localDateKey } from "@/utils/date";
import { errorKey } from "@/utils/errors";
import { formatNumber, toAsciiDigits } from "@/utils/format";

const TYPES: ReminderType[] = ["DHIKR", "ADHKAR", "HABIT", "CUSTOM"];
const CATEGORIES: AdhkarCategoryKey[] = ["morning", "evening", "dailyDuas", "beforeSleep", "afterWaking", "general"];
const pad = (n: number) => String(n).padStart(2, "0");

function Form({ initial }: { initial?: Reminder }) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const perm = useNotificationPermission();
  const tz = usePrayerStore((s) => s.location?.timezone);
  const params = useLocalSearchParams<{ type?: string }>();
  const [type, setType] = useState<ReminderType>(initial?.type ?? (TYPES.includes(params.type as ReminderType) ? (params.type as ReminderType) : "CUSTOM"));
  const [title, setTitle] = useState(initial?.title ?? "");
  const [titleTouched, setTitleTouched] = useState(!!initial);
  const [description, setDescription] = useState(initial?.description ?? "");
  const [hour, setHour] = useState(Number(initial?.timeOfDay.slice(0, 2) ?? 6));
  const [minute, setMinute] = useState(Number(initial?.timeOfDay.slice(3) ?? 0));
  const [recurrence, setRecurrence] = useState<Recurrence>(initial?.recurrence ?? "DAILY");
  const [weekdays, setWeekdays] = useState<number[]>(initial?.weekdays ?? []);
  const [dhikrId, setDhikrId] = useState<string | null>(initial?.dhikrId ?? null);
  const [habitId, setHabitId] = useState<string | null>(initial?.habitId ?? null);
  const [category, setCategory] = useState<string | null>(initial?.adhkarCategory ?? null);
  const [target, setTarget] = useState(initial?.targetCount ? String(initial.targetCount) : "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(false);

  const dhikr = useResource(() => dhikrApi.list(), []);
  const habits = useResource(() => habitsApi.day(localDateKey()), []);

  // Picking an item fills the title unless the user already wrote their own.
  const autoTitle = (value: string) => !titleTouched && setTitle(value);

  const toggleDay = (d: number) => setWeekdays((cur) => (recurrence === "WEEKLY" ? [d] : cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));

  const save = async () => {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = t("reminders.titleRequired");
    if (type === "DHIKR" && !dhikrId) e.pick = t("reminders.selectOne");
    if (type === "HABIT" && !habitId) e.pick = t("reminders.selectOne");
    if (type === "ADHKAR" && !category) e.pick = t("reminders.selectOne");
    if (recurrence !== "DAILY" && weekdays.length === 0) e.days = t("reminders.daysRequired");
    setErrors(e);
    if (Object.keys(e).length) return;
    const targetCount = type === "DHIKR" && target.trim() ? Math.max(1, parseInt(toAsciiDigits(target), 10) || 0) || null : null;
    const body = {
      type,
      title: title.trim(),
      description: description.trim() || null,
      timeOfDay: `${pad(hour)}:${pad(minute)}`,
      recurrence,
      weekdays: recurrence === "DAILY" ? [] : weekdays,
      dhikrId: type === "DHIKR" ? dhikrId : null,
      habitId: type === "HABIT" ? habitId : null,
      adhkarCategory: type === "ADHKAR" ? category : null,
      targetCount,
    };
    setBusy(true);
    setApiError(null);
    try {
      if (initial) await remindersApi.update(initial.id, body);
      else await remindersApi.create({ ...body, enabled: true });
      let granted = perm.state === "granted";
      if (!granted && perm.canAskAgain) granted = (await perm.request()).state === "granted";
      requestReschedule(100);
      if (granted) router.back();
      else {
        setNotice(true);
        setBusy(false);
        setTimeout(() => router.back(), 2200);
      }
    } catch (err) {
      setApiError(errorKey(err));
      setBusy(false);
    }
  };

  const remove = () =>
    Alert.alert(t("reminders.deleteTitle"), t("reminders.deleteBody"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("reminders.delete"),
        style: "destructive",
        onPress: () => {
          setBusy(true);
          remindersApi
            .remove(initial!.id)
            .then(() => {
              requestReschedule(100);
              router.back();
            })
            .catch((err: unknown) => {
              setApiError(errorKey(err));
              setBusy(false);
            });
        },
      },
    ]);

  return (
    <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
      <Segmented options={TYPES.map((k) => ({ key: k, label: t(`reminders.types.${k}`) }))} value={type} onChange={(k) => { setType(k); setErrors({}); }} />

      {type === "DHIKR" && (
        <View style={{ gap: spacing.sm }}>
          <SectionTitle title={t("reminders.chooseDhikr")} />
          <Async res={dhikr}>
            {({ builtIn, custom }) => (
              <View style={{ gap: spacing.sm }}>
                {[...custom, ...builtIn].map((d) => (
                  <OptionRow key={d.id} title={d.transliteration} subtitle={d.arabic ?? undefined} selected={dhikrId === d.id} onPress={() => { setDhikrId(d.id); autoTitle(d.transliteration); if (d.targetCount && !target) setTarget(String(d.targetCount)); }} />
                ))}
              </View>
            )}
          </Async>
        </View>
      )}
      {type === "ADHKAR" && (
        <View style={{ gap: spacing.sm }}>
          <SectionTitle title={t("reminders.chooseAdhkar")} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
            {CATEGORIES.map((c) => (
              <Chip key={c} label={t(`adhkar.categories.${c}`)} selected={category === c} onPress={() => { setCategory(c); autoTitle(t(`adhkar.categories.${c}`)); if (c === "morning") { setHour(6); setMinute(0); } if (c === "evening") { setHour(17); setMinute(30); } }} />
            ))}
          </View>
        </View>
      )}
      {type === "HABIT" && (
        <View style={{ gap: spacing.sm }}>
          <SectionTitle title={t("reminders.chooseHabit")} />
          <Async res={habits}>
            {({ habits: list }) =>
              list.length === 0 ? (
                <Banner tone="info" message={t("reminders.noHabits")} />
              ) : (
                <View style={{ gap: spacing.sm }}>
                  {list.map((h) => (
                    <OptionRow key={h.id} title={habitDisplayName(h, t)} selected={habitId === h.id} onPress={() => { setHabitId(h.id); autoTitle(habitDisplayName(h, t)); }} />
                  ))}
                </View>
              )
            }
          </Async>
        </View>
      )}
      {errors.pick && <AppText variant="caption" color="danger">{errors.pick}</AppText>}

      <TextField label={t("reminders.titleLabel")} placeholder={t("reminders.titlePlaceholder")} value={title} onChangeText={(v) => { setTitle(v); setTitleTouched(true); }} error={errors.title} maxLength={80} />
      {type === "DHIKR" && <TextField label={t("reminders.targetLabel")} hint={t("reminders.targetHint")} value={target} onChangeText={setTarget} keyboardType="number-pad" maxLength={7} />}
      <TextField label={t("reminders.descriptionLabel")} value={description} onChangeText={setDescription} multiline maxLength={300} />

      <View style={{ gap: spacing.sm }}>
        <SectionTitle title={t("reminders.time")} />
        <Card>
          <AppText variant="display" center ltr style={{ fontVariant: ["tabular-nums"] }}>
            {formatNumber(hour, locale).padStart(2, "0")}:{formatNumber(minute, locale).padStart(2, "0")}
          </AppText>
          <Stepper label={t("reminders.hour")} value={hour} min={0} max={23} onChange={setHour} format={(v) => pad(v)} />
          <Stepper label={t("reminders.minute")} value={minute} min={0} max={59} step={5} onChange={setMinute} format={(v) => pad(v)} />
          {tz && <AppText variant="caption" color="textMuted">{t("reminders.zoneNote", { zone: tz })}</AppText>}
        </Card>
      </View>

      <View style={{ gap: spacing.sm }}>
        <SectionTitle title={t("reminders.repeat")} />
        <Segmented
          options={[{ key: "DAILY", label: t("reminders.daily") }, { key: "WEEKLY", label: t("reminders.weekly") }, { key: "DAYS", label: t("reminders.days") }] as { key: Recurrence; label: string }[]}
          value={recurrence}
          onChange={(r) => { setRecurrence(r); if (r === "WEEKLY") setWeekdays((w) => (w[0] ? [w[0]] : [])); }}
        />
        {recurrence !== "DAILY" && (
          <View style={{ gap: spacing.sm }}>
            <AppText variant="caption" color="textMuted">{t(recurrence === "WEEKLY" ? "reminders.pickDay" : "reminders.pickDays")}</AppText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <Chip key={d} label={t(`reminders.weekdaysShort.${d}`)} selected={weekdays.includes(d)} onPress={() => toggleDay(d)} />
              ))}
            </View>
            {errors.days && <AppText variant="caption" color="danger">{errors.days}</AppText>}
          </View>
        )}
      </View>

      {apiError && <Banner message={t(apiError)} />}
      {notice && <Banner tone="info" message={t("reminders.savedPermissionOff")} />}
      <Button label={t("reminders.save")} icon="checkmark" loading={busy} disabled={notice} onPress={() => void save()} />
      {initial && <Button variant="danger" icon="trash-outline" label={t("reminders.delete")} disabled={busy} onPress={remove} />}
    </View>
  );
}

export default function ReminderEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useI18n();
  const list = useResource(() => (id ? remindersApi.list() : Promise.resolve({ reminders: [] as Reminder[] })), [id]);
  return (
    <Screen back title={t(id ? "reminders.edit" : "reminders.add")}>
      <Async res={list}>{({ reminders }) => <Reveal><Form initial={id ? reminders.find((r) => r.id === id) : undefined} /></Reveal>}</Async>
    </Screen>
  );
}
