import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditorialPage } from "@/components/shared/editorial-page";
import {
  canPublishPossibilities,
  isPublishablePossibility,
  possibilitySignals,
  type PossibilitySignal,
} from "@/content/possibilities";

export const metadata: Metadata = {
  title: "Possibilities | GT Nventionz",
  description:
    "Curated, honestly labelled concepts, prototypes, work in development, and future verified client work.",
};

export function PossibilitiesView({
  signals,
}: {
  signals: readonly PossibilitySignal[];
}) {
  return (
    <EditorialPage title="Possibilities">
      <div className="grid gap-5 md:grid-cols-2">
        {signals.map((signal) => (
          <article
            key={signal.slug}
            className="rounded-3xl border border-border bg-surface p-7"
          >
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
              {signal.status}
            </p>
            <h2 className="mt-4 text-3xl font-medium">{signal.title}</h2>
            <p className="mt-4 text-muted-foreground">{signal.summary}</p>
            <p className="mt-6 text-sm">{signal.relationship}</p>
          </article>
        ))}
      </div>
    </EditorialPage>
  );
}

export default function PossibilitiesPage() {
  if (!canPublishPossibilities()) {
    notFound();
  }

  return (
    <PossibilitiesView
      signals={possibilitySignals.filter(isPublishablePossibility)}
    />
  );
}
