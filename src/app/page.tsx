import type { Metadata } from "next";
import { brand } from "@/content/brand";

export const metadata: Metadata = {
  title: "GT Nventionz",
  description: brand.purpose,
};

export default function HomePage() {
  return (
    <section>
      <h1>The future needs creators.</h1>
    </section>
  );
}
