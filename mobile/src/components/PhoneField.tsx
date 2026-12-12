import { getCountries, getCountryCallingCode, type CountryCode } from "libphonenumber-js/mobile";
import { useMemo, useState } from "react";
import { FlatList, Modal, Pressable, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useI18n, useTheme } from "@/hooks";
import { radius, spacing, typography } from "@/theme";
import { AppText, Divider, Icon } from "./primitives";
import { TextField, type TextFieldProps } from "./TextField";

interface Country {
  iso: CountryCode;
  dial: string;
  name: string;
}

function useCountries(locale: string): Country[] {
  return useMemo(() => {
    let names: Intl.DisplayNames | null = null;
    try {
      names = new Intl.DisplayNames([locale, "en"], { type: "region" });
    } catch {
      names = null; // engine without Intl.DisplayNames: fall back to ISO codes
    }
    return getCountries()
      .map((iso) => ({ iso, dial: `+${getCountryCallingCode(iso)}`, name: names?.of(iso) ?? iso }))
      .sort((a, b) => a.name.localeCompare(b.name, locale));
  }, [locale]);
}

export const dialCodeFor = (iso: string) => `+${getCountryCallingCode(iso as CountryCode)}`;

interface PhoneFieldProps extends Omit<TextFieldProps, "label" | "icon" | "leading"> {
  country: string;
  onCountryChange: (iso: string) => void;
  optional?: boolean;
}

export function PhoneField({ country, onCountryChange, optional, ...field }: PhoneFieldProps) {
  const { t, locale, rtl } = useI18n();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const countries = useCountries(locale);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\+/, "");
    if (!q) return countries;
    return countries.filter((c) => c.name.toLowerCase().includes(q) || c.iso.toLowerCase() === q || c.dial.slice(1).startsWith(q));
  }, [countries, query]);

  return (
    <>
      <TextField
        {...field}
        label={optional ? `${t("fields.mobile")} (${t("fields.optional")})` : t("fields.mobile")}
        placeholder={t("fields.mobilePlaceholder")}
        keyboardType="phone-pad"
        autoComplete="tel"
        ltr
        leading={
          <Pressable
            onPress={() => setOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`${t("fields.mobile")} ${country} ${dialCodeFor(country)}`}
            style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingEnd: spacing.sm, borderEndWidth: 1, borderEndColor: colors.border, alignSelf: "stretch" }}
          >
            <AppText ltr variant="label">{`${country} ${dialCodeFor(country)}`}</AppText>
            <Icon name="chevron-down" size={16} color="textMuted" />
          </Pressable>
        }
      />
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, direction: rtl ? "rtl" : "ltr" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.lg }}>
            <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md }}>
              <Icon name="search" size={18} color="textMuted" />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t("fields.countrySearch")}
                placeholderTextColor={colors.textMuted}
                autoFocus
                style={[typography.body, { flex: 1, color: colors.text, paddingVertical: spacing.md, textAlign: rtl ? "right" : "left" }]}
              />
            </View>
            <Pressable onPress={() => setOpen(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t("common.cancel")}>
              <Icon name="close" size={26} />
            </Pressable>
          </View>
          <FlatList
            data={filtered}
            keyExtractor={(c) => c.iso}
            keyboardShouldPersistTaps="handled"
            ItemSeparatorComponent={Divider}
            ListEmptyComponent={
              <AppText color="textMuted" center style={{ padding: spacing.xl }}>
                {t("fields.countryEmpty")}
              </AppText>
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  onCountryChange(item.iso);
                  setOpen(false);
                  setQuery("");
                }}
                style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.xl, paddingVertical: spacing.md }}
              >
                <AppText style={{ flex: 1 }}>{item.name}</AppText>
                <AppText ltr color="textMuted">{item.dial}</AppText>
                {item.iso === country && <Icon name="checkmark" size={20} color="primary" />}
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </>
  );
}
