import { Platform, type TextStyle, type ViewStyle } from "react-native";

export type ThemeScheme = "light" | "dark";

export interface Palette {
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  primarySoft: string;
  gold: string;
  goldSoft: string;
  /** Page background (deepest layer). */
  background: string;
  /** Default card surface. */
  surface: string;
  /** Inset areas inside a card (tiles, text panels, inputs). */
  surfaceAlt: string;
  /** Elevated layers: hero cards, tab bar, sheets. */
  surfaceRaised: string;
  text: string;
  textMuted: string;
  border: string;
  /** Unfilled part of progress bars and rings. */
  track: string;
  danger: string;
  dangerSoft: string;
  success: string;
  overlay: string;
}

/**
 * Contrast-checked (WCAG): body text >= 7:1, muted text >= 4.5:1, brand/gold/danger text >= 4.5:1 on their surfaces.
 * State colors are shared everywhere: completed = primary, missed = danger, pending = textMuted/track.
 */
export const palettes: Record<ThemeScheme, Palette> = {
  light: {
    primary: "#0B7358",
    primaryPressed: "#085A45",
    onPrimary: "#FFFFFF",
    primarySoft: "#E2F1EA",
    gold: "#826112",
    goldSoft: "#F5ECD3",
    background: "#F5F4EE",
    surface: "#FFFFFF",
    surfaceAlt: "#EEECE4",
    surfaceRaised: "#FFFFFF",
    text: "#0E1A16",
    textMuted: "#53625B",
    border: "#E3E0D5",
    track: "#E6E3D8",
    danger: "#B73636",
    dangerSoft: "#FAE7E6",
    success: "#0B7358",
    overlay: "rgba(10,20,16,0.45)",
  },
  dark: {
    primary: "#34C596",
    primaryPressed: "#2BA67E",
    onPrimary: "#04140D",
    primarySoft: "#0E2B22",
    gold: "#DDBB6A",
    goldSoft: "#2B2512",
    background: "#070B0A",
    surface: "#101815",
    surfaceAlt: "#17211D",
    surfaceRaised: "#1D2924",
    text: "#F2F7F4",
    textMuted: "#A3B4AC",
    border: "#2A3A34",
    track: "#22312B",
    danger: "#F28B8B",
    dangerSoft: "#341A1B",
    success: "#34C596",
    overlay: "rgba(0,0,0,0.7)",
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

/** Light mode uses soft shadows for depth; dark mode relies on lighter surface layers (shadows are invisible on near-black). */
export function getShadows(scheme: ThemeScheme) {
  if (scheme === "dark") return { card: {} as ViewStyle, raised: { elevation: 0 } as ViewStyle, button: {} as ViewStyle };
  return {
    card: Platform.select<ViewStyle>({
      ios: { shadowColor: "#0A1410", shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
      default: { elevation: 1 },
    })!,
    raised: Platform.select<ViewStyle>({
      ios: { shadowColor: "#0A1410", shadowOpacity: 0.12, shadowRadius: 22, shadowOffset: { width: 0, height: 10 } },
      default: { elevation: 5 },
    })!,
    button: Platform.select<ViewStyle>({
      ios: { shadowColor: "#0B7358", shadowOpacity: 0.28, shadowRadius: 10, shadowOffset: { width: 0, height: 5 } },
      default: { elevation: 3 },
    })!,
  };
}

/** @deprecated use getShadows(scheme); kept for existing imports. */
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

/** Shared motion timing so every animation in the app feels related. */
export const motion = { fast: 120, base: 220, slow: 420, ring: 520 } as const;
