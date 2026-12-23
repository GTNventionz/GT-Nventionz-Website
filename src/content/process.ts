export interface CreationProcessStage {
  id: string;
  index: string;
  title: string;
  description: string;
  output: string | null;
}

export const creationProcess: readonly CreationProcessStage[] = [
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
];

// The same five stages in the words we use with visitors.
export const plainSteps: Record<string, string> = {
  discover: "We ask who you’d like to help and what gets in their way.",
  define: "Together, we pick one problem to solve first.",
  design: "You try a clickable sketch before we start coding.",
  build: "We build and test the first version with you.",
  evolve: "We listen to the people using it and decide what to improve.",
};
