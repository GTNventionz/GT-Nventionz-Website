export const audiences = {
  founder: {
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
  },
  business: {
    label: "I have a business",
    href: "/for-businesses",
    eyebrow: "For businesses",
    headline: "Turn an established business into a stronger digital reality.",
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
  },
} as const;
