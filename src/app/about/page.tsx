import type { Metadata } from "next";
import Image from "next/image";
import {
  EditorialPage,
  EditorialSection,
} from "@/components/shared/editorial-page";
import { brand } from "@/content/brand";
import { founder } from "@/content/founder";
import { whatWeDo } from "@/content/site";

export const metadata: Metadata = {
  title: "About GT Nventionz",
  description: whatWeDo,
};

export default function AboutPage() {
  return (
    <EditorialPage title="About GT Nventionz" introduction={whatWeDo}>
      <EditorialSection title="Why we do it">
        <p>{brand.purpose}</p>
      </EditorialSection>
      <EditorialSection title={`${founder.name}, ${founder.role}`}>
        <p>{founder.conviction}</p>
        <p>{founder.directResponsibility}</p>
        <p>{founder.projectSelectivity}</p>
        {founder.collaboratorSelection ? (
          <p data-founder-collaborator>{founder.collaboratorSelection}</p>
        ) : null}
        {founder.portrait ? (
          <div
            data-founder-portrait
            className="relative aspect-[4/5] max-w-md overflow-hidden rounded-3xl"
          >
            <Image
              src={founder.portrait}
              alt={founder.name}
              fill
              sizes="(min-width: 768px) 28rem, 100vw"
              className="object-cover"
            />
          </div>
        ) : null}
      </EditorialSection>
    </EditorialPage>
  );
}
