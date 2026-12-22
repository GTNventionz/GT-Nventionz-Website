export const audiences = {
  founder: {
    label: "I have an idea",
    href: "/for-founders",
    eyebrow: "For founders",
    headline: "Turn a promising idea into a product people can use.",
    message:
      "Tell us who you want to help. We’ll work out what to build first and make a version they can try.",
    needs: [
      "Find out what gets in their way.",
      "Sketch the idea and test it together.",
      "Build the first version of your website or app.",
      "Put it in people’s hands and learn from their feedback.",
    ],
  },
  business: {
    label: "I have a business",
    href: "/for-businesses",
    eyebrow: "For businesses",
    headline: "Make it easier for customers to buy, book or get help.",
    message:
      "Show us a task that slows you down. We’ll help you find a simpler way to do it.",
    needs: [
      "Help customers find you online.",
      "Let people shop or book from their phone.",
      "Bring orders and enquiries into one place.",
      "Use AI to draft replies your team can check.",
    ],
  },
} as const;
