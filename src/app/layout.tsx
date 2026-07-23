import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { SiteShell } from "@/components/layout/site-shell";
import { resolveTheme, THEME_COOKIE } from "@/lib/theme";
import { bricolageGrotesque, instrumentSans } from "./fonts";
import "./globals.css";

const brandIcon =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23071B33'/%3E%3Cpath d='M28 19a13 13 0 1 0 0 26 13 13 0 0 0 10-4v-9H28' fill='none' stroke='%23EDF7FF' stroke-width='5' stroke-linecap='round' stroke-linejoin='round'/%3E%3Cpath d='M36 18h18M45 18v29' fill='none' stroke='%232E73FF' stroke-width='5' stroke-linecap='round'/%3E%3C/svg%3E";

export const metadata: Metadata = {
  title: "GT Nventionz",
  description: "Turn ambitious ideas into meaningful digital reality.",
  icons: {
    icon: [{ url: brandIcon, type: "image/svg+xml" }],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const cookieStore = await cookies();
  const theme = resolveTheme(cookieStore.get(THEME_COOKIE)?.value);

  return (
    <html
      lang="en"
      data-theme={theme}
      className={`${bricolageGrotesque.variable} ${instrumentSans.variable} ${
        theme === "dark" ? "dark" : ""
      }`}
      suppressHydrationWarning
    >
      <body>
        <SiteShell initialTheme={theme}>{children}</SiteShell>
      </body>
    </html>
  );
}
