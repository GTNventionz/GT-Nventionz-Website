import localFont from "next/font/local";

export const bricolageGrotesque = localFont({
  variable: "--font-bricolage",
  display: "swap",
  src: "../../public/fonts/bricolage-grotesque-latin-variable.woff2",
  weight: "200 800",
  style: "normal",
});

export const instrumentSans = localFont({
  variable: "--font-instrument",
  display: "swap",
  src: "../../public/fonts/instrument-sans-latin-variable.woff2",
  weight: "400 700",
  style: "normal",
});
