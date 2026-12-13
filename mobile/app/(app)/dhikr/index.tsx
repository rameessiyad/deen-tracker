import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import { AppText, Async, Button, Card, Divider, ForwardIcon, Icon, IconButton, Reveal, Screen, SectionTitle } from "@/components";
import { useI18n, useResource, useTheme, useToday } from "@/hooks";
import { dhikrApi } from "@/services/endpoints";
import { useDhikrStore } from "@/store/dhikrStore";
import { radius, spacing } from "@/theme";
import type { Dhikr } from "@/types/tracker";
import { formatNumber } from "@/utils/format";

function DhikrRow({ d, last }: { d: Dhikr; last: boolean }) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const progress = useDhikrStore((s) => s.progress[d.id]);
  const target = useDhikrStore((s) => (d.id in s.targets ? s.targets[d.id] : d.targetCount));
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={d.transliteration}
          onPress={() => router.push({ pathname: "/(app)/dhikr/[id]", params: { id: d.id } })}
          style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md }}
        >
          <View style={{ flex: 1, gap: 2 }}>
            {d.arabic ? (
              <AppText variant="heading" style={{ writingDirection: "rtl", textAlign: "left" }}>
                {d.arabic}
              </AppText>
            ) : null}
            <AppText variant={d.arabic ? "caption" : "heading"} color={d.arabic ? "textMuted" : "text"}>
              {d.transliteration}
            </AppText>
            <AppText variant="caption" color="primary">
              {progress ? t("dhikr.ofTarget", { count: formatNumber(progress.count, locale), target: target ? formatNumber(target, locale) : "∞" }) : target ? `${t("dhikr.target")}: ${formatNumber(target, locale)}` : t("dhikr.noTarget")}
            </AppText>
          </View>
          <ForwardIcon />
        </Pressable>
        {!d.isBuiltIn && <IconButton icon="create-outline" label={t("dhikr.edit")} onPress={() => router.push({ pathname: "/(app)/dhikr/edit", params: { id: d.id } })} />}
      </View>
      {!last && <Divider />}
    </View>
  );
}

export default function DhikrList() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const { colors } = useTheme();
  const today = useToday();
  const list = useResource(() => dhikrApi.list(), []);
  const total = useResource(() => dhikrApi.total(today), [today]);

  return (
    <Screen back title={t("dhikr.title")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        <Reveal>
          <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            <View style={{ width: 44, height: 44, borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
              <Icon name="radio-button-on-outline" size={22} color="primary" />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="caption" color="textMuted">
                {t("dhikr.todayTotal")}
              </AppText>
              <AppText variant="title" color="primary">
                {formatNumber(total.data?.totalCount ?? 0, locale)}
              </AppText>
              {total.data ? <AppText variant="caption" color="textMuted">{t("dhikr.sessions", { count: formatNumber(total.data.sessionCount, locale) })}</AppText> : null}
            </View>
            <Button variant="secondary" label={t("dhikr.history")} onPress={() => router.push("/(app)/dhikr/history")} />
          </Card>
        </Reveal>

        <Async res={list}>
          {(data) => (
            <View style={{ gap: spacing.lg }}>
              <Reveal delay={60} style={{ gap: spacing.sm }}>
                <SectionTitle title={t("dhikr.builtIn")} />
                <Card style={{ paddingVertical: spacing.xs }}>
                  {data.builtIn.map((d, i) => (
                    <DhikrRow key={d.id} d={d} last={i === data.builtIn.length - 1} />
                  ))}
                </Card>
              </Reveal>
              <Reveal delay={120} style={{ gap: spacing.sm }}>
                <SectionTitle title={t("dhikr.custom")} />
                {data.custom.length > 0 ? (
                  <Card style={{ paddingVertical: spacing.xs }}>
                    {data.custom.map((d, i) => (
                      <DhikrRow key={d.id} d={d} last={i === data.custom.length - 1} />
                    ))}
                  </Card>
                ) : (
                  <AppText color="textMuted">{t("dhikr.noCustom")}</AppText>
                )}
                <Button variant="outline" icon="add" label={t("dhikr.addCustom")} onPress={() => router.push("/(app)/dhikr/edit")} />
              </Reveal>
            </View>
          )}
        </Async>
      </View>
    </Screen>
  );
}
