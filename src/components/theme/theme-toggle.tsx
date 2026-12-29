"use client";

import { useState } from "react";
import type { MouseEvent } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { THEME_COOKIE, type Theme } from "@/lib/theme";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

interface ThemeToggleProps {
  initialTheme: Theme;
}

export function ThemeToggle({ initialTheme }: ThemeToggleProps) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const isDark = theme === "dark";
  const nextTheme: Theme = isDark ? "light" : "dark";
  const nextThemeName = isDark
    ? "Porcelain Cobalt light mode"
    : "Midnight Cobalt dark mode";

  function applyTheme() {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.documentElement.dataset.theme = nextTheme;
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    document.cookie = `${THEME_COOKIE}=${nextTheme}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure}`;
    setTheme(nextTheme);
  }

  function applyThemeWithReveal(event: MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const supportsViewTransition =
      typeof document.startViewTransition === "function";
    const shouldReduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches;
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    document.documentElement.style.setProperty("--theme-transition-x", `${x}px`);
    document.documentElement.style.setProperty("--theme-transition-y", `${y}px`);

    if (!supportsViewTransition || shouldReduceMotion) {
      applyTheme();
      return;
    }

    document.startViewTransition(() => {
      applyTheme();
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="xl"
      data-testid="theme-toggle"
      aria-label={`Switch to ${nextThemeName}`}
      aria-pressed={isDark}
      onClick={applyThemeWithReveal}
      className="min-h-11 min-w-11 rounded-full bg-surface px-0 text-foreground hover:bg-surface-alt min-[360px]:px-4"
    >
      {isDark ? (
        <Sun aria-hidden="true" size={16} />
      ) : (
        <Moon aria-hidden="true" size={16} />
      )}
      <span className="hidden min-[360px]:inline">
        {isDark ? "Light" : "Dark"}
      </span>
    </Button>
  );
}
