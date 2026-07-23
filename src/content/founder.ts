export interface Founder {
  name: string;
  role: string;
  conviction: string;
  directResponsibility: string;
  projectSelectivity: string;
  collaboratorSelection: string | null;
  portrait: string | null;
}

export const founder: Founder = {
  name: "Godstime",
  role: "Founder, GT Nventionz",
  conviction:
    "Technology expands what is possible. Inspiration helps people see their place within those possibilities.",
  directResponsibility:
    "Godstime is the founder and person directly responsible for selected engagements.",
  projectSelectivity: "GT Nventionz accepts projects selectively.",
  collaboratorSelection: null,
  portrait: null,
};
