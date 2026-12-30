import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = {
  inline: 4,
  stack: 8,
  item: 12,
  inset: 16,
  margin: 20,
  group: 32,
  pause: 48,
  hero: 96,
} as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#111018",
    foreground: "#f4f1ea",
    card: "#1b1726",
    cardForeground: "#f4f1ea",
    primary: "#e8c45c",
    primaryForeground: "#111018",
    secondary: "#252033",
    secondaryForeground: "#f4f1ea",
    muted: "#252033",
    mutedForeground: "#b0acc4",
    destructive: "#ff6961",
    destructiveForeground: "#111018",
    border: "#332d46",
    input: "#252033",
    // The second opening page is painted plaster: its ground and the ink that reads on it (style values only).
    parchment: "#fcdcae",
    parchmentInk: "#3a2413",
    plaster: "#ea9531",
  },
  dark: {
    background: "#111018",
    foreground: "#f4f1ea",
    card: "#1b1726",
    cardForeground: "#f4f1ea",
    primary: "#e8c45c",
    primaryForeground: "#111018",
    secondary: "#252033",
    secondaryForeground: "#f4f1ea",
    muted: "#252033",
    mutedForeground: "#b0acc4",
    destructive: "#ff6961",
    destructiveForeground: "#111018",
    border: "#332d46",
    input: "#252033",
    // The second opening page is painted plaster: its ground and the ink that reads on it (style values only).
    parchment: "#fcdcae",
    parchmentInk: "#3a2413",
    plaster: "#ea9531",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  // City Ministers is a cathedral at night in both appearances (app.json pins "dark").
  useColorScheme();
  return "dark";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
