import type { Metadata } from "next";
import { AudienceApplyLink } from "@/components/audience/audience-apply-link";
import { EditorialPage, EditorialSection } from "@/components/shared/editorial-page";
import { audiences } from "@/content/audiences";

const content = audiences.founder;

export const metadata: Metadata = {
  title: "For ideas | GT Nventionz",
  description: `${content.headline} ${content.message}`,
};

export default function ForFoundersPage() {
  return (
    <EditorialPage
      eyebrow="For ideas"
      title={content.page.title}
      introduction={content.page.introduction}
    >
      <div>
        {content.questions.map(([question, answer]) => (
          <EditorialSection key={question} title={question}>
            <p>{answer}</p>
          </EditorialSection>
        ))}
      </div>
      <AudienceApplyLink
        audience="founder"
        className="min-h-11 w-fit"
        size="xl"
        pill
      >
        {content.apply}
      </AudienceApplyLink>
    </EditorialPage>
  );
}
