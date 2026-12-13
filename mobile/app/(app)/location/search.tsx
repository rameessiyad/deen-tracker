import * as Localization from "expo-localization";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlatList, Modal, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText, Banner, Button, Card, Divider, ForwardIcon, Icon, IconButton, LoadingState, Screen, TextField } from "@/components";
import { useI18n, useResource, useTheme } from "@/hooks";
import { locationApi } from "@/services/endpoints";
import { usePrayerStore } from "@/store/prayerStore";
import { spacing } from "@/theme";
import type { Place } from "@/types/prayer";
import { errorKey } from "@/utils/errors";

function CountryPicker({ visible, current, onPick, onClose }: { visible: boolean; current: string | null; onPick: (code: string | null) => void; onClose: () => void }) {
  const { t, language, rtl } = useI18n();
  const { colors } = useTheme();
  const [q, setQ] = useState("");
  const res = useResource(() => locationApi.countries(language), [language]);
  const items = useMemo(() => {
    const all = res.data ?? [];
    const needle = q.trim().toLowerCase();
    return needle ? all.filter((c) => c.name.toLowerCase().includes(needle) || c.code.toLowerCase() === needle) : all;
  }, [res.data, q]);
  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, direction: rtl ? "rtl" : "ltr" }}>
        <View style={{ padding: spacing.lg, gap: spacing.md, flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <AppText variant="title" style={{ flex: 1 }}>
              {t("location.country")}
            </AppText>
            <IconButton icon="close" label={t("common.cancel")} onPress={onClose} />
          </View>
          <TextField label={t("location.searchCountry")} value={q} onChangeText={setQ} icon="search" autoCorrect={false} />
          {res.loading && !res.data ? (
            <LoadingState />
          ) : (
            <FlatList
              data={[{ code: "", name: t("location.allCountries") }, ...items]}
              keyExtractor={(c) => c.code || "all"}
              keyboardShouldPersistTaps="handled"
              ItemSeparatorComponent={Divider}
              renderItem={({ item }) => {
                const selected = (item.code || null) === current;
                return (
                  <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={() => onPick(item.code || null)} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 52 }}>
                    <AppText style={{ flex: 1 }} color={selected ? "primary" : "text"}>
                      {item.name}
                    </AppText>
                    {selected && <Icon name="checkmark" size={20} color="primary" />}
                  </Pressable>
                );
              }}
            />
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

export default function LocationSearch() {
  const router = useRouter();
  const { t, language } = useI18n();
  const [country, setCountry] = useState<string | null>(Localization.getLocales()[0]?.regionCode ?? null);
  const [picker, setPicker] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const countries = useResource(() => locationApi.countries(language), [language]);
  const countryName = country ? countries.data?.find((c) => c.code === country)?.name ?? country : t("location.allCountries");

  // Search suggestions as the user types (debounced), newest request wins.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults(null);
      setError(null);
      return;
    }
    let live = true;
    setSearching(true);
    const id = setTimeout(() => {
      locationApi
        .search(q, language, country ?? undefined)
        .then((r) => live && (setResults(r), setError(null)))
        .catch((e: unknown) => live && (setError(errorKey(e)), setResults(null)))
        .finally(() => live && setSearching(false));
    }, 350);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [query, country, language]);

  const choose = async (p: Place) => {
    const key = `${p.latitude},${p.longitude}`;
    setSaving(key);
    try {
      await locationApi.saveManual(p);
      await usePrayerStore.getState().load();
      router.back();
    } catch (e) {
      setError(errorKey(e));
      setSaving(null);
    }
  };

  return (
    <Screen back title={t("location.searchTitle")}>
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${t("location.country")}: ${countryName}`} onPress={() => setPicker(true)}>
          <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md }}>
            <Icon name="globe-outline" size={22} color="primary" />
            <View style={{ flex: 1 }}>
              <AppText variant="caption" color="textMuted">
                {t("location.country")}
              </AppText>
              <AppText variant="label">{countryName}</AppText>
            </View>
            <ForwardIcon />
          </Card>
        </Pressable>

        <TextField label={t("location.cityLabel")} placeholder={t("location.cityPlaceholder")} value={query} onChangeText={setQuery} icon="search" autoCorrect={false} autoFocus returnKeyType="search" />

        {error && <Banner message={t(error)} />}
        {query.trim().length < 2 && <AppText variant="caption" color="textMuted">{t("location.typeMore")}</AppText>}
        {searching && !results && <LoadingState />}
        {results && results.length === 0 && !searching && <AppText color="textMuted" center>{t("location.noResults")}</AppText>}
        {results && results.length > 0 && (
          <Card style={{ paddingVertical: 0 }}>
            {results.map((p, i) => (
              <View key={`${p.latitude},${p.longitude},${i}`}>
                {i > 0 && <Divider />}
                <Pressable accessibilityRole="button" disabled={!!saving} onPress={() => void choose(p)} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 60, opacity: pressed || (saving && saving !== `${p.latitude},${p.longitude}`) ? 0.6 : 1 })}>
                  <Icon name="location-outline" size={20} color="primary" />
                  <View style={{ flex: 1 }}>
                    <AppText variant="label">{p.name}</AppText>
                    <AppText variant="caption" color="textMuted" numberOfLines={1}>
                      {[p.region, p.country].filter(Boolean).join(", ")}
                    </AppText>
                  </View>
                  <AppText variant="caption" color="textMuted" ltr>
                    {p.timezone.split("/").pop()?.replace(/_/g, " ")}
                  </AppText>
                </Pressable>
              </View>
            ))}
          </Card>
        )}
        <Button variant="ghost" label={t("common.cancel")} onPress={() => router.back()} />
      </View>
      <CountryPicker visible={picker} current={country} onPick={(c) => (setCountry(c), setPicker(false))} onClose={() => setPicker(false)} />
    </Screen>
  );
}
