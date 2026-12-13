import type { Reminder } from "@/types/prayer";
import { formatClock } from "@/utils/zoned";

type T = (key: string, params?: Record<string, string | number>) => string;

export const reminderTime = (r: Pick<Reminder, "timeOfDay">, locale: string) => formatClock(r.timeOfDay, locale);

export function recurrenceText(r: Pick<Reminder, "recurrence" | "weekdays">, t: T): string {
  if (r.recurrence === "DAILY") return t("reminders.everyDay");
  const names = r.weekdays.map((d) => t(`reminders.weekdaysShort.${d}`));
  if (r.recurrence === "WEEKLY") return t("reminders.weeklyOn", { day: t(`reminders.weekdaysLong.${r.weekdays[0]}`) });
  return t("reminders.onDays", { days: names.join(", ") });
}
