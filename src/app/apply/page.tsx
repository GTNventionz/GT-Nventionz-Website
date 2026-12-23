import type { Metadata } from "next";
import { CopyButton } from "@/components/shared/copy-button";
import { EditorialPage, EditorialSection } from "@/components/shared/editorial-page";
import { Button } from "@/components/ui/button";
import { audiences } from "@/content/audiences";
import { applicationsEmail } from "@/content/site";
import { isAudiencePath } from "@/lib/audience";

const questions = [
  "What would you like to build or fix?",
  "Who is it for?",
  "What gets in their way today?",
];

// The email they fill in. It speaks in their voice, not ours.
const lines = ["Hello GT Nventionz,", "", ...questions.flatMap((question) => [question, "", ""]), "My name:", ""];

const subjects = { founder: "A new idea", business: "A problem to solve" };

function buildDraftHref(subject: string) {
  // The mailto standard asks for \r\n.
  return `mailto:${applicationsEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\r\n"))}`;
}

export const metadata: Metadata = {
  title: "Start a project | GT Nventionz",
  description:
    "Tell us about your idea or your business. It’s three short questions, by email.",
};

export default async function ApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ audience?: string | string[] }>;
}) {
  const { audience: asked } = await searchParams;
  const audience = isAudiencePath(asked) ? asked : null;

  return (
    <EditorialPage
      eyebrow="Start a project"
      // In the words of the path they took, so they know they’re in the right place.
      title={audience ? audiences[audience].apply : "Tell us about your project"}
      introduction="Answer three short questions by email. Rough notes are fine, and you don’t need a plan."
    >
      <EditorialSection title="The three questions">
        <ol className="grid list-decimal gap-3 ps-5">
          {questions.map((question) => (
            <li key={question}>{question}</li>
          ))}
        </ol>
      </EditorialSection>

      <EditorialSection title="Send your answers">
        <p>
          The email opens with the questions already in it. Nothing is sent until you press send.
        </p>
        <p>
          If no email opens, copy the questions and send your answers to{" "}
          <strong className="font-medium text-foreground [overflow-wrap:anywhere]">
            {applicationsEmail}
          </strong>
          .
        </p>
        <div className="flex flex-col gap-3 min-[450px]:flex-row min-[450px]:flex-wrap min-[450px]:items-center min-[450px]:gap-4">
          <Button asChild size="xl" className="min-h-11 w-full min-[450px]:w-auto min-[450px]:px-7" pill>
            <a href={buildDraftHref(audience ? subjects[audience] : "A new project")}>Open the email</a>
          </Button>
          <CopyButton text={[`To: ${applicationsEmail}`, "", ...lines].join("\n")}>Copy the questions</CopyButton>
        </div>
        <p>We can’t take on every project, so tell us enough to see if we’re a good fit.</p>
      </EditorialSection>
    </EditorialPage>
  );
}
