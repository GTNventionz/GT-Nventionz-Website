import type { Metadata } from "next";
import { HomepageSections } from "@/components/home/homepage-sections";
import { brand } from "@/content/brand";

export const metadata: Metadata = {
  title: "GT Nventionz",
  description: brand.purpose,
};

export default function HomePage() {
  return <HomepageSections />;
}
