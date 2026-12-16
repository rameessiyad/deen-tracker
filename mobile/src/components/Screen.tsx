import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useI18n, useTheme } from "@/hooks";
import { controls, spacing } from "@/theme";
import { AppText, BackIcon } from "./primitives";

interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  /** Shows a back button + title header. */
  title?: string;
  back?: boolean;
  /** Top/bottom safe-area edges to respect; tab screens leave the bottom to the tab bar. */
  bottomInset?: boolean;
  padded?: boolean;
  /** Decorative layer drawn behind the content, from the very top of the screen. */
  backdrop?: ReactNode;
}

/** Page shell: safe area, themed background, RTL direction, keyboard handling and a max content width on large screens. */
export function Screen({ children, scroll = true, title, back, bottomInset = true, padded = true, backdrop }: ScreenProps) {
  const { colors } = useTheme();
  const { rtl, t } = useI18n();
  const router = useRouter();

  const content = (
    <View style={{ width: "100%", maxWidth: controls.maxContentWidth, alignSelf: "center", paddingHorizontal: padded ? spacing.xl : 0, flexGrow: 1 }}>
      {(title || back) && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 64, paddingTop: spacing.xs }}>
          {back && (
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
              accessibilityRole="button"
              accessibilityLabel={t("common.back")}
              hitSlop={12}
              style={{ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
            >
              <BackIcon size={22} />
            </Pressable>
          )}
          {title && (
            <AppText variant="title" style={{ flex: 1 }} numberOfLines={1}>
              {title}
            </AppText>
          )}
        </View>
      )}
      {children}
    </View>
  );

  return (
    <SafeAreaView edges={bottomInset ? ["top", "bottom"] : ["top"]} style={{ flex: 1, backgroundColor: colors.background, direction: rtl ? "rtl" : "ltr" }}>
      {backdrop}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {scroll ? (
          <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: spacing.xxl }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {content}
          </ScrollView>
        ) : (
          content
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
