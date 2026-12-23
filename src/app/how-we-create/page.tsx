import type { Metadata } from "next";
import { AudienceApplyLink } from "@/components/audience/audience-apply-link";
import {
  EditorialPage,
  EditorialSection,
} from "@/components/shared/editorial-page";
import { creationProcess, plainSteps } from "@/content/process";

export const metadata: Metadata = {
  title: "How it works | GT Nventionz",
  description:
    "The five steps, from your first message to launch, and what you do at each one.",
};

export default function HowWeCreatePage() {
  return (
    <EditorialPage title="How it works">
      {creationProcess.map((stage) => (
        <EditorialSection
          key={stage.id}
          title={`${stage.index} · ${stage.title}`}
        >
          <p>{plainSteps[stage.id] ?? stage.description}</p>
          {stage.output ? (
            <p data-process-output className="font-medium text-foreground">
              {stage.output}
            </p>
          ) : null}
        </EditorialSection>
      ))}
      <AudienceApplyLink className="min-h-11 w-fit" size="xl" pill>
        Start a project
      </AudienceApplyLink>
    </EditorialPage>
  );
}
