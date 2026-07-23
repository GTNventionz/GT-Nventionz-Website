import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found | GT Nventionz",
  description:
    "Preserves the brand experience while returning visitors to useful routes.",
};

export default function NotFound() {
  return (
    <article className="mx-auto flex min-h-[70vh] max-w-[90rem] flex-col justify-center px-5 py-20 md:px-8">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
        404
      </p>
      <h1 className="mt-5 max-w-4xl text-5xl font-medium sm:text-7xl">
        Page not found
      </h1>
      <Button asChild size="xl" pill className="mt-9 min-h-11 w-fit">
        <Link href="/">Return home</Link>
      </Button>
    </article>
  );
}
