import { Platform, type TextStyle, type ViewStyle } from "react-native";

export type ThemeScheme = "light" | "dark";

export interface Palette {
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  primarySoft: string;
  gold: string;
  goldSoft: string;
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  danger: string;
  dangerSoft: string;
  success: string;
  overlay: string;
}

export const palettes: Record<ThemeScheme, Palette> = {
  light: {
    primary: "#0F7B5F",
    primaryPressed: "#0B6049",
    onPrimary: "#FFFFFF",
    primarySoft: "#E3F2EC",
    gold: "#B8923A",
    goldSoft: "#F6EEDA",
    background: "#F7F6F2",
    surface: "#FFFFFF",
    surfaceAlt: "#EFEDE6",
    text: "#13211C",
    textMuted: "#5F6D67",
    border: "#E1DED4",
    danger: "#C73A3A",
    dangerSoft: "#FBE9E9",
    success: "#0F7B5F",
    overlay: "rgba(10,20,16,0.45)",
  },
  dark: {
    primary: "#2FB58F",
    primaryPressed: "#27997A",
    onPrimary: "#06130E",
    primarySoft: "#14302A",
    gold: "#D5B15C",
    goldSoft: "#2E2915",
    background: "#0D1412",
    surface: "#151E1B",
    surfaceAlt: "#1D2824",
    text: "#EAF1EE",
    textMuted: "#93A39C",
    border: "#26332E",
    danger: "#F07A7A",
    dangerSoft: "#3A1D1D",
    success: "#2FB58F",
    overlay: "rgba(0,0,0,0.6)",
  },
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

export const typography = {
  display: { fontSize: 32, lineHeight: 40, fontWeight: "700" },
  title: { fontSize: 24, lineHeight: 32, fontWeight: "700" },
  heading: { fontSize: 18, lineHeight: 26, fontWeight: "600" },
  body: { fontSize: 16, lineHeight: 24, fontWeight: "400" },
  label: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: "400" },
} as const satisfies Record<string, TextStyle>;
export type TypographyVariant = keyof typeof typography;

export const shadows = {
  card: Platform.select<ViewStyle>({
    ios: { shadowColor: "#0A1410", shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
    default: { elevation: 2 },
  })!,
  raised: Platform.select<ViewStyle>({
    ios: { shadowColor: "#0A1410", shadowOpacity: 0.14, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } },
    default: { elevation: 6 },
  })!,
};

export const controls = { inputHeight: 54, buttonHeight: 54, maxContentWidth: 480 } as const;
