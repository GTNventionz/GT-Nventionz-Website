import type { Metadata } from "next";
import { AudienceApplyLink } from "@/components/audience/audience-apply-link";
import { EditorialPage } from "@/components/shared/editorial-page";
import { audiences } from "@/content/audiences";

const content = audiences.business;

export const metadata: Metadata = {
  title: "For businesses | GT Nventionz",
  description: `${content.headline} ${content.message}`,
};

export default function ForBusinessesPage() {
  return (
    <EditorialPage
      eyebrow="For businesses"
      title={content.page.title}
      introduction={content.page.introduction}
    >
      <ul className="grid max-w-3xl list-disc gap-3 ps-5 text-base leading-7 text-muted-foreground">
        {content.examples.map((example) => (
          <li key={example}>{example}</li>
        ))}
      </ul>
      <p className="max-w-3xl text-base leading-7 text-muted-foreground">
        You don’t have to change everything. Together, we pick one problem to solve first.
      </p>
      <AudienceApplyLink
        audience="business"
        className="min-h-11 w-fit"
        size="xl"
        pill
      >
        {content.apply}
      </AudienceApplyLink>
    </EditorialPage>
  );
}
