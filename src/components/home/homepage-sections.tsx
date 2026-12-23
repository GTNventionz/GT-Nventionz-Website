import { ArrowRight, Lightbulb } from "lucide-react";
import { Fragment } from "react";
import { AudienceApplyLink } from "@/components/audience/audience-apply-link";
import { AudienceGateway } from "@/components/audience/audience-gateway";
import { AudiencePathLink } from "@/components/audience/audience-path-link";
import { CreatorsHero } from "./creators/creators-hero";
import heroStyles from "./creators/creators.module.css";
import { audiences } from "@/content/audiences";
import { AUDIENCE_PATHS, type AudiencePath } from "@/lib/audience";
import { founder } from "@/content/founder";
import { outcomes } from "@/content/outcomes";
import {
  isPublishablePossibility,
  possibilitySignals,
  type PossibilitySignal,
} from "@/content/possibilities";
import { creationProcess } from "@/content/process";

const sectionFrame = "mx-auto w-full px-5 md:px-8 lg:w-5/6 lg:max-w-[75rem] lg:px-0";
const section = `${sectionFrame} py-20 lg:py-[120px]`;
// Each section fills the screen below the sticky header, content centred.
const fullScreen =
  "flex min-h-[calc(100svh-66px)] flex-col justify-center lg:min-h-[calc(100svh-88px)]";
const sectionHeading =
  "[overflow-wrap:anywhere] text-4xl font-bold leading-[1.08] tracking-[-0.025em] max-[359px]:text-3xl sm:text-[3.5rem]";
const coordinate =
  "text-[0.8125rem] font-semibold uppercase tracking-[0.14em]";
const violetLabel = `${coordinate} text-[#6827a2]`;
const whiteBand = "bg-white text-[#0a0a0a]";
const lightMuted = "text-[#585858]";
const outcomeBadgeColors = ["#FFD21A", "#B14CFF", "#B6FF3B"];

// One word at a time, so the story can lift a line away word by word as the
// visitor scrolls. The words stay real text, joined by real spaces.
function Words({ text }: { text: string }) {
  return text.split(" ").map((word, index) => (
    <Fragment key={index}>{index ? " " : null}<span data-unit="" className="inline-block">{word}</span></Fragment>
  ));
}

// Keep the full question in the layout so the text never shifts while typing.
function titleLine(text: string) {
  return (
    <span data-ink-line="" data-unit="">
      {Array.from(text, (letter, index) => <span key={index}>{letter}</span>)}
    </span>
  );
}

// The homepage is one journey. It opens on the bulb; the rest happens in the
// world inside it, in the homepage's existing order and wording.
export function HomeHero({ introSeen = false }: { introSeen?: boolean }) {
  return (
    <CreatorsHero
      introSeen={introSeen}
      beats={[
        { id: "bring-to-life", content: <QuestionBeat /> },
        { id: "build-more", content: <ImaginationGap /> },
        { id: "choose-your-path", content: <ChoosePathBeat /> },
        { id: "your-path", content: <PathBeat path="founder" /> },
        { id: "your-business", side: "right", content: <PathBeat path="business" /> },
        { id: "apply-now", content: <FinalInvitationBeat /> },
      ]}
    />
  );
}

function QuestionBeat() {
  return (
      <div className={heroStyles.copy}>
        <p className={heroStyles.eyebrow} data-unit="">
          The future needs ambitious creators.
        </p>
        <h1 tabIndex={-1} className={heroStyles.headline} aria-label="What will you bring to life?">
          {titleLine("What will")}<br />
          {titleLine("you bring")}<br />
          <em>{titleLine("to life?")}</em>
        </h1>
        <p className={heroStyles.intro} data-unit="">
          We’ll show you what your app or website could become, then build what people need first.
        </p>
        <div
          data-testid="hero-actions"
          data-unit=""
          className={heroStyles.actions}
        >
          <AudiencePathLink
            audience="founder"
            href="/for-founders"
            data-testid="hero-founder-path"
            className={`${heroStyles.action} ${heroStyles.primary} outline-none focus-visible:ring-[3px] focus-visible:ring-ring`}
          >
            {audiences.founder.label}
          </AudiencePathLink>
          <AudiencePathLink
            audience="business"
            href="/for-businesses"
            data-testid="hero-business-path"
            className={`${heroStyles.action} ${heroStyles.secondary} outline-none focus-visible:ring-[3px] focus-visible:ring-ring`}
          >
            {audiences.business.label}
          </AudiencePathLink>
        </div>
      </div>
  );
}

// The two teams on the balconies are the two paths: each link walks you to one,
// and its balcony lights up as you reach for it.
function ChoosePathBeat() {
  return (
    <section data-testid="choose-your-path" aria-labelledby="choose-your-path-title">
      <p className={heroStyles.eyebrow} data-unit="">Choose your path</p>
      <h2 id="choose-your-path-title" tabIndex={-1} className={`${heroStyles.nextHeading} [overflow-wrap:anywhere]`}>
        <Words text="Where are you starting from?" />
      </h2>
      <div data-unit="" className={heroStyles.actions}>
        {AUDIENCE_PATHS.map((path) => (
          <a
            key={path}
            href={path === "founder" ? "#your-path" : "#your-business"}
            data-go={path === "founder" ? "your-path" : "your-business"}
            data-lamp={path === "founder" ? -1 : 1}
            className={`${heroStyles.action} ${path === "founder" ? heroStyles.primary : heroStyles.secondary} outline-none focus-visible:ring-[3px] focus-visible:ring-ring`}
          >
            {audiences[path].eyebrow}
          </a>
        ))}
      </div>
    </section>
  );
}

function PathBeat({ path }: { path: AudiencePath }) {
  const audience = audiences[path];
  const title = `${path}-path-title`;
  return (
    <section data-testid={`${path}-path`} aria-labelledby={title}>
      <p className={heroStyles.eyebrow} data-unit="">{audience.eyebrow}</p>
      <h2 id={title} tabIndex={-1} className={`${heroStyles.pathHeading} [overflow-wrap:anywhere]`}><Words text={audience.headline} /></h2>
      <p className={heroStyles.nextBody} data-unit="">{audience.message}</p>
      <div data-unit="" className={heroStyles.actions}>
        <AudiencePathLink
          audience={path}
          href={audience.href}
          data-testid={`choice-${path}-path`}
          className={`${heroStyles.action} ${heroStyles.primary} ${heroStyles.choiceLink} outline-none focus-visible:ring-[3px] focus-visible:ring-ring`}
        >
          {audience.label}
          <ArrowRight aria-hidden="true" size={16} className="shrink-0" />
        </AudiencePathLink>
      </div>
    </section>
  );
}

function FinalInvitationBeat() {
  return (
    <section data-testid="final-invitation" aria-labelledby="final-invitation-title">
      <h2 id="final-invitation-title" tabIndex={-1} className={`${heroStyles.nextHeading} [overflow-wrap:anywhere]`}>
        <Words text="What’s the idea you keep coming back to?" />
      </h2>
      <div data-unit="">
      <AudienceApplyLink
        size="xl"
        pill
        className={`${heroStyles.action} ${heroStyles.primary} mt-2 h-auto! whitespace-normal! border-transparent shadow-none hover:bg-[#ffe368] focus-visible:ring-[#ffd21a]`}
      >
        Apply to build with us
      </AudienceApplyLink>
      </div>
    </section>
  );
}

// The first words you meet inside the bulb.
export function ImaginationGap() {
  return (
    <section data-testid="imagination-gap" aria-labelledby="imagination-gap-title">
      <div data-testid="imagination-gap-layout" className="min-w-0">
        <p className={heroStyles.eyebrow} data-unit="">Start with a question</p>
        <h2 id="imagination-gap-title" tabIndex={-1} className={`${heroStyles.nextHeading} [overflow-wrap:anywhere]`}>
          <Words text="You can build more than you think." />
        </h2>
        <p className={heroStyles.nextBody} data-unit="">
          If you can describe the problem, we can help you build the answer.
          You don’t need to know how to code.
        </p>
      </div>
    </section>
  );
}

export function AudienceGatewaySection() {
  return (
    <section
      data-testid="audience-gateway-section"
      className="bg-[#f1f1ef] text-[#0a0a0a]"
    >
      <div className={`${section} ${fullScreen}`}>
        <div className="mb-10 md:mb-12">
          <p className={violetLabel}>Choose your path</p>
          <h2 className={`mt-4 ${sectionHeading}`}>
            Where are you starting from?
          </h2>
        </div>
        <AudienceGateway />
      </div>
    </section>
  );
}

const examples = {
  "digital-presence": {
    title: "Websites and shops",
    description: "Let customers check what’s in stock and reserve it for collection.",
  },
  "software-products": {
    title: "Apps",
    description: "Help neighbours find a drill nearby and arrange to borrow it.",
  },
  "ai-enabled-innovation": {
    title: "AI tools",
    description: "Turn a voice note into a draft quote you can check and send.",
  },
};

export function OutcomeSystems() {
  return (
    <section data-testid="outcome-systems" className={whiteBand}>
      <div className={`${section} ${fullScreen}`}>
        <p className={violetLabel}>Examples</p>
        <h2 className={`mt-4 ${sectionHeading}`}>
          What could you build?
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3 md:items-start md:gap-6 lg:mt-12">
          {outcomes.map((outcome, index) => (
            <article
              key={outcome.id}
              className="min-w-0 rounded-[22px] border border-[#dededc] p-8"
            >
              <span
                aria-hidden="true"
                className="inline-flex size-12 items-center justify-center rounded-xl text-black"
                style={{ backgroundColor: outcomeBadgeColors[index] }}
              >
                <Lightbulb aria-hidden="true" size={24} strokeWidth={2.25} />
              </span>
              <h3 className="mt-4 text-[1.375rem] font-bold leading-tight tracking-[-0.015em]">
                {examples[outcome.id].title}
              </h3>
              <p className={`mt-4 text-base leading-6 ${lightMuted}`}>
                {examples[outcome.id].description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const steps: Record<string, string> = {
  discover: "Who would you like to help? What gets in their way?",
  define: "Together, we pick one problem to solve first.",
  design: "You try a clickable sketch before we start coding.",
  build: "We build and test the first version with you.",
  evolve: "We listen to the people using it and decide what to improve.",
};

export function CreationProcess() {
  return (
    <section data-testid="creation-process" className="bg-[#0a0a0a] text-white">
      <div className={`${section} ${fullScreen}`}>
        <p className={`${coordinate} text-ion`}>From idea to launch</p>
        <h2 className={`mt-4 ${sectionHeading}`}>
          How we work together
        </h2>
        <ol className="mt-10 grid gap-8 md:mt-12 md:grid-cols-2 xl:grid-cols-5 xl:gap-5">
          {creationProcess.map((stage) => (
            <li
              key={stage.id}
              className="min-w-0 border-t-2 border-[#d1d1d1] pt-6"
            >
              <p className="text-sm font-semibold text-ion">{stage.index}</p>
              <h3 className="mt-3 [overflow-wrap:anywhere] text-2xl font-bold tracking-[-0.015em]">
                {stage.title}
              </h3>
              <p className="mt-3 text-sm leading-6 text-[#b8b8b8]">
                {steps[stage.id] ?? stage.description}
              </p>
              {stage.output ? (
                <p data-process-output className="mt-6 text-sm font-medium">
                  {stage.output}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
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
    <div className={whiteBand}>
      <div
        className={`${section} grid min-h-[calc(100svh-66px)] content-center items-center gap-12 lg:min-h-[calc(100svh-88px)] ${signal ? "lg:grid-cols-2" : "lg:max-w-[60rem]"}`}
      >
        <section data-testid="founder-accountability" className="min-w-0">
          <h2 className={`${violetLabel} [overflow-wrap:anywhere] font-sans`}>
            Meet the founder
          </h2>
          <blockquote className="mt-6 max-w-4xl [overflow-wrap:anywhere] font-display text-3xl font-bold leading-[1.2] tracking-[-0.02em] sm:text-[2.25rem]">
            “{founder.conviction}”
          </blockquote>
          <div data-testid="founder-identity" className="mt-6 min-w-0">
            <p className="[overflow-wrap:anywhere] text-xl font-semibold">
              {founder.name}
            </p>
            <p className={`mt-1 text-base ${lightMuted}`}>{founder.role}</p>
          </div>
          <p className={`mt-7 max-w-2xl text-base leading-7 ${lightMuted}`}>
            {founder.directResponsibility} {founder.projectSelectivity}
          </p>
        </section>

        {signal ? (
          <section
            data-testid="possibility-signal"
            className="rounded-3xl border border-[#dededc] bg-[#f1f1ef] px-7 py-10 text-[#0a0a0a] md:px-12 md:py-14"
          >
            <p className="text-xs font-medium uppercase tracking-[0.2em]">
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
    </div>
  );
}

export function FinalApplicationCta() {
  return (
    <section
      data-testid="final-application-cta"
      className="bg-ion text-[#0a0a0a]"
    >
      <div className={`${section} ${fullScreen} items-center text-center`}>
        <h2 className="mx-auto max-w-[64rem] [overflow-wrap:anywhere] text-4xl font-bold leading-[1.08] tracking-[-0.025em] max-[359px]:text-3xl sm:text-5xl">
          What’s the idea you keep coming back to?
        </h2>
        <AudienceApplyLink
          size="xl"
          pill
          className="mt-8 h-auto! min-h-12 w-full min-w-0 max-w-full whitespace-normal! border-transparent bg-[#0a0a0a] px-6 py-3 text-center text-white shadow-none hover:bg-[#292929] focus-visible:ring-[#0a0a0a] sm:w-auto"
        >
          Apply to build with us
        </AudienceApplyLink>
      </div>
    </section>
  );
}

// Parked while Godstime decides where they go: AudienceGatewaySection,
// OutcomeSystems, CreationProcess, TrustAndPossibility and FinalApplicationCta.
// Their copy and tests stay in place; the homepage story now carries the
// question, the thesis, both paths and the invitation to apply.
export function HomepageSections({ introSeen = false }: { introSeen?: boolean }) {
  return <HomeHero introSeen={introSeen} />;
}
