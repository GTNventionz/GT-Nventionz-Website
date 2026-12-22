import localFont from "next/font/local";

export const cabin = localFont({
  variable: "--font-cabin",
  display: "swap",
  src: "../../public/fonts/cabin.woff2",
  weight: "400 700",
  style: "normal",
});

export const inter = localFont({
  variable: "--font-inter",
  display: "swap",
  src: "../../public/fonts/inter.woff2",
  weight: "100 900",
  style: "normal",
});
