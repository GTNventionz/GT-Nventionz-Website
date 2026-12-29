import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { SiteShell } from "@/components/layout/site-shell";
import { resolveTheme, THEME_COOKIE } from "@/lib/theme";
import { whatWeDo } from "@/content/site";
import { cabin, inter } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "GT Nventionz",
  description: whatWeDo,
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
      className={`${cabin.variable} ${inter.variable} ${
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
