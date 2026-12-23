import type { Metadata } from "next";
import Link from "next/link";
import { EditorialPage, EditorialSection } from "@/components/shared/editorial-page";
import { Button } from "@/components/ui/button";
import { audiences } from "@/content/audiences";
import { applicationsEmail } from "@/content/site";
import { isAudiencePath, type AudiencePath } from "@/lib/audience";

const defaultCopy = {
  introduction:
    "Tell us about your idea or your business. We’ll start with what you want to change and what you need first.",
  prompt:
    "Share the outcome you want, where things are now, your constraints, and what support you need first.",
  bulletPoint: "Tell us the goal you are trying to move forward.",
};

const audienceCopy: Record<AudiencePath, typeof defaultCopy> = {
  founder: {
    introduction:
      "Thanks for coming as a founder. If your idea has potential and direction, tell us where you are right now and what help you need.",
    prompt:
      "Share your concept, problem, target users, timeline, and what you have already validated.",
    bulletPoint: "Tell us the problem your idea solves and the earliest useful outcome.",
  },
  business: {
    introduction:
      "Thanks for coming as a business partner. Tell us the systems, teams, and goals you want improved and the outcome you need delivered.",
    prompt:
      "Share business context, audience, current process pain points, and launch priorities.",
    bulletPoint:
      "Tell us where your operations or digital flow breaks and where we should focus first.",
  },
};

// An email the applicant fills in. It speaks in their voice, not ours.
function buildDraftHref(audience: AudiencePath | null) {
  const subject = audience
    ? `Application from a ${audience}`
    : "Application to GT Nventionz";
  const body = [
    "Hello GT Nventionz,",
    "",
    ...(audience ? [`${audiences[audience].label}.`, ""] : []),
    "What I want to build or improve:",
    "",
    "Where it is now:",
    "",
    "Timeline and constraints:",
    "",
    "Team size and collaborators:",
    "",
    "Tools and systems we use now:",
    "",
    "Budget range (optional):",
    "",
    "Thank you.",
  ].join("\r\n"); // what the mailto standard asks for

  return `mailto:${applicationsEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const metadata: Metadata = {
  title: "Apply | GT Nventionz",
  description:
    "Tell GT Nventionz about your idea or your business, and apply to build with us by email.",
};

export default async function ApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ audience?: string | string[] }>;
}) {
  const { audience: asked } = await searchParams;
  const audience = isAudiencePath(asked) ? asked : null;
  const copy = audience ? audienceCopy[audience] : defaultCopy;

  return (
    <EditorialPage
      eyebrow="Apply"
      title="Apply with GT Nventionz"
      introduction={copy.introduction}
    >
      <EditorialSection title="How to start">
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          {copy.prompt}
        </p>
        <ul className="mt-5 grid max-w-3xl list-disc gap-3 ps-5 text-base leading-7 text-muted-foreground">
          <li>{copy.bulletPoint}</li>
          <li>Share the one most important constraint you want solved first.</li>
          <li>State what support format works best for your pace.</li>
        </ul>
      </EditorialSection>

      <EditorialSection title="Immediate next step">
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          Applications come to us by email. Open the draft, fill it in and send it.
          If it doesn’t open, write to{" "}
          <strong className="font-medium text-foreground [overflow-wrap:anywhere]">
            {applicationsEmail}
          </strong>
          .
        </p>
        <div className="mt-6 flex flex-col gap-3 min-[450px]:flex-row min-[450px]:flex-wrap min-[450px]:items-center min-[450px]:gap-4">
          <Button asChild size="xl" className="min-h-11 w-full min-[450px]:w-auto min-[450px]:px-7" pill>
            <a href={buildDraftHref(audience)}>Open email draft</a>
          </Button>
          <Button
            asChild
            size="xl"
            variant="outline"
            className="min-h-11 w-full min-[450px]:w-auto min-[450px]:px-7"
            pill
          >
            <Link href="/">Return home</Link>
          </Button>
        </div>
      </EditorialSection>
    </EditorialPage>
  );
}
