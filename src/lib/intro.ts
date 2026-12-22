// A first-party flag that the homepage intro has played in this browser.
// It holds no personal data: only "1". The server reads it so a returning
// visitor's first paint is already the finished page, with no intro flash.
export const INTRO_COOKIE = "gt-intro-seen" as const;
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function introSeen(value: string | undefined) {
  return value === "1";
}

export function rememberIntro() {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${INTRO_COOKIE}=1; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure}`;
}
