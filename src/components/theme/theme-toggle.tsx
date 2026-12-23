"use client";

import { useState } from "react";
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
    ? "light mode"
    : "dark mode";

  function applyTheme() {
    document.documentElement.dataset.theme = nextTheme;
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${THEME_COOKIE}=${nextTheme}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure}`;
    setTheme(nextTheme);
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="xl"
      data-testid="theme-toggle"
      aria-label={`Switch to ${nextThemeName}`}
      aria-pressed={isDark}
      onClick={applyTheme}
      className="min-h-11 min-w-11 rounded-full border-transparent bg-transparent px-0 text-muted-foreground shadow-none hover:bg-transparent hover:text-foreground min-[360px]:px-4 dark:bg-transparent dark:hover:bg-transparent"
    >
      {isDark ? (
        <Sun aria-hidden="true" size={16} className="lg:hidden" />
      ) : (
        <Moon aria-hidden="true" size={16} className="lg:hidden" />
      )}
      <span className="hidden min-[22.5rem]:inline">
        {isDark ? "Light" : "Dark"}
      </span>
    </Button>
  );
}
