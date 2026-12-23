import type { Metadata } from "next";
import { HomepageSections } from "@/components/home/homepage-sections";
import { whatWeDo } from "@/content/site";

export const metadata: Metadata = {
  title: "GT Nventionz | Websites and apps, designed and built",
  description: whatWeDo,
};

export default function HomePage() {
  return <HomepageSections />;
}
