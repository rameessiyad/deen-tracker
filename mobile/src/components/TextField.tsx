import { useState, type ReactNode } from "react";
import { Pressable, TextInput, View, type TextInputProps } from "react-native";
import { useI18n, useTheme } from "@/hooks";
import { controls, radius, spacing, typography } from "@/theme";
import { AppText, Icon, type IconName } from "./primitives";

export interface TextFieldProps extends Omit<TextInputProps, "style"> {
  label: string;
  error?: string;
  hint?: string;
  icon?: IconName;
  /** Content is always LTR (emails, phone numbers) but still aligned for the layout direction. */
  ltr?: boolean;
  /** Arabic script input: always right-to-left, right aligned, regardless of the app language. */
  arabic?: boolean;
  trailing?: ReactNode;
  leading?: ReactNode;
  disabled?: boolean;
}

export function TextField({ label, error, hint, icon, ltr, arabic, trailing, leading, disabled, onFocus, onBlur, ...input }: TextFieldProps) {
  const { colors } = useTheme();
  const { rtl } = useI18n();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused ? colors.primary : colors.border;

  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="label">{label}</AppText>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          minHeight: controls.inputHeight,
          borderRadius: radius.md,
          borderWidth: focused ? 1.5 : 1,
          borderColor,
          backgroundColor: disabled ? colors.surfaceAlt : colors.surface,
          paddingHorizontal: spacing.md,
          gap: spacing.sm,
        }}
      >
        {icon && <Icon name={icon} size={20} color="textMuted" />}
        {leading}
        <TextInput
          {...input}
          editable={!disabled}
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            typography.body,
            { flex: 1, color: disabled ? colors.textMuted : colors.text, paddingVertical: spacing.md, textAlign: arabic || rtl ? "right" : "left", writingDirection: arabic ? "rtl" : ltr ? "ltr" : rtl ? "rtl" : "ltr" },
          ]}
        />
        {trailing}
      </View>
      {error ? (
        <AppText variant="caption" color="danger">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color="textMuted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

export function PasswordField(props: Omit<TextFieldProps, "secureTextEntry" | "trailing" | "icon">) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      ltr
      icon="lock-closed-outline"
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      trailing={
        <Pressable onPress={() => setVisible((v) => !v)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t(visible ? "fields.hidePassword" : "fields.showPassword")}>
          <Icon name={visible ? "eye-off-outline" : "eye-outline"} size={20} color="textMuted" />
        </Pressable>
      }
    />
  );
}
