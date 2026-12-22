export const THEME_COOKIE = "gt-theme" as const;
export const THEMES = ["light", "dark"] as const;

export type Theme = (typeof THEMES)[number];

export function resolveTheme(value: string | undefined): Theme {
  return value === "light" ? "light" : "dark";
}
