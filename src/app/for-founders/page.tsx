import type { Metadata } from "next";
import { AudienceApplyLink } from "@/components/audience/audience-apply-link";
import { EditorialPage } from "@/components/shared/editorial-page";
import { audiences } from "@/content/audiences";

const content = audiences.founder;

export const metadata: Metadata = {
  title: "For Founders | GT Nventionz",
  description: content.message,
};

export default function ForFoundersPage() {
  return (
    <EditorialPage
      eyebrow={content.eyebrow}
      title={content.headline}
      introduction={content.message}
    >
      <ul className="grid max-w-3xl list-disc gap-3 ps-5 text-base leading-7 text-muted-foreground">
        {content.needs.map((need) => (
          <li key={need}>{need}</li>
        ))}
      </ul>
      <AudienceApplyLink
        audience="founder"
        className="min-h-11 w-fit"
        size="xl"
        pill
      >
        Apply to build with us
      </AudienceApplyLink>
    </EditorialPage>
  );
}
