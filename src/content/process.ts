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
