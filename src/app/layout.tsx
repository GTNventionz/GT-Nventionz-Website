import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { SiteShell } from "@/components/layout/site-shell";
import { resolveTheme, THEME_COOKIE } from "@/lib/theme";
import { bricolageGrotesque, instrumentSans } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "GT Nventionz",
  description: "Turn ambitious ideas into meaningful digital reality.",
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
