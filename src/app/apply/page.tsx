import type { Metadata } from "next";
import Link from "next/link";
import { EditorialPage, EditorialSection } from "@/components/shared/editorial-page";
import { Button } from "@/components/ui/button";
import { audiences } from "@/content/audiences";
import { isAudiencePath, type AudiencePath } from "@/lib/audience";

const defaultCopy = {
  introduction:
    "Use this page to begin a focused application. There is no backend intake yet, so this route prepares a clean application draft you can send through your preferred email client.",
  prompt:
    "Please tell us: what outcome you want, current stage, constraints, and what support you need first.",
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

function buildDraftBody(audience: AudiencePath | null) {
  const label = audience ? audiences[audience].label : "I have an idea or a business need";
  const prompt = audience ? audienceCopy[audience].prompt : defaultCopy.prompt;

  return [
    "Hello GT Nventionz,",
    "",
    `Audience: ${label}`,
    `Project intent: ${prompt}`,
    "",
    "Additional notes:",
    "- Primary goal:",
    "- Budget range (optional):",
    "- Team size / collaborators:",
    "- Timeline and constraints:",
    "- Current tools and systems:",
    "",
    "Thank you.",
  ].join("\r\n"); // what the mailto standard asks for
}

function buildDraftHref(audience: AudiencePath | null) {
  const subject = audience
    ? `Application for ${audiences[audience].label}`
    : "Application for GT Nventionz";
  const body = buildDraftBody(audience);

  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    body,
  )}`;
}

export const metadata: Metadata = {
  title: "Apply | GT Nventionz",
  description:
    "Start a selective GT Nventionz application with an audience-aware draft and clear next steps.",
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
          Your application is not yet connected to a live backend. Use this draft to
          begin the process transparently via email or manually copy it into your
          preferred channel.
        </p>
        <div className="mt-6 flex flex-col gap-3 min-[450px]:flex-row min-[450px]:flex-wrap min-[450px]:items-center min-[450px]:gap-4">
          <Button asChild size="xl" className="min-h-11 w-full min-[450px]:w-auto min-[450px]:px-7" pill>
            <Link href={buildDraftHref(audience)}>Open email draft</Link>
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
        <p className="mt-4 max-w-3xl text-sm text-muted-foreground">
          The query value remains respected on this page, so links that include{" "}
          <code className="whitespace-nowrap">?audience=founder</code> or{" "}
          <code className="whitespace-nowrap">?audience=business</code>{" "}
          continue to surface relevant context.
        </p>
      </EditorialSection>
    </EditorialPage>
  );
}
