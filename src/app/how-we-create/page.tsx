import type { Metadata } from "next";
import {
  EditorialPage,
  EditorialSection,
} from "@/components/shared/editorial-page";
import { creationProcess } from "@/content/process";

export const metadata: Metadata = {
  title: "How We Create | GT Nventionz",
  description:
    "Five-stage creation process, collaboration model, deliverables, and expectations.",
};

export default function HowWeCreatePage() {
  return (
    <EditorialPage title="How We Create">
      {creationProcess.map((stage) => (
        <EditorialSection
          key={stage.id}
          title={`${stage.index} · ${stage.title}`}
        >
          <p>{stage.description}</p>
          {stage.output ? (
            <p data-process-output className="font-medium text-foreground">
              {stage.output}
            </p>
          ) : null}
        </EditorialSection>
      ))}
    </EditorialPage>
  );
}
