import { ArrowUpRight } from "lucide-react";
import { AudienceApplyLink } from "@/components/audience/audience-apply-link";
import { AudienceGateway } from "@/components/audience/audience-gateway";
import { AudiencePathLink } from "@/components/audience/audience-path-link";
import { Button } from "@/components/ui/button";
import { audiences } from "@/content/audiences";
import { brand } from "@/content/brand";
import { founder } from "@/content/founder";
import { outcomes } from "@/content/outcomes";
import {
  isPublishablePossibility,
  possibilitySignals,
  type PossibilitySignal,
} from "@/content/possibilities";
import { creationProcess } from "@/content/process";

const sectionFrame =
  "mx-auto w-full max-w-[90rem] px-5 md:px-8 xl:px-10";
const section = `${sectionFrame} py-20 md:py-28`;
const heroFrame =
  "mx-auto w-full max-w-[90rem] px-3 min-[360px]:px-5 md:px-8 xl:px-10";
const sectionHeading =
  "max-w-5xl [overflow-wrap:anywhere] text-4xl font-medium leading-[1.02] tracking-[-0.035em] max-[359px]:text-3xl sm:text-6xl";
const coordinate =
  "font-mono text-xs font-medium uppercase tracking-[0.2em] text-primary";

function ArrowIcon() {
  return <ArrowUpRight aria-hidden="true" size={18} strokeWidth={1.75} />;
}

export function StaticPossibilityField() {
  return (
    <svg
      data-testid="possibility-field"
      data-motion="static"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 640 560"
      className="aspect-[8/7] w-full text-ion"
    >
      <rect
        x="1"
        y="1"
        width="638"
        height="558"
        rx="42"
        className="fill-surface stroke-border"
      />

      <g className="fill-none stroke-foreground opacity-10">
        <path d="M80 120H560" />
        <path d="M80 280H560" />
        <path d="M80 440H560" />
        <path d="M160 72V488" />
        <path d="M320 72V488" />
        <path d="M480 72V488" />
      </g>

      <g
        data-field-connection
        className="fill-none stroke-current opacity-65"
        strokeWidth="2"
      >
        <path d="M116 280C164 280 178 214 226 214" />
        <path d="M116 280C164 280 178 346 226 346" />
        <path d="M226 214L320 164L414 214" />
        <path d="M226 346L320 396L414 346" />
        <path d="M226 214L226 346" />
        <path d="M320 164V396" />
        <path d="M414 214V346" />
      </g>

      <g className="fill-none stroke-foreground" strokeWidth="2.5">
        <path
          data-field-direction
          d="M414 214C470 214 488 158 548 158"
        />
        <path
          data-field-direction
          d="M414 346C470 346 488 402 548 402"
        />
      </g>

      <g className="fill-surface-alt stroke-foreground" strokeWidth="2">
        <path d="M226 214L320 164L414 214L414 346L320 396L226 346Z" />
        <path d="M226 214L320 280L414 214" />
        <path d="M226 346L320 280L414 346" />
      </g>

      <g className="fill-background stroke-current" strokeWidth="3">
        <circle data-field-node cx="226" cy="214" r="10" />
        <circle data-field-node cx="226" cy="346" r="10" />
        <circle data-field-node cx="320" cy="164" r="10" />
        <circle data-field-node cx="320" cy="280" r="12" />
        <circle data-field-node cx="320" cy="396" r="10" />
        <circle data-field-node cx="414" cy="214" r="10" />
        <circle data-field-node cx="414" cy="346" r="10" />
        <circle data-field-node cx="548" cy="158" r="11" />
        <circle data-field-node cx="548" cy="402" r="11" />
      </g>

      <g data-field-seed>
        <circle cx="116" cy="280" r="26" className="fill-ion opacity-15" />
        <circle cx="116" cy="280" r="8" className="fill-ion" />
      </g>
    </svg>
  );
}

export function HomeHero() {
  return (
    <section
      data-testid="home-hero"
      className={`${heroFrame} grid min-h-[calc(100svh-5rem)] grid-cols-1 content-center items-center gap-8 py-4 min-[360px]:gap-12 min-[360px]:py-10 md:gap-16 md:py-12 xl:grid-cols-[minmax(0,1.08fr)_minmax(24rem,.92fr)] xl:gap-8 xl:py-16 [@media(max-height:32rem)]:py-1!`}
    >
      <div className="relative z-10 min-w-0 max-w-5xl">
        <p
          className={`${coordinate} max-[359px]:whitespace-nowrap max-[359px]:text-[10px] max-[359px]:tracking-[0.08em]`}
        >
          {brand.motto}
        </p>
        <h1 className="mt-3 min-w-0 max-w-[9ch] break-words text-[clamp(2rem,14vw,5.75rem)] font-medium leading-[0.92] tracking-[-0.055em] min-[360px]:mt-5 min-[360px]:leading-[0.88] min-[360px]:tracking-[-0.065em] xl:text-[clamp(6.5rem,8vw,8.5rem)] [@media(max-height:32rem)]:mt-1! [@media(max-height:32rem)]:text-[clamp(2rem,8vw,3.25rem)]! [@media(max-height:32rem)]:leading-[0.88]!">
          The future needs creators.
        </h1>
        <p className="mt-4 max-w-2xl text-[clamp(1rem,4vw,1.25rem)] leading-[1.55] text-muted-foreground min-[360px]:mt-6 md:mt-8 [@media(max-height:32rem)]:mt-2! [@media(max-height:32rem)]:leading-[1.4]!">
          GT Nventionz awakens people to what is possible and helps them turn
          ambitious ideas into meaningful digital reality.
        </p>
        <div
          data-testid="hero-actions"
          className="mt-5 flex min-w-0 max-w-full flex-col gap-3 min-[360px]:mt-8 sm:flex-row md:mt-10 [@media(max-height:32rem)]:mt-2!"
        >
          <Button
            asChild
            size="xl"
            pill
            className="h-auto! min-h-12 w-full min-w-0 max-w-full justify-between whitespace-normal! px-4 py-3 text-left leading-5 focus-visible:opacity-100 max-[359px]:gap-1 max-[359px]:px-3 sm:w-auto sm:justify-center sm:px-6 sm:text-center"
          >
            <AudiencePathLink
              audience="founder"
              href="/for-founders"
              data-testid="hero-founder-path"
            >
              {audiences.founder.label}
              <ArrowIcon />
            </AudiencePathLink>
          </Button>
          <Button
            asChild
            size="xl"
            pill
            variant="outline"
            className="h-auto! min-h-12 w-full min-w-0 max-w-full justify-between whitespace-normal! bg-surface px-4 py-3 text-left leading-5 hover:bg-surface-alt focus-visible:opacity-100 max-[359px]:gap-1 max-[359px]:px-3 sm:w-auto sm:justify-center sm:px-6 sm:text-center"
          >
            <AudiencePathLink
              audience="business"
              href="/for-businesses"
              data-testid="hero-business-path"
            >
              {audiences.business.label}
              <ArrowIcon />
            </AudiencePathLink>
          </Button>
        </div>
      </div>

      <div className="mx-auto w-full min-w-0 max-w-[38rem] xl:justify-self-end">
        <StaticPossibilityField />
      </div>
    </section>
  );
}

export function ImaginationGap() {
  return (
    <section
      data-testid="imagination-gap"
      className="border-y border-border bg-surface"
    >
      <div className={`${section} grid gap-8 md:grid-cols-[minmax(0,.6fr)_minmax(0,1.4fr)] md:gap-12`}>
        <h2 className={sectionHeading}>The Imagination Gap</h2>
        <div className="min-w-0 max-w-3xl [overflow-wrap:anywhere] md:pt-2">
          <p className="text-2xl font-medium leading-[1.25] tracking-[-0.025em] sm:text-4xl">
            Technological capability is advancing faster than many people’s
            awareness of what they can create.
          </p>
          <p className="mt-8 max-w-2xl text-lg leading-8 text-muted-foreground">
            {brand.philosophy}
          </p>
        </div>
      </div>
    </section>
  );
}

export function AudienceGatewaySection() {
  return (
    <section data-testid="audience-gateway-section" className={section}>
      <div className="mb-10 flex items-end justify-between gap-6 md:mb-14">
        <h2 className={sectionHeading}>Choose Your Path</h2>
        <span aria-hidden="true" className={`${coordinate} hidden md:block`}>
          01 / 02
        </span>
      </div>
      <AudienceGateway />
    </section>
  );
}

export function OutcomeSystems() {
  return (
    <section
      data-testid="outcome-systems"
      className="border-y border-border bg-surface-alt"
    >
      <div className={section}>
        <h2 className={sectionHeading}>What We Help Create</h2>
        <div className="mt-12 grid border-t border-foreground/25 md:mt-16 md:grid-cols-3">
          {outcomes.map((outcome) => (
            <article
              key={outcome.id}
              className="group border-b border-foreground/25 py-8 md:min-h-80 md:border-r md:px-8 md:py-10 md:first:ps-0 md:last:border-r-0 md:last:pe-0"
            >
              <p className="font-mono text-xs font-medium text-foreground">
                {outcome.index}
              </p>
              <h3 className="mt-12 max-w-xs text-3xl font-medium leading-tight tracking-[-0.03em]">
                {outcome.title}
              </h3>
              <p className="mt-5 max-w-sm leading-7 text-muted-foreground">
                {outcome.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CreationProcess() {
  return (
    <section data-testid="creation-process" className={section}>
      <h2 className={sectionHeading}>The Creation Process</h2>
      <ol className="mt-12 grid border-l border-t border-border md:mt-16 md:grid-cols-2 xl:grid-cols-5">
        {creationProcess.map((stage) => (
          <li
            key={stage.id}
            className="relative min-h-72 border-b border-r border-border bg-surface p-6 md:p-7 md:last:col-span-2 xl:last:col-span-1"
          >
            <p className={coordinate}>{stage.index}</p>
            <h3 className="mt-10 [overflow-wrap:anywhere] text-3xl font-medium tracking-[-0.03em]">
              {stage.title}
            </h3>
            <p className="mt-5 text-sm leading-6 text-muted-foreground">
              {stage.description}
            </p>
            {stage.output ? (
              <p data-process-output className="mt-6 text-sm font-medium">
                {stage.output}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function TrustAndPossibility({
  signals = possibilitySignals,
}: {
  signals?: readonly PossibilitySignal[];
}) {
  const signal = signals.find(
    (entry) =>
      entry.status === "Studio Concept" &&
      isPublishablePossibility(entry),
  );

  return (
    <div
      className={`${section} grid gap-5 ${
        signal ? "lg:grid-cols-[1.1fr_.9fr]" : ""
      }`}
    >
      <section
        data-testid="founder-accountability"
        className="relative min-w-0 overflow-hidden border border-border bg-surface px-7 py-10 md:px-12 md:py-14"
      >
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-1 bg-ion"
        />
        <h2 className={sectionHeading}>Founder accountability</h2>
        <div className="mt-12 grid min-w-0 gap-8 md:grid-cols-[minmax(12rem,.55fr)_minmax(0,1fr)]">
          <div data-testid="founder-identity" className="min-w-0">
            <p className="[overflow-wrap:anywhere] text-4xl font-medium tracking-[-0.04em] max-[359px]:text-2xl">
              {founder.name}
            </p>
            <p className="mt-2 text-muted-foreground">{founder.role}</p>
          </div>
          <div className="max-w-2xl">
            <p className="text-xl leading-8">{founder.conviction}</p>
            <p className="mt-7 text-sm leading-6 text-muted-foreground">
              {founder.directResponsibility}
            </p>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              {founder.projectSelectivity}
            </p>
          </div>
        </div>
      </section>

      {signal ? (
        <section
          data-testid="possibility-signal"
          className="border border-border bg-surface-alt px-7 py-10 text-foreground md:px-12 md:py-14"
        >
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-foreground">
            {signal.status}
          </p>
          <h2 className="mt-8 text-4xl font-medium leading-tight tracking-[-0.04em]">
            {signal.title}
          </h2>
          <p className="mt-8 max-w-xl text-lg leading-8">{signal.summary}</p>
          <p className="mt-8 text-sm font-medium">{signal.relationship}</p>
        </section>
      ) : null}
    </div>
  );
}

export function FinalApplicationCta() {
  return (
    <section
      data-testid="final-application-cta"
      className="border-t border-border bg-foreground text-background"
    >
      <div className={`${section} py-20 md:py-28`}>
        <h2 className="max-w-6xl [overflow-wrap:anywhere] text-4xl font-medium leading-[1.04] tracking-[-0.045em] max-[359px]:text-3xl sm:text-6xl xl:text-7xl">
          You do not need to know every technical answer. You need a meaningful
          opportunity and the willingness to build it properly.
        </h2>
        <AudienceApplyLink
          size="xl"
          pill
          className="mt-10 h-auto! min-h-12 w-full min-w-0 max-w-full justify-between whitespace-normal! bg-ion px-4 py-3 text-left text-ion-foreground hover:bg-ion-hover focus-visible:opacity-100 sm:w-auto sm:justify-center sm:px-6 sm:text-center md:mt-12"
        >
          Apply to build with us
          <ArrowIcon />
        </AudienceApplyLink>
      </div>
    </section>
  );
}

export function HomepageSections({
  signals = possibilitySignals,
}: {
  signals?: readonly PossibilitySignal[];
}) {
  return (
    <>
      <HomeHero />
      <ImaginationGap />
      <AudienceGatewaySection />
      <OutcomeSystems />
      <CreationProcess />
      <TrustAndPossibility signals={signals} />
      <FinalApplicationCta />
    </>
  );
}
