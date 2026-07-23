import { audiences } from "./audiences";
import { brand } from "./brand";
import { founder } from "./founder";
import { outcomes } from "./outcomes";
import { creationProcess } from "./process";

describe("approved brand content contract", () => {
  it("preserves the approved brand foundation verbatim", () => {
    expect(brand).toEqual({
      name: "GT Nventionz",
      purpose:
        "GT Nventionz exists to awaken human imagination and expand what people are capable of creating with technology.",
      mission:
        "We reveal what emerging technology makes possible and build the tools, experiences, and pathways that help people turn inspiration into positive impact.",
      vision:
        "A world where people are not passive spectators of technological change, but active creators of a better future.",
      motto: "Invent. Innovate. Inspire.",
      philosophy:
        "Technology expands what is possible. Inspiration helps people see their place within those possibilities.",
      promise:
        "GT Nventionz awakens people to what is possible and empowers them to create it.",
      originSlogan: "Changing the Process",
    });
  });

  it("preserves the complete ordered founder capability list", () => {
    expect(audiences.founder).toEqual({
      label: "I have an idea",
      href: "/for-founders",
      eyebrow: "For founders",
      headline: "Turn a promising idea into a product people can use.",
      message:
        "You bring the insight. We help shape, validate, design, build, launch, and evolve the product.",
      needs: [
        "sharpen the problem and intended impact",
        "define a viable first product",
        "validate assumptions",
        "create brand and product experience",
        "build the software",
        "launch and learn",
        "improve the product after real use",
      ],
    });
  });

  it("preserves the complete ordered business capability list", () => {
    expect(audiences.business).toEqual({
      label: "I have a business",
      href: "/for-businesses",
      eyebrow: "For businesses",
      headline:
        "Turn an established business into a stronger digital reality.",
      message:
        "Turn the business you have built into a digital experience and operating system ready for what comes next.",
      needs: [
        "establish or improve their digital presence",
        "launch ecommerce and online services",
        "replace fragmented processes with coherent systems",
        "build custom web or mobile software",
        "use AI where it creates practical value",
        "evolve their digital capability over time",
      ],
    });
  });

  it("preserves the three approved outcome descriptions verbatim", () => {
    expect(outcomes).toEqual([
      {
        id: "digital-presence",
        index: "01",
        title: "Digital Presence",
        description:
          "Brand sites, company websites, ecommerce, and bringing businesses online.",
      },
      {
        id: "software-products",
        index: "02",
        title: "Software Products",
        description:
          "MVPs, web applications, mobile products, platforms, and internal systems.",
      },
      {
        id: "ai-enabled-innovation",
        index: "03",
        title: "AI-Enabled Innovation",
        description:
          "Intelligent features, automation, integrations, and AI-native product opportunities.",
      },
    ]);
  });

  it("preserves every process description and leaves unapproved outputs null", () => {
    expect(creationProcess).toEqual([
      {
        id: "discover",
        index: "01",
        title: "Discover",
        description:
          "Understand the person, problem, opportunity, users, evidence, constraints, and intended impact.",
        output: null,
      },
      {
        id: "define",
        index: "02",
        title: "Define",
        description:
          "Select the right outcome, scope, architecture, measures of success, and launch boundary.",
        output: null,
      },
      {
        id: "design",
        index: "03",
        title: "Design",
        description:
          "Create the brand, experience, interface, prototype, and validation evidence needed before full construction.",
        output: null,
      },
      {
        id: "build",
        index: "04",
        title: "Build",
        description:
          "Implement, integrate, test, harden, and prepare the product for real use.",
        output: null,
      },
      {
        id: "evolve",
        index: "05",
        title: "Evolve",
        description:
          "Observe real behaviour, learn, improve, and expand deliberately.",
        output: null,
      },
    ]);
  });

  it("limits the founder record to approved facts and nullable unknowns", () => {
    expect(founder).toEqual({
      name: "Godstime",
      role: "Founder, GT Nventionz",
      conviction:
        "Technology expands what is possible. Inspiration helps people see their place within those possibilities.",
      directResponsibility:
        "Godstime is the founder and person directly responsible for selected engagements.",
      projectSelectivity: "GT Nventionz accepts projects selectively.",
      collaboratorSelection: null,
      portrait: null,
    });
  });
});
