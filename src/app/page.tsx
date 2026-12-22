import type { Metadata } from "next";
import { cookies } from "next/headers";
import { HomepageSections } from "@/components/home/homepage-sections";
import { brand } from "@/content/brand";
import { INTRO_COOKIE, introSeen } from "@/lib/intro";

export const metadata: Metadata = {
  title: "GT Nventionz",
  description: brand.purpose,
};

export default async function HomePage() {
  const cookieStore = await cookies();
  return <HomepageSections introSeen={introSeen(cookieStore.get(INTRO_COOKIE)?.value)} />;
}
