export const audiences = {
  founder: {
    label: "I have an idea",
    href: "/for-founders",
    eyebrow: "If you have an idea",
    headline: "Try your idea before we build it.",
    message:
      "Say it’s an app for borrowing a neighbour’s drill. We sketch it, you click through it, then we build it.",
    // What each button does: glide to the scene, write to us, read more.
    glide: "Have an idea? See how it starts",
    apply: "Tell us your idea",
    more: "See what you need first",
    page: {
      title: "You don’t need all the answers yet.",
      introduction: "Here’s what you might be wondering.",
    },
    questions: [
      ["Is it too early?", "No. A rough idea is a fine place to start."],
      ["Do I need to know how to code?", "No. You explain it and we build it."],
      ["What should I bring?", "Who you’d like to help, and what gets in their way."],
      ["Will I see it before it’s built?", "Yes. You try a clickable sketch before we start coding."],
      ["Who’s responsible for my project?", "Godstime, our founder."],
    ],
  },
  business: {
    label: "I have a business",
    href: "/for-businesses",
    eyebrow: "If you run a business",
    headline: "Make it easy to buy, book or ask.",
    message:
      "Say people keep ringing to ask what’s in stock. We could let them check and reserve it on their phone.",
    glide: "Run a business? See how we help",
    apply: "Tell us the problem",
    more: "See more examples",
    page: {
      title: "What we could build for you",
      introduction: "These are examples. Yours can be something else entirely.",
    },
    examples: [
      "Let people shop or book from their phone.",
      "Bring orders and enquiries into one place.",
      "Let customers check what’s in stock and reserve it for collection.",
      "Turn a voice note into a draft quote you can check and send.",
    ],
  },
} as const;
