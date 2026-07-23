# GT Nventionz Brand Experience Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the review-ready GT Nventionz brand experience: a Porcelain Cobalt light-first, Midnight Cobalt-optional, Shark-powered Next.js website with typed content, two audience paths, all public narrative routes, a responsive conversion-focused homepage, and accessible signature motion.

**Architecture:** Use Next.js App Router with Server Components for routes, content, and layout. Restrict Client Components to theme and audience preference, the custom SVG possibility field, the subtle interactive grid, and approved motion islands; all client islands expose static reduced-motion equivalents. Keep content in typed local modules and make the application workflow consume shared theme, audience, Shark Button, and shell contracts without coupling brand components to persistence or notification infrastructure.

**Tech Stack:** Node.js 24, pnpm, Next.js App Router, React, TypeScript, Tailwind CSS v4, Shark UI source components, Magic UI source components, Motion, Vitest, Testing Library, and jsdom.

## Global Constraints

### Truthfulness decision, 23 July 2026

The approved design specification and Godstime's supplied statements are the
only public content source. Illustrative implementation copy does not become
approved merely because it appears in this plan.

- Preserve the brand foundation, complete audience capability lists, outcome
  descriptions, and five-stage process descriptions verbatim.
- Process outputs are `string | null` and every launch value is `null`. Every
  Task 6, 7, and 9 process renderer must use
  `stage.output ? <p>...</p> : null`; no empty element or `Output:` label may
  render for a missing output.
- Founder content is limited to the approved `conviction`,
  `directResponsibility`, and `projectSelectivity` facts.
  `collaboratorSelection` and `portrait` remain `null` until supplied.
- `possibilitySignals` launches as an empty readonly array. Publication requires
  an approved entry, one of the four runtime statuses, non-blank public strings,
  all three non-sensitive verification booleans, and two distinct slugs after
  trimming and case normalisation.
- Privacy, terms, and accessibility are independently reviewed page records.
  Legal launch approval requires every reviewed fact, non-blank processor name,
  all three page approvals, and all three non-blank page bodies.
- `/possibilities` remains absent from `primaryRoutes` and the route itself must
  call `notFound()` while the publication gate is closed. The homepage omits
  the Possibility Signal section when no approved founding concept exists.

- The first visit renders Porcelain Cobalt light mode even when the operating system prefers dark mode.
- An explicit `light` or `dark` selection persists in the essential `gt-theme` cookie and is rendered by the server without a theme flash.
- Porcelain Cobalt tokens are exactly: background `#F4F7FB`, foreground `#071B33`, surface `#FFFFFF`, surface-alt `#E8EEF8`, primary `#164FB8`, primary-hover `#0E3E98`, ion `#4D88FF`, muted `#53647D`, border `rgba(7, 27, 51, 0.15)`, focus `#4D88FF`.
- Midnight Cobalt tokens are exactly: background `#030B19`, foreground `#EDF7FF`, surface `#08162E`, surface-alt `#102B71`, primary `#4D88FF`, primary-hover `#77A4FF`, ion `#4D88FF`, muted `#9FB0CA`, border `#284780`, focus `#77A4FF`.
- Ion action extensions are named tokens in both themes: ion foreground `#030B19` and ion hover `#77A4FF`. Both the default and hover pairs must retain at least 4.5:1 contrast; components must not repeat these values as arbitrary Tailwind colours.
- Use Bricolage Grotesque for display and Instrument Sans for body/interface; self-host exactly one official Google Fonts Latin variable WOFF2 per family through `next/font/local`, and retain each family’s complete OFL text and provenance. Godstime approved this substitution on 2026-07-23 because Fontshare's current FFL did not clearly authorize self-hosted webfont serving.
- Use `/Users/godstime/Downloads/GT NVENTIONZ LOGO.svg` as the canonical logo source; never redraw its geometry and never use the 132 × 101 PNG as the production master.
- Shark UI requires Tailwind CSS v4 and owns accessible navigation, mobile Sheet, Button, and Skip Nav behaviour in this plan.
- The application pipeline owns Shark Field, Input, Textarea, Select, Checkbox, Steps, Status, and Toast components; this plan must not create competing form primitives.
- Use only the approved Magic UI components: Text Animate, Text Reveal, Interactive Grid Pattern, Animated Beam, and Border Beam.
- Do not add particles, orbiting circles, shiny text, shimmer buttons, 3D testimonial marquees, number tickers without real metrics, or decorative globes.
- Use native scrolling, one major spectacle per route, no pointer-only actions, and no essential information encoded only through animation.
- Every animated component must emit `data-motion="active"` or `data-motion="static"` and render content-equivalent static output when `prefers-reduced-motion: reduce` is active.
- The persistent interactive grid remains subtle, never impairs text contrast, becomes static on reduced motion, and never captures pointer events.
- Render routes and structural sections as Server Components; no route-level `"use client"` directive is permitted.
- Do not invent client names, projects, outcomes, awards, testimonials, statistics, team members, founder credentials, company facts, or legal approvals.
- Legal and accessibility contact fields remain explicitly `unapproved` and `null` until Godstime reviews them. Draft routes must display that launch-blocking status and must not redirect rights or accessibility requests into the project application.
- Hide the `/possibilities` navigation item and make the route return `notFound()` until `canPublishPossibilities()` sees at least two approved, publishable entries.
- Target WCAG 2.2 AA, 44 × 44 CSS-pixel practical touch targets, visible focus in both themes, semantic landmarks, logical headings, zoom support, and keyboard-equivalent controls.
- Target LCP below 2.5 seconds, CLS below 0.1, INP below 200 milliseconds, and at most 200 KB compressed initial homepage JavaScript.
- Node.js 24 is the runtime floor; Vercel Fluid Compute is the deployment runtime.
- The installed Vercel CLI `56.2.1` is outdated; upgrade before deployment with `npm i -g vercel@latest` or `pnpm add -g vercel@latest`.

---

## File and ownership map

```text
src/
├── app/
│   ├── layout.tsx                    # server-resolved theme, fonts, providers, SiteShell
│   ├── page.tsx                      # homepage composition
│   ├── fonts.ts                      # self-hosted Bricolage Grotesque and Instrument Sans
│   ├── globals.css                   # Tailwind v4 and complete light/dark token system
│   ├── not-found.tsx                 # branded recovery page
│   ├── for-founders/page.tsx         # founder path
│   ├── for-businesses/page.tsx       # business path
│   ├── how-we-create/page.tsx        # five-stage method
│   ├── about/page.tsx                # founder-led company story
│   ├── possibilities/page.tsx        # gated Possibility Signals index
│   ├── privacy/page.tsx              # launch privacy explanation
│   ├── terms/page.tsx                # website/engagement boundaries
│   └── accessibility/page.tsx        # accessibility intent and feedback route
├── components/
│   ├── audience/
│   │   ├── audience-preference-provider.tsx  # session-scoped audience state
│   │   ├── audience-path-link.tsx             # records a founder/business choice
│   │   ├── audience-apply-link.tsx            # path-aware Shark Button link
│   │   └── audience-gateway.tsx               # equal audience gateways
│   ├── brand/logo.tsx                         # theme-safe canonical logo
│   ├── home/                                  # one component per homepage section
│   ├── layout/                                # header, mobile nav, footer, SiteShell
│   ├── magicui/                               # source-owned Magic UI registry code
│   ├── motion/                                # GT wrappers and motion preference hook
│   ├── possibility/possibility-field.tsx      # custom SVG signature visual
│   ├── shared/editorial-page.tsx              # server-rendered narrative route layout
│   └── ui/                                    # source-owned Shark Button/Sheet/Skip Nav
├── content/
│   ├── brand.ts                      # approved purpose, mission, vision, motto
│   ├── audiences.ts                  # founder/business messages and needs
│   ├── outcomes.ts                   # three creation outcome systems
│   ├── process.ts                    # five creation stages and nullable outputs
│   ├── founder.ts                    # verified founder-only facts
│   ├── possibilities.ts              # statuses, non-sensitive evidence gates, empty launch set
│   ├── legal.ts                      # explicit review status and nullable approved facts
│   └── site.ts                       # primary/supporting route definitions
├── lib/
│   ├── audience.ts                   # AudiencePath and application URL contract
│   ├── theme.ts                      # Theme and cookie contract
│   └── utils.ts                      # Shark-generated class merging helper
└── test/
    └── setup.ts                      # jest-dom and browser API cleanup
public/
├── brand/
│   ├── gt-nventionz-logo-source.svg
│   ├── gt-nventionz-logo-light.svg
│   └── gt-nventionz-logo-dark.svg
└── fonts/
    ├── bricolage-grotesque-latin-variable.woff2
    └── instrument-sans-latin-variable.woff2
docs/licenses/
├── open-fonts.md
├── bricolage-grotesque-OFL.txt
└── instrument-sans-OFL.txt
```

Integration boundary: this plan produces `AudiencePath`, `useAudiencePreference`, `AudienceApplyLink`, `Button`, theme tokens, `Logo`, and `SiteShell`. The application plan imports those contracts and owns `/apply`, application schemas, form primitives, persistence, notification, and submission feedback.

### Task 1: Scaffold the Next.js application and test harness

**Files:**
- Create: `package.json`
- Create: `pnpm-lock.yaml`
- Create: `next.config.ts`
- Create: `tsconfig.json`
- Create: `postcss.config.mjs`
- Create: `eslint.config.mjs`
- Create: `components.json`
- Create: `vitest.config.ts`
- Create: `src/test/setup.ts`
- Create: `src/test/server-only.ts`
- Create: `src/app/page.test.tsx`
- Create: `src/app/page.tsx`
- Create via Shark preset: `src/lib/utils.ts`
- Create: `.nvmrc`
- Delete generated: `README.md`
- Delete generated: `public/file.svg`
- Delete generated: `public/globe.svg`
- Delete generated: `public/next.svg`
- Delete generated: `public/vercel.svg`
- Delete generated: `public/window.svg`
- Delete generated: `src/app/favicon.ico`
- Modify: `.gitignore` without removing the existing `.superpowers/` exclusion

**Interfaces:**
- Consumes: the existing Git repository and approved design specification.
- Produces: `pnpm test`, `pnpm test:watch`, `pnpm typecheck`, `pnpm lint`, and `pnpm build`; the `@/*` alias maps to `src/*`. Next.js generates `next-env.d.ts` locally and the generated `.gitignore` continues to ignore it.

- [ ] **Step 1: Scaffold into a temporary empty directory, then merge the generated application without touching `.git` or `docs`**

Run:

```bash
scaffold_root="$(mktemp -d /tmp/gt-nventionz-scaffold.XXXXXX)"
pnpm create next-app@latest "$scaffold_root/gt-nventionz" \
  --ts \
  --tailwind \
  --eslint \
  --app \
  --src-dir \
  --import-alias "@/*" \
  --use-pnpm \
  --yes
rsync -a --exclude '.git' --exclude '.gitignore' "$scaffold_root/gt-nventionz/" ./
rm -f \
  README.md \
  public/file.svg \
  public/globe.svg \
  public/next.svg \
  public/vercel.svg \
  public/window.svg \
  src/app/favicon.ico
pnpm dlx shadcn@latest init @shark/style --yes
pnpm add motion clsx tailwind-merge lucide-react
pnpm add -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event vite-tsconfig-paths
pnpm pkg set scripts.test="vitest run"
pnpm pkg set scripts.test:watch="vitest"
pnpm pkg set scripts.typecheck="tsc --noEmit"
```

Expected: Next.js reports successful creation, dependencies install, existing `docs/superpowers/specs` and repository ignore policy remain intact, and `package.json` contains the six scripts `dev`, `build`, `lint`, `test`, `test:watch`, and `typecheck`.

Merge the generated Next.js exclusions into the existing `.gitignore` without deleting project-specific rules. The result must contain:

```gitignore
.DS_Store
.superpowers/
.next/
/out/
/build/
node_modules/
.vercel/
.env*
!.env.example
*.pem
npm-debug.log*
yarn-debug.log*
yarn-error.log*
.pnpm-debug.log*
```

Create `.nvmrc`:

```text
24
```

- [ ] **Step 2: Configure Vitest and browser-like test setup**

Create `vitest.config.ts`:

```ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths()],
  resolve: {
    alias: {
      "server-only": fileURLToPath(
        new URL("./src/test/server-only.ts", import.meta.url),
      ),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    css: true,
    restoreMocks: true,
  },
});
```

Create `src/test/server-only.ts`:

```ts
export {};
```

In `tsconfig.json`, add the explicit global type packages required by the generated Next.js application and the Vitest files:

```json
{
  "compilerOptions": {
    "types": [
      "node",
      "react",
      "react-dom",
      "vitest/globals",
      "@testing-library/jest-dom"
    ]
  }
}
```

Merge this `types` entry into the generated `compilerOptions`; retain every other generated compiler option.

Create `src/test/setup.ts`:

```ts
import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

const syntheticServerEnvironment = {
  NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3000",
  SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_SERVICE_ROLE_KEY: "test-service-role-key-not-for-production",
  APPLICATION_FINGERPRINT_SECRET:
    "test-fingerprint-secret-not-for-production",
  RESEND_API_KEY: "re_test_not_a_real_key",
  APPLICATION_FROM_EMAIL: "applications@example.test",
  APPLICATION_NOTIFICATION_EMAIL: "review@example.test",
  CRON_SECRET: "test-cron-secret-not-for-production",
  ENABLE_TELEMETRY: "false",
} as const;

for (const [name, value] of Object.entries(syntheticServerEnvironment)) {
  process.env[name] ??= value;
}

class TestResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

class TestIntersectionObserver {
  readonly root = null;
  readonly rootMargin = "0px";
  readonly thresholds = [0];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}

Object.defineProperty(window, "ResizeObserver", {
  writable: true,
  value: TestResizeObserver,
});
Object.defineProperty(window, "IntersectionObserver", {
  writable: true,
  value: TestIntersectionObserver,
});
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  }),
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
  document.cookie = "gt-theme=; Max-Age=0; Path=/";
  document.documentElement.className = "";
  document.documentElement.removeAttribute("data-theme");
});
```

- [ ] **Step 3: Write the failing brand-root test**

Replace `src/app/page.test.tsx` with:

```tsx
import { render, screen } from "@testing-library/react";
import HomePage from "./page";

describe("HomePage", () => {
  it("introduces GT Nventionz as a creation partner", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "The future needs creators." }),
    ).toBeInTheDocument();
  });
});
```

- [ ] **Step 4: Run the focused test and verify the scaffold does not satisfy the brand contract**

Run: `pnpm test -- src/app/page.test.tsx`

Expected: FAIL because the generated page does not contain an H1 named `The future needs creators.`

- [ ] **Step 5: Replace the generated page with the minimum server-rendered brand root**

Replace `src/app/page.tsx` with:

```tsx
export default function HomePage() {
  return (
    <main>
      <h1>The future needs creators.</h1>
    </main>
  );
}
```

- [ ] **Step 6: Run the foundation checks**

Run:

```bash
pnpm test -- src/app/page.test.tsx
pnpm typecheck
pnpm lint
```

Expected: the focused test passes; TypeScript and ESLint exit with status 0.

- [ ] **Step 7: Commit the independently working foundation**

```bash
git add .gitignore package.json pnpm-lock.yaml next.config.ts tsconfig.json postcss.config.mjs eslint.config.mjs components.json vitest.config.ts src/test src/app src/lib/utils.ts .nvmrc
test -z "$(git ls-files --others --exclude-standard)"
git commit -s -m "chore: scaffold GT Nventionz web foundation" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: the staged foundation contains no Create Next App README, stock public SVG, or stock favicon. `next-env.d.ts` exists locally, remains ignored exactly as Next.js generated it, and no non-ignored generated file remains untracked.

### Task 2: Establish licensed typography, canonical logo assets, and light-first theme contracts

**Files:**
- Create: `public/fonts/bricolage-grotesque-latin-variable.woff2`
- Create: `public/fonts/instrument-sans-latin-variable.woff2`
- Create: `public/brand/gt-nventionz-logo-source.svg`
- Create: `public/brand/gt-nventionz-logo-light.svg`
- Create: `public/brand/gt-nventionz-logo-dark.svg`
- Create: `docs/licenses/open-fonts.md`
- Create: `docs/licenses/bricolage-grotesque-OFL.txt`
- Create: `docs/licenses/instrument-sans-OFL.txt`
- Create: `docs/brand/logo-usage.md`
- Create: `src/app/fonts.ts`
- Create: `src/lib/theme.ts`
- Create: `src/lib/theme.test.ts`
- Create via Shark registry: `src/components/ui/button.tsx` and its registry dependencies
- Create: `src/components/theme/theme-toggle.tsx`
- Create: `src/components/theme/theme-toggle.test.tsx`
- Modify: `src/app/globals.css`
- Modify: `src/app/layout.tsx`

**Interfaces:**
- Consumes: the supplied canonical SVG and the approved Porcelain Cobalt/Midnight Cobalt token values.
- Produces: `THEME_COOKIE`, `THEMES`, `Theme`, `resolveTheme(value)`, Shark `Button`, `ThemeToggle({ initialTheme })`, CSS variables consumed by all Shark and custom components, and `--font-heading`/`--font-display`/`--font-body`.

- [ ] **Step 1: Verify OFL terms and retrieve the approved Google Fonts binaries before coding**

Review the current family licence and metadata files in the official
`google/fonts` OFL collection before retrieving either binary:

- `https://raw.githubusercontent.com/google/fonts/main/ofl/bricolagegrotesque/OFL.txt`
- `https://raw.githubusercontent.com/google/fonts/main/ofl/bricolagegrotesque/METADATA.pb`
- `https://raw.githubusercontent.com/google/fonts/main/ofl/instrumentsans/OFL.txt`
- `https://raw.githubusercontent.com/google/fonts/main/ofl/instrumentsans/METADATA.pb`

Then request the variable families through the official Google Fonts CSS API,
select the Latin WOFF2 URL exposed by each response, and save exactly these two
files:

```bash
mkdir -p public/fonts docs/licenses
curl -fsSL 'https://fonts.gstatic.com/s/bricolagegrotesque/v9/3y996as8bTXq_nANBjzKo3IeZx8z6up5L-iNGfyOPPs.woff2' -o public/fonts/bricolage-grotesque-latin-variable.woff2
curl -fsSL 'https://fonts.gstatic.com/s/instrumentsans/v4/pxicypc9vsFDm051Uf6KVwgkfoSbT2lBgGygpg.woff2' -o public/fonts/instrument-sans-latin-variable.woff2
```

Expected: both files are non-empty WOFF2 binaries. Bricolage Grotesque exposes
weights 200–800; Instrument Sans exposes weights 400–700. Create
`docs/licenses/open-fonts.md` with the exact CSS URLs, WOFF2 URLs, retrieval
date, hashes, supported ranges, metadata URLs, and licence URLs. Retain the
verbatim family licences as `bricolage-grotesque-OFL.txt` and
`instrument-sans-OFL.txt`. Production must make no browser-time font request.

- [ ] **Step 2: Copy the canonical SVG and derive colour-only theme variants without changing geometry**

Run:

```bash
mkdir -p public/brand
cp '/Users/godstime/Downloads/GT NVENTIONZ LOGO.svg' public/brand/gt-nventionz-logo-source.svg
sed 's/fill="black"/fill="#071B33"/g; s/fill="white"/fill="#F4F7FB"/g' \
  public/brand/gt-nventionz-logo-source.svg \
  > public/brand/gt-nventionz-logo-light.svg
sed 's/fill="black"/fill="#EDF7FF"/g; s/fill="white"/fill="#030B19"/g' \
  public/brand/gt-nventionz-logo-source.svg \
  > public/brand/gt-nventionz-logo-dark.svg
```

Expected: all three SVGs retain `viewBox="0 0 132 101"`; only fill values differ between source and theme variants.

Create `docs/brand/logo-usage.md`:

```markdown
# GT Nventionz logo usage

- Canonical geometry: `public/brand/gt-nventionz-logo-source.svg`
- Porcelain Cobalt canvas: use `gt-nventionz-logo-light.svg`
- Midnight Cobalt canvas: use `gt-nventionz-logo-dark.svg`
- Minimum rendered height: 56 CSS pixels
- Clear space: keep at least 25% of the rendered logo height free on every side
- Preserve the 132:101 aspect ratio; do not crop, stretch, rotate, outline, or redraw the mark
- The supplied PNG is reference-only and must not be used in production
```

- [ ] **Step 3: Write failing theme resolution and toggle tests**

Create `src/lib/theme.test.ts`:

```ts
import { resolveTheme, THEME_COOKIE, THEMES } from "./theme";

describe("theme contract", () => {
  it("uses light on first visit and for invalid cookie values", () => {
    expect(resolveTheme(undefined)).toBe("light");
    expect(resolveTheme("system")).toBe("light");
  });

  it("honours only explicit supported selections", () => {
    expect(resolveTheme("light")).toBe("light");
    expect(resolveTheme("dark")).toBe("dark");
    expect(THEMES).toEqual(["light", "dark"]);
    expect(THEME_COOKIE).toBe("gt-theme");
  });
});
```

Create `src/components/theme/theme-toggle.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeToggle } from "./theme-toggle";

describe("ThemeToggle", () => {
  it("names its state and persists an explicit dark selection", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle initialTheme="light" />);

    const toggle = screen.getByTestId("theme-toggle");
    expect(toggle).toHaveAccessibleName("Switch to Midnight Cobalt dark mode");

    await user.click(toggle);

    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(document.documentElement).toHaveClass("dark");
    expect(document.cookie).toContain("gt-theme=dark");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
  });
});
```

- [ ] **Step 4: Run the focused tests and verify missing theme modules fail**

Run: `pnpm test -- src/lib/theme.test.ts src/components/theme/theme-toggle.test.tsx`

Expected: FAIL because `theme.ts` and `theme-toggle.tsx` do not exist.

- [ ] **Step 5: Implement the shared theme contract and accessible toggle**

Install the Shark Button before implementing any button-like control:

```bash
pnpm dlx shadcn@latest add @shark/button --yes
```

Expected: `src/components/ui/button.tsx` and its Shark registry dependencies exist; no opaque Shark runtime package is added.

Create `src/lib/theme.ts`:

```ts
export const THEME_COOKIE = "gt-theme" as const;
export const THEMES = ["light", "dark"] as const;

export type Theme = (typeof THEMES)[number];

export function resolveTheme(value: string | undefined): Theme {
  return value === "dark" ? "dark" : "light";
}
```

Create `src/components/theme/theme-toggle.tsx`:

```tsx
"use client";

import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { THEME_COOKIE, type Theme } from "@/lib/theme";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

interface ThemeToggleProps {
  initialTheme: Theme;
}

export function ThemeToggle({ initialTheme }: ThemeToggleProps) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const isDark = theme === "dark";
  const nextTheme: Theme = isDark ? "light" : "dark";
  const nextThemeName = isDark
    ? "Porcelain Cobalt light mode"
    : "Midnight Cobalt dark mode";

  function applyTheme() {
    document.documentElement.dataset.theme = nextTheme;
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${THEME_COOKIE}=${nextTheme}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure}`;
    setTheme(nextTheme);
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="xl"
      data-testid="theme-toggle"
      aria-label={`Switch to ${nextThemeName}`}
      aria-pressed={isDark}
      onClick={applyTheme}
      className="min-h-11 rounded-full bg-surface px-4 text-foreground hover:bg-surface-alt"
    >
      {isDark ? <Sun aria-hidden="true" size={16} /> : <Moon aria-hidden="true" size={16} />}
      <span>{isDark ? "Light" : "Dark"}</span>
    </Button>
  );
}
```

- [ ] **Step 6: Configure local fonts and the complete Shark-compatible token map**

Create `src/app/fonts.ts`:

```ts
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
```

Replace `src/app/globals.css` with:

```css
@import "tailwindcss";
@import "tw-animate-css";

@custom-variant dark (&:where(.dark, .dark *));

@theme inline {
  --font-sans: var(--font-instrument);
  --font-body: var(--font-instrument);
  --font-heading: var(--font-bricolage);
  --font-display: var(--font-bricolage);
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--surface);
  --color-popover-foreground: var(--foreground);
  --color-surface: var(--surface);
  --color-surface-alt: var(--surface-alt);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-primary-hover: var(--primary-hover);
  --color-secondary: var(--surface-alt);
  --color-secondary-foreground: var(--foreground);
  --color-muted: var(--surface-alt);
  --color-muted-foreground: var(--muted);
  --color-accent: var(--surface-alt);
  --color-accent-foreground: var(--foreground);
  --color-ion: var(--ion);
  --color-ion-foreground: var(--ion-foreground);
  --color-ion-hover: var(--ion-hover);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-info: var(--info);
  --color-info-foreground: var(--info-foreground);
  --color-success: var(--success);
  --color-success-foreground: var(--success-foreground);
  --color-warning: var(--warning);
  --color-warning-foreground: var(--warning-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --radius-xs: calc(var(--radius) * 0.25);
  --radius-sm: calc(var(--radius) * 0.5);
  --radius-md: calc(var(--radius) * 0.75);
  --radius-lg: calc(var(--radius) * 1);
  --radius-xl: calc(var(--radius) * 1.5);
  --radius-2xl: calc(var(--radius) * 2);
  --radius-3xl: calc(var(--radius) * 3);
  --radius-4xl: calc(var(--radius) * 4);
}

:root {
  color-scheme: light;
  --radius: 0.75rem;
  --background: #f4f7fb;
  --foreground: #071b33;
  --surface: #ffffff;
  --surface-alt: #e8eef8;
  --card: #ffffff;
  --card-foreground: #071b33;
  --primary: #164fb8;
  --primary-foreground: #ffffff;
  --primary-hover: #0e3e98;
  --ion: #4d88ff;
  --ion-foreground: #030b19;
  --ion-hover: #77a4ff;
  --muted: #53647d;
  --border: rgba(7, 27, 51, 0.15);
  --input: rgba(7, 27, 51, 0.19);
  --focus: #4d88ff;
  --ring: var(--focus);
  --destructive: #b42318;
  --destructive-foreground: #ffffff;
  --info: #164fb8;
  --info-foreground: #ffffff;
  --success: #18794e;
  --success-foreground: #ffffff;
  --warning: #8a4b00;
  --warning-foreground: #ffffff;
}

html[data-theme="dark"] {
  color-scheme: dark;
  --background: #030b19;
  --foreground: #edf7ff;
  --surface: #08162e;
  --surface-alt: #102b71;
  --card: #08162e;
  --card-foreground: #edf7ff;
  --primary: #4d88ff;
  --primary-foreground: #030b19;
  --primary-hover: #77a4ff;
  --ion: #4d88ff;
  --ion-foreground: #030b19;
  --ion-hover: #77a4ff;
  --muted: #9fb0ca;
  --border: #284780;
  --input: #36598f;
  --focus: #77a4ff;
  --ring: var(--focus);
  --destructive: #ff716c;
  --destructive-foreground: #030b19;
  --info: #4d88ff;
  --info-foreground: #030b19;
  --success: #5bd69b;
  --success-foreground: #030b19;
  --warning: #ffc56d;
  --warning-foreground: #030b19;
}

* {
  border-color: var(--border);
}

html {
  background: var(--background);
  scroll-behavior: smooth;
}

body {
  min-height: 100vh;
  margin: 0;
  background: var(--background);
  color: var(--foreground);
  font-family: var(--font-instrument), sans-serif;
  text-rendering: optimizeLegibility;
}

h1,
h2,
h3 {
  font-family: var(--font-display), sans-serif;
  text-wrap: balance;
}

p {
  text-wrap: pretty;
}

a,
button {
  -webkit-tap-highlight-color: transparent;
}

button:not(:disabled),
[role="button"]:not(:disabled) {
  cursor: pointer;
}

::selection {
  background: var(--ion);
  color: var(--ion-foreground);
}

@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }

  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }
}
```

- [ ] **Step 7: Resolve the cookie in the Server Component root without consulting OS preference**

Replace `src/app/layout.tsx` with:

```tsx
import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { bricolageGrotesque, instrumentSans } from "./fonts";
import { resolveTheme, THEME_COOKIE } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "GT Nventionz",
  description: "Turn ambitious ideas into meaningful digital reality.",
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const cookieStore = await cookies();
  const theme = resolveTheme(cookieStore.get(THEME_COOKIE)?.value);

  return (
    <html
      lang="en"
      data-theme={theme}
      className={`${bricolageGrotesque.variable} ${instrumentSans.variable} ${theme === "dark" ? "dark" : ""}`}
      suppressHydrationWarning
    >
      <body>{children}</body>
    </html>
  );
}
```

- [ ] **Step 8: Run theme tests and static checks**

Run:

```bash
pnpm test -- src/lib/theme.test.ts src/components/theme/theme-toggle.test.tsx
pnpm typecheck
pnpm lint
```

Expected: all four theme assertions pass; TypeScript and ESLint exit with status 0.

- [ ] **Step 9: Commit the theme and canonical brand assets**

```bash
git add public/fonts public/brand docs/licenses docs/brand docs/superpowers/plans/2026-07-23-gt-nventionz-brand-experience-implementation.md docs/superpowers/specs/2026-07-23-gt-nventionz-website-design.md package.json pnpm-lock.yaml src/app/fonts.ts src/app/globals.css src/app/layout.tsx src/lib/theme.ts src/lib/theme.test.ts src/components/theme src/components/ui
git commit -s -m "feat: add light-first cobalt brand system" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

### Task 3: Build the Shark UI site shell and theme-safe logo

**Files:**
- Modify: `src/components/ui/button.tsx` only through GT theme tokens and minimum target sizing
- Create: `src/components/ui/sheet.tsx` via Shark registry
- Create: `src/components/ui/skip-nav.tsx` via Shark registry
- Create: `src/components/brand/logo.tsx`
- Create: `src/components/layout/mobile-navigation.tsx`
- Create: `src/components/layout/site-header.tsx`
- Create: `src/components/layout/site-footer.tsx`
- Create: `src/components/layout/site-shell.tsx`
- Create: `src/components/layout/site-shell.test.tsx`
- Modify: `src/app/layout.tsx`

**Interfaces:**
- Consumes: `Theme`, `ThemeToggle`, CSS theme tokens, and public logo variants.
- Produces: Shark `Button`, `Sheet`, and `SkipNav`; `Logo({ className, preloadTheme })`; `SiteShell({ children, initialTheme })`; stable shell IDs `site-header`, `desktop-navigation`, `mobile-navigation-trigger`, `mobile-navigation`, `site-main`, and `site-footer`.

- [ ] **Step 1: Add only the Shark source components owned by the brand shell**

Run:

```bash
pnpm dlx shadcn@latest add @shark/sheet @shark/skip-nav --yes
```

Expected: Sheet and Skip Nav source plus registry dependencies appear under `src/components/ui`; `package.json` receives any Ark UI dependencies; the existing Shark Button remains source-owned; no runtime package named `shark-ui` is added.

In the generated `src/components/ui/sheet.tsx`, retain Shark state and focus management but add `min-h-11 min-w-11` to the built-in close Button class so the mobile close target is at least 44 × 44 CSS pixels.

- [ ] **Step 2: Write the failing shell contract test**

Create `src/components/layout/site-shell.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SiteShell } from "./site-shell";

describe("SiteShell", () => {
  it("exposes direct, accessible navigation around main content", () => {
    render(
      <SiteShell initialTheme="light">
        <h1>Page title</h1>
      </SiteShell>,
    );

    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute(
      "href",
      "#main-content",
    );
    expect(screen.getByTestId("site-header")).toBeInTheDocument();
    expect(screen.getByTestId("desktop-navigation")).toHaveAccessibleName(
      "Primary navigation",
    );
    expect(screen.getByTestId("mobile-navigation-trigger")).toHaveAccessibleName(
      "Open navigation",
    );
    expect(screen.getByTestId("site-main")).toContainElement(
      screen.getByRole("heading", { name: "Page title" }),
    );
    expect(screen.getByTestId("site-footer")).toBeInTheDocument();
  });

  it("opens and closes the mobile navigation from the keyboard with practical targets", async () => {
    const user = userEvent.setup();
    render(
      <SiteShell initialTheme="light">
        <h1>Page title</h1>
      </SiteShell>,
    );

    const trigger = screen.getByTestId("mobile-navigation-trigger");
    expect(trigger).toHaveClass("min-h-11", "min-w-11");

    trigger.focus();
    await user.keyboard("[Enter]");

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toHaveClass(
      "min-h-11",
      "min-w-11",
    );
    expect(screen.getByRole("link", { name: "Apply to build with us" })).toHaveClass(
      "min-h-11",
    );

    await user.keyboard("[Escape]");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 3: Run the test and verify the shell is absent**

Run: `pnpm test -- src/components/layout/site-shell.test.tsx`

Expected: FAIL because `site-shell.tsx` does not exist.

- [ ] **Step 4: Implement the canonical logo and persistent navigation**

Create `src/components/brand/logo.tsx`:

```tsx
import Image from "next/image";
import type { Theme } from "@/lib/theme";

interface LogoProps {
  className?: string;
  preloadTheme?: Theme;
}

export function Logo({ className = "", preloadTheme }: LogoProps) {
  return (
    <span className={`relative inline-block aspect-[132/101] ${className}`}>
      <Image
        src="/brand/gt-nventionz-logo-light.svg"
        alt="GT Nventionz"
        fill
        preload={preloadTheme === "light"}
        sizes="132px"
        className="object-contain dark:hidden"
      />
      <Image
        src="/brand/gt-nventionz-logo-dark.svg"
        alt=""
        aria-hidden="true"
        fill
        preload={preloadTheme === "dark"}
        sizes="132px"
        className="hidden object-contain dark:block"
      />
    </span>
  );
}
```

Create `src/components/layout/mobile-navigation.tsx`:

```tsx
"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const routes = [
  ["Founders", "/for-founders"],
  ["Businesses", "/for-businesses"],
  ["How We Create", "/how-we-create"],
  ["About", "/about"],
] as const;

export function MobileNavigation() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Open navigation"
          data-testid="mobile-navigation-trigger"
          className="min-h-11 min-w-11 lg:hidden"
        >
          <Menu aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent placement="right" data-testid="mobile-navigation">
        <SheetHeader>
          <SheetTitle>Navigate GT Nventionz</SheetTitle>
          <SheetDescription>Choose a page or begin an application.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <nav aria-label="Mobile navigation" className="grid gap-2 pt-6">
            {routes.map(([label, href]) => (
              <SheetClose asChild key={href}>
                <Link
                  href={href}
                  className="min-h-11 border-b border-border py-3 text-xl font-medium"
                >
                  {label}
                </Link>
              </SheetClose>
            ))}
            <SheetClose asChild>
              <Button asChild size="xl" pill className="mt-4 min-h-11">
                <Link href="/apply">Apply to build with us</Link>
              </Button>
            </SheetClose>
          </nav>
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
```

Create `src/components/layout/site-header.tsx`:

```tsx
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import type { Theme } from "@/lib/theme";
import { MobileNavigation } from "./mobile-navigation";

const routes = [
  ["Founders", "/for-founders"],
  ["Businesses", "/for-businesses"],
  ["How We Create", "/how-we-create"],
  ["About", "/about"],
] as const;

export function SiteHeader({ initialTheme }: { initialTheme: Theme }) {
  return (
    <header
      data-testid="site-header"
      className="sticky top-0 z-40 border-b border-border/80 bg-background/92 backdrop-blur-xl"
    >
      <div className="mx-auto flex h-20 max-w-[90rem] items-center gap-5 px-5 md:px-8">
        <Link href="/" aria-label="GT Nventionz home" className="mr-auto">
          <Logo className="h-14 w-[4.6rem]" preloadTheme={initialTheme} />
        </Link>
        <nav
          aria-label="Primary navigation"
          data-testid="desktop-navigation"
          className="hidden items-center gap-6 lg:flex"
        >
          {routes.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {label}
            </Link>
          ))}
        </nav>
        <ThemeToggle initialTheme={initialTheme} />
        <Button asChild size="xl" pill className="hidden min-h-11 lg:inline-flex">
          <Link href="/apply">Apply</Link>
        </Button>
        <MobileNavigation />
      </div>
    </header>
  );
}
```

Create `src/components/layout/site-footer.tsx`:

```tsx
import Link from "next/link";
import { Logo } from "@/components/brand/logo";

const supporting = [
  ["Privacy", "/privacy"],
  ["Terms", "/terms"],
  ["Accessibility", "/accessibility"],
] as const;

export function SiteFooter() {
  return (
    <footer data-testid="site-footer" className="border-t border-border">
      <div className="mx-auto grid max-w-[90rem] gap-10 px-5 py-12 md:grid-cols-[1fr_auto] md:px-8">
        <div>
          <Logo className="h-16 w-[5.25rem]" />
          <p className="mt-4 max-w-md text-sm text-muted-foreground">
            Awakening people to what is possible and empowering them to create it.
          </p>
        </div>
        <nav aria-label="Supporting navigation" className="flex flex-wrap gap-6 text-sm">
          {supporting.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-11 items-center hover:text-primary"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
```

Create `src/components/layout/site-shell.tsx`:

```tsx
import type { PropsWithChildren } from "react";
import type { Theme } from "@/lib/theme";
import { SkipNavContent, SkipNavLink } from "@/components/ui/skip-nav";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

interface SiteShellProps extends PropsWithChildren {
  initialTheme: Theme;
}

export function SiteShell({ children, initialTheme }: SiteShellProps) {
  return (
    <>
      <SkipNavLink id="main-content">Skip to content</SkipNavLink>
      <SiteHeader initialTheme={initialTheme} />
      <SkipNavContent asChild id="main-content">
        <main data-testid="site-main">{children}</main>
      </SkipNavContent>
      <SiteFooter />
    </>
  );
}
```

- [ ] **Step 5: Install the shell in the server root**

Replace the `<body>` line in `src/app/layout.tsx`:

```tsx
<body>
  <SiteShell initialTheme={theme}>{children}</SiteShell>
</body>
```

Add this import:

```ts
import { SiteShell } from "@/components/layout/site-shell";
```

- [ ] **Step 6: Run the shell tests and checks**

Run:

```bash
pnpm test -- src/components/layout/site-shell.test.tsx
pnpm typecheck
pnpm lint
```

Expected: the shell contract and keyboard-operated Shark Sheet checks pass; the mobile trigger, close control, and mobile application action expose at least 44 × 44 CSS-pixel target classes; TypeScript and ESLint exit with status 0.

- [ ] **Step 7: Commit the Shark-powered shell**

```bash
git add package.json pnpm-lock.yaml src/components/ui src/components/brand src/components/layout src/app/layout.tsx
git commit -s -m "feat: add accessible Shark site shell" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

### Task 4: Create typed brand content and Possibility Signal publication gates

**Files:**
- Create: `src/content/brand.ts`
- Create: `src/content/brand-content.test.ts`
- Create: `src/content/audiences.ts`
- Create: `src/content/outcomes.ts`
- Create: `src/content/process.ts`
- Create: `src/content/founder.ts`
- Create: `src/content/possibilities.ts`
- Create: `src/content/possibilities.test.ts`
- Create: `src/content/legal.ts`
- Create: `src/content/legal.test.ts`
- Create: `src/content/site.ts`
- Create: `src/content/site.test.ts`

**Interfaces:**
- Consumes: only approved statements from the design specification.
- Produces: `brand`, `audiences`, `outcomes`, `CreationProcessStage`, `creationProcess`, `Founder`, `founder`, `PossibilityStatus`, `PossibilityVerification`, `PossibilitySignal`, `possibilitySignals`, `isPossibilityStatus`, `isPublishablePossibility`, `canPublishPossibilities`, `LegalReviewStatus`, `LegalPage`, `LegalContent`, `legalContent`, `hasApprovedLegalContent`, `SiteHref`, `SiteRoute`, `primaryRoutes`, and `supportingRoutes`.

- [ ] **Step 1: Write failing exact-copy and publication-gate tests**

Create `src/content/brand-content.test.ts` and lock the complete `brand` object,
both complete ordered audience capability lists, all three outcome records, all
five process descriptions with `output: null`, and the corrected founder field
names and nullable values. Copy every expected string from the approved design
specification verbatim.

Create `src/content/possibilities.test.ts` with a fully verified helper and
prove all of these boundaries:

- only `Studio Concept`, `Prototype`, `In Development`, and `Client Work` pass
  `isPossibilityStatus`;
- `isPublishablePossibility` accepts `unknown` and safely rejects null,
  non-objects, unrecognised runtime statuses, unapproved entries, whitespace-only
  public strings, and missing or false verification flags;
- one verified entry and two unverified entries keep the route closed;
- two verified entries with distinct slugs open the supplied-data gate;
- slugs that differ only by surrounding whitespace or case count once;
- the exported launch array is empty and `canPublishPossibilities()` is false.

Create `src/content/legal.test.ts` with a complete approved fixture. Prove the
fixture passes, while every null or whitespace-only factual field, an empty
processor list, a sparse processor array, a non-array processor value, any blank
processor name, each missing or undefined page record, each missing page
approval, and each null or whitespace-only page body fails without throwing.
Call the gate with null, non-object, and partial runtime values and prove it
fails closed. Assert the launch object has all facts null, processors empty, all
page records unapproved with null bodies, and the default gate false.

Create `src/content/site.test.ts` and assert the exact primary/supporting href
order plus the absence of `/possibilities` while the empty launch gate is
closed. Extend `site-shell.test.tsx` to keep direct routes, closed-gate
navigation, focus restoration, visible focus classes, and 44px target classes
under regression coverage.

- [ ] **Step 2: Run tests and verify the content modules are missing**

Run: `pnpm test -- src/content/brand-content.test.ts src/content/possibilities.test.ts src/content/legal.test.ts src/content/site.test.ts src/components/layout/site-shell.test.tsx`

Expected: FAIL because the typed content modules do not exist.

- [ ] **Step 3: Add approved company, audience, outcome, process, and founder content**

Create `src/content/brand.ts`:

```ts
export const brand = {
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
} as const;
```

Create `src/content/audiences.ts`:

```ts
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
```

Create `src/content/outcomes.ts`:

```ts
export const outcomes = [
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
] as const;
```

Create `src/content/process.ts`:

```ts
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
```

Create `src/content/founder.ts`:

```ts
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
```

- [ ] **Step 4: Add an explicit legal-review contract with no invented facts**

Create `src/content/legal.ts`:

```ts
export type LegalReviewStatus = "unapproved" | "approved";

export interface LegalPage {
  approved: boolean;
  body: string | null;
}

export interface LegalContent {
  reviewStatus: LegalReviewStatus;
  controllerName: string | null;
  controllerContact: string | null;
  lawfulBasis: string | null;
  processors: readonly string[];
  retentionPeriod: string | null;
  rightsContact: string | null;
  accessibilityContact: string | null;
  reviewedAt: string | null;
  privacyNotice: LegalPage;
  terms: LegalPage;
  accessibilityStatement: LegalPage;
}

export const legalContent: LegalContent = {
  reviewStatus: "unapproved",
  controllerName: null,
  controllerContact: null,
  lawfulBasis: null,
  processors: [],
  retentionPeriod: null,
  rightsContact: null,
  accessibilityContact: null,
  reviewedAt: null,
  privacyNotice: { approved: false, body: null },
  terms: { approved: false, body: null },
  accessibilityStatement: { approved: false, body: null },
};

function isNonBlankString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isApprovedPage(page: unknown): boolean {
  if (!isRecord(page)) return false;

  return page.approved === true && isNonBlankString(page.body);
}

export function hasApprovedLegalContent(
  content: unknown = legalContent,
): boolean {
  if (!isRecord(content)) return false;

  const processors = content.processors;
  if (!Array.isArray(processors) || processors.length === 0) return false;

  return (
    content.reviewStatus === "approved" &&
    isNonBlankString(content.controllerName) &&
    isNonBlankString(content.controllerContact) &&
    isNonBlankString(content.lawfulBasis) &&
    Array.from(processors).every((processor) => isNonBlankString(processor)) &&
    isNonBlankString(content.retentionPeriod) &&
    isNonBlankString(content.rightsContact) &&
    isNonBlankString(content.accessibilityContact) &&
    isNonBlankString(content.reviewedAt) &&
    isApprovedPage(content.privacyNotice) &&
    isApprovedPage(content.terms) &&
    isApprovedPage(content.accessibilityStatement)
  );
}
```

This contract is intentionally incomplete at the end of Plan 1. Plan 2 replaces
only these nullable facts and page records with independently reviewed,
Godstime-approved content. The final launch gate must remain red while
`hasApprovedLegalContent()` is false.

- [ ] **Step 5: Add exact runtime status validation and an empty launch set**

Create `src/content/possibilities.ts`:

```ts
export const POSSIBILITY_STATUSES = [
  "Studio Concept",
  "Prototype",
  "In Development",
  "Client Work",
] as const;

export type PossibilityStatus = (typeof POSSIBILITY_STATUSES)[number];

export interface PossibilityVerification {
  relationshipVerified: boolean;
  claimsVerified: boolean;
  publicationAuthorised: boolean;
}

export interface PossibilitySignal {
  slug: string;
  title: string;
  status: PossibilityStatus;
  summary: string;
  relationship: string;
  approved: boolean;
  verification: PossibilityVerification;
}

export const possibilitySignals: readonly PossibilitySignal[] = [];

export function isPossibilityStatus(
  value: unknown,
): value is PossibilityStatus {
  return (
    typeof value === "string" &&
    POSSIBILITY_STATUSES.some((status) => status === value)
  );
}

function isNonBlankString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isPublishablePossibility(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;

  const signal = value as Partial<PossibilitySignal>;
  const verification = signal.verification;

  return (
    signal.approved === true &&
    isPossibilityStatus(signal.status) &&
    isNonBlankString(signal.slug) &&
    isNonBlankString(signal.title) &&
    isNonBlankString(signal.summary) &&
    isNonBlankString(signal.relationship) &&
    verification?.relationshipVerified === true &&
    verification.claimsVerified === true &&
    verification.publicationAuthorised === true
  );
}

export function canPublishPossibilities(
  signals: readonly PossibilitySignal[] = possibilitySignals,
): boolean {
  const slugs = new Set(
    signals
      .filter(isPublishablePossibility)
      .map((signal) => signal.slug.trim().toLowerCase()),
  );
  return slugs.size >= 2;
}
```

Create `src/content/site.ts`:

```ts
import { canPublishPossibilities } from "./possibilities";

export type SiteHref =
  | "/for-founders"
  | "/for-businesses"
  | "/how-we-create"
  | "/about"
  | "/possibilities"
  | "/apply"
  | "/privacy"
  | "/terms"
  | "/accessibility";

export interface SiteRoute {
  href: SiteHref;
  label: string;
  description: string;
}

const possibilityRoute: SiteRoute = {
  href: "/possibilities",
  label: "Possibilities",
  description: "Explore honestly labelled concepts, prototypes, and verified work.",
};

export const primaryRoutes: readonly SiteRoute[] = [
  {
    href: "/for-founders",
    label: "Founders",
    description: "Move from a promising idea to a useful product.",
  },
  {
    href: "/for-businesses",
    label: "Businesses",
    description: "Build a stronger digital reality for an established business.",
  },
  {
    href: "/how-we-create",
    label: "How We Create",
    description: "Understand the five-stage end-to-end partnership.",
  },
  {
    href: "/about",
    label: "About",
    description: "Meet the purpose and founder behind GT Nventionz.",
  },
  ...(canPublishPossibilities() ? [possibilityRoute] : []),
  {
    href: "/apply",
    label: "Apply",
    description: "Apply to build with GT Nventionz.",
  },
];

export const supportingRoutes: readonly SiteRoute[] = [
  {
    href: "/privacy",
    label: "Privacy",
    description: "Privacy notice and review status.",
  },
  {
    href: "/terms",
    label: "Terms",
    description: "Website terms and review status.",
  },
  {
    href: "/accessibility",
    label: "Accessibility",
    description: "Accessibility statement and review status.",
  },
];
```

- [ ] **Step 6: Replace duplicated navigation arrays with `primaryRoutes` and `supportingRoutes`**

In `src/components/layout/site-header.tsx` and `mobile-navigation.tsx`, import:

```ts
import { primaryRoutes } from "@/content/site";
```

Delete both local `routes` declarations. In `site-header.tsx`, replace the route loop with:

```tsx
{primaryRoutes
  .filter((route) => route.href !== "/apply")
  .map((route) => (
    <Link
      key={route.href}
      href={route.href}
      className={navigationLinkClasses}
    >
      {route.label}
    </Link>
  ))}
```

In `mobile-navigation.tsx`, replace the route loop with:

```tsx
{primaryRoutes
  .filter((route) => route.href !== "/apply")
  .map((route) => (
    <SheetClose asChild key={route.href}>
      <Link
        href={route.href}
        className={navigationLinkClasses}
      >
        {route.label}
      </Link>
    </SheetClose>
  ))}
```

In `src/components/layout/site-footer.tsx`, import:

```ts
import { supportingRoutes } from "@/content/site";
```

Replace the local `supporting` declaration and loop with:

```tsx
{supportingRoutes.map((route) => (
  <Link
    key={route.href}
    href={route.href}
    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm outline-none hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring"
  >
    {route.label}
  </Link>
))}
```

- [ ] **Step 7: Run content tests and checks**

Run:

```bash
pnpm test -- src/content/brand-content.test.ts src/content/possibilities.test.ts src/content/legal.test.ts src/content/site.test.ts src/components/layout/site-shell.test.tsx
pnpm typecheck
pnpm lint
```

Expected: publication gates, the explicit unapproved legal-content gate, and the launch route list pass; shell regression remains green.

- [ ] **Step 8: Commit the typed content foundation**

```bash
git add src/content src/components/layout docs/superpowers/plans/2026-07-23-gt-nventionz-brand-experience-implementation.md
git commit -s -m "feat: add verified brand content contracts" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

### Task 5: Persist audience intent for the two equal conversion paths

**Files:**
- Create: `src/lib/audience.ts`
- Create: `src/lib/audience.test.ts`
- Create: `src/components/audience/audience-preference-provider.tsx`
- Create: `src/components/audience/audience-preference-provider.test.tsx`
- Create: `src/components/audience/audience-path-link.tsx`
- Create: `src/components/audience/audience-apply-link.tsx`
- Create: `src/components/audience/audience-gateway.tsx`
- Create: `src/components/audience/audience-gateway.test.tsx`
- Modify: `src/content/site.ts`
- Modify: `src/content/site.test.ts`
- Modify: `src/components/layout/site-shell.tsx`
- Modify: `src/components/layout/site-shell.test.tsx`
- Modify: `src/components/layout/site-header.tsx`
- Modify: `src/components/layout/mobile-navigation.tsx`

**Interfaces:**
- Consumes: Shark `Button`, Next `Link`, and the founder/business content model.
- Produces: `AUDIENCE_PATHS`, `AudiencePath`, `AUDIENCE_SESSION_KEY`, `isAudiencePath(value)`, `applicationHref(audience)`, `AudiencePreferenceProvider`, `useAudiencePreference()`, `AudiencePathLink`, `AudienceApplyLink`, and `AudienceGateway`.

`sessionStorage` is an optional same-tab cache, not a conversion dependency.
Every render starts with the generic `/apply` destination and restores a valid
stored path in `useEffect`. A direct URL visit does not infer a path from the
route, operating system, referrer, or page copy. Task 6 page CTAs pass an
explicit path. The future `/apply` route may read a query value only after
validating it with `isAudiencePath`, and must treat the result as a UX hint.

- [ ] **Step 1: Write failing audience URL and session-state tests**

Create `src/lib/audience.test.ts`:

```ts
import {
  applicationHref,
  AUDIENCE_PATHS,
  AUDIENCE_SESSION_KEY,
  isAudiencePath,
} from "./audience";

describe("audience contract", () => {
  it("recognises only the two supported paths", () => {
    expect(AUDIENCE_PATHS).toEqual(["founder", "business"]);
    expect(isAudiencePath("founder")).toBe(true);
    expect(isAudiencePath("business")).toBe(true);
    expect(isAudiencePath("visitor")).toBe(false);
    expect(isAudiencePath(null)).toBe(false);
  });

  it("exports the audience session key", () => {
    expect(AUDIENCE_SESSION_KEY).toBe("gt-audience-path");
  });

  it("creates path-aware application URLs without inventing a default", () => {
    expect(applicationHref(null)).toBe("/apply");
    expect(applicationHref("founder")).toBe("/apply?audience=founder");
    expect(applicationHref("business")).toBe("/apply?audience=business");
  });
});
```

Create `src/components/audience/audience-preference-provider.test.tsx`:

```tsx
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { AUDIENCE_SESSION_KEY } from "@/lib/audience";
import { AudienceApplyLink } from "./audience-apply-link";
import { AudiencePathLink } from "./audience-path-link";
import {
  AudiencePreferenceProvider,
  useAudiencePreference,
} from "./audience-preference-provider";

describe("AudiencePreferenceProvider", () => {
  it("records a choice and updates shared application links", async () => {
    const user = userEvent.setup();
    render(
      <AudiencePreferenceProvider>
        <AudiencePathLink audience="founder" href="/for-founders">
          I have an idea
        </AudiencePathLink>
        <AudienceApplyLink>Apply</AudienceApplyLink>
        <AudienceApplyLink audience="business">Apply as business</AudienceApplyLink>
      </AudiencePreferenceProvider>,
    );

    expect(screen.getByRole("link", { name: "Apply" })).toHaveAttribute("href", "/apply");
    await user.click(screen.getByRole("link", { name: "I have an idea" }));
    expect(window.sessionStorage.getItem(AUDIENCE_SESSION_KEY)).toBe("founder");
    expect(screen.getByRole("link", { name: "Apply" })).toHaveAttribute(
      "href",
      "/apply?audience=founder",
    );
    expect(screen.getByRole("link", { name: "Apply as business" })).toHaveAttribute(
      "href",
      "/apply?audience=business",
    );
  });

  it("restores a pre-seeded choice after the generic initial render", async () => {
    const observedHrefs: string[] = [];
    window.sessionStorage.setItem(AUDIENCE_SESSION_KEY, "business");

    function Probe() {
      const { applyHref } = useAudiencePreference();
      observedHrefs.push(applyHref);
      return <span>{applyHref}</span>;
    }

    render(
      <AudiencePreferenceProvider>
        <Probe />
      </AudiencePreferenceProvider>,
    );

    expect(observedHrefs[0]).toBe("/apply");
    await waitFor(() => {
      expect(screen.getByText("/apply?audience=business")).toBeInTheDocument();
    });
  });

  it("updates React state when session storage writes throw", async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage blocked", "SecurityError");
    });
    render(
      <AudiencePreferenceProvider>
        <AudiencePathLink audience="founder" href="/for-founders">
          I have an idea
        </AudiencePathLink>
        <AudienceApplyLink>Apply</AudienceApplyLink>
      </AudiencePreferenceProvider>,
    );

    await user.click(screen.getByRole("link", { name: "I have an idea" }));
    expect(screen.getByRole("link", { name: "Apply" })).toHaveAttribute(
      "href",
      "/apply?audience=founder",
    );
  });

  it("keeps the generic path when session storage reads throw", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Storage blocked", "SecurityError");
    });
    render(
      <AudiencePreferenceProvider>
        <AudienceApplyLink>Apply</AudienceApplyLink>
      </AudiencePreferenceProvider>,
    );

    expect(screen.getByRole("link", { name: "Apply" })).toHaveAttribute(
      "href",
      "/apply",
    );
  });

  it("preserves caller cancellation for path and explicit Apply links", async () => {
    const user = userEvent.setup();
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    render(
      <AudiencePreferenceProvider>
        <AudiencePathLink
          audience="founder"
          href="/for-founders"
          onClick={(event) => event.preventDefault()}
        >
          I have an idea
        </AudiencePathLink>
        <AudienceApplyLink>Apply</AudienceApplyLink>
        <AudienceApplyLink
          audience="business"
          onClick={(event) => event.preventDefault()}
        >
          Apply as business
        </AudienceApplyLink>
      </AudiencePreferenceProvider>,
    );

    expect(
      screen.getByRole("link", { name: "Apply as business" }),
    ).toHaveAttribute("href", "/apply?audience=business");
    await user.click(screen.getByRole("link", { name: "I have an idea" }));
    await user.click(
      screen.getByRole("link", { name: "Apply as business" }),
    );

    expect(setItem).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Apply" })).toHaveAttribute(
      "href",
      "/apply",
    );
  });

  it("persists a non-cancelled explicit application choice", async () => {
    const user = userEvent.setup();
    render(
      <AudiencePreferenceProvider>
        <AudienceApplyLink>Apply</AudienceApplyLink>
        <AudienceApplyLink audience="business">
          Apply as business
        </AudienceApplyLink>
      </AudiencePreferenceProvider>,
    );

    await user.click(
      screen.getByRole("link", { name: "Apply as business" }),
    );
    expect(window.sessionStorage.getItem(AUDIENCE_SESSION_KEY)).toBe("business");
    expect(screen.getByRole("link", { name: "Apply" })).toHaveAttribute(
      "href",
      "/apply?audience=business",
    );
  });
});
```

- [ ] **Step 2: Run tests and verify the audience contract is absent**

Run: `pnpm test -- src/lib/audience.test.ts src/components/audience/audience-preference-provider.test.tsx src/components/audience/audience-gateway.test.tsx src/content/site.test.ts src/components/layout/site-shell.test.tsx`

Expected: FAIL because the audience modules and explicit route metadata do not
exist.

- [ ] **Step 3: Implement the shared audience types and session provider**

Create `src/lib/audience.ts`:

```ts
export const AUDIENCE_PATHS = ["founder", "business"] as const;
export type AudiencePath = (typeof AUDIENCE_PATHS)[number];
export const AUDIENCE_SESSION_KEY = "gt-audience-path";

export function isAudiencePath(value: unknown): value is AudiencePath {
  return typeof value === "string" && AUDIENCE_PATHS.includes(value as AudiencePath);
}

export function applicationHref(
  audience: AudiencePath | null,
): "/apply" | `/apply?audience=${AudiencePath}` {
  return audience ? `/apply?audience=${audience}` : "/apply";
}
```

Create `src/components/audience/audience-preference-provider.tsx`:

```tsx
"use client";

import {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  applicationHref,
  AUDIENCE_SESSION_KEY,
  isAudiencePath,
  type AudiencePath,
} from "@/lib/audience";

export interface AudiencePreferenceValue {
  audience: AudiencePath | null;
  chooseAudience: (audience: AudiencePath) => void;
  applyHref: "/apply" | `/apply?audience=${AudiencePath}`;
}

const AudiencePreferenceContext = createContext<AudiencePreferenceValue | null>(null);

export function AudiencePreferenceProvider({ children }: PropsWithChildren) {
  const [audience, setAudience] = useState<AudiencePath | null>(null);

  useEffect(() => {
    try {
      const stored = window.sessionStorage.getItem(AUDIENCE_SESSION_KEY);
      if (isAudiencePath(stored)) {
        // The generic server render is deliberate; restore only after mount.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAudience(stored);
      }
    } catch {
      // Storage is optional. Keep the generic server-first state.
    }
  }, []);

  const value = useMemo<AudiencePreferenceValue>(
    () => ({
      audience,
      chooseAudience(nextAudience) {
        setAudience(nextAudience);
        try {
          window.sessionStorage.setItem(AUDIENCE_SESSION_KEY, nextAudience);
        } catch {
          // React state remains the conversion source of truth.
        }
      },
      applyHref: applicationHref(audience),
    }),
    [audience],
  );

  return (
    <AudiencePreferenceContext.Provider value={value}>
      {children}
    </AudiencePreferenceContext.Provider>
  );
}

export function useAudiencePreference(): AudiencePreferenceValue {
  const value = useContext(AudiencePreferenceContext);
  if (!value) {
    throw new Error("useAudiencePreference must be used inside AudiencePreferenceProvider");
  }
  return value;
}
```

- [ ] **Step 4: Implement path-recording and path-aware links**

Create `src/components/audience/audience-path-link.tsx`:

```tsx
"use client";

import Link, { type LinkProps } from "next/link";
import type { AnchorHTMLAttributes, PropsWithChildren } from "react";
import type { AudiencePath } from "@/lib/audience";
import { useAudiencePreference } from "./audience-preference-provider";

type AudiencePathLinkProps = PropsWithChildren<
  LinkProps &
    Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & {
      audience: AudiencePath;
    }
>;

export function AudiencePathLink({
  audience,
  children,
  onClick,
  ...props
}: AudiencePathLinkProps) {
  const { chooseAudience } = useAudiencePreference();

  return (
    <Link
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) chooseAudience(audience);
      }}
    >
      {children}
    </Link>
  );
}
```

Create `src/components/audience/audience-apply-link.tsx`:

```tsx
"use client";

import Link from "next/link";
import type {
  ComponentProps,
  MouseEventHandler,
  ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import { applicationHref, type AudiencePath } from "@/lib/audience";
import { useAudiencePreference } from "./audience-preference-provider";

type AudienceApplyLinkProps = Omit<
  ComponentProps<typeof Button>,
  "asChild" | "onClick"
> & {
  children: ReactNode;
  audience?: AudiencePath;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
};

export function AudienceApplyLink({
  audience,
  children,
  onClick,
  ...buttonProps
}: AudienceApplyLinkProps) {
  const { applyHref, chooseAudience } = useAudiencePreference();
  const href = audience ? applicationHref(audience) : applyHref;

  return (
    <Button asChild {...buttonProps}>
      <Link
        href={href}
        onClick={(event) => {
          onClick?.(event);
          if (audience && !event.defaultPrevented) {
            chooseAudience(audience);
          }
        }}
      >
        {children}
      </Link>
    </Button>
  );
}
```

Create `src/components/audience/audience-gateway.tsx`:

```tsx
"use client";

import { ArrowUpRight } from "lucide-react";
import { audiences } from "@/content/audiences";
import { AUDIENCE_PATHS } from "@/lib/audience";
import { AudiencePathLink } from "./audience-path-link";

export function AudienceGateway() {
  return (
    <div
      data-testid="audience-gateway"
      className="grid overflow-hidden rounded-[2rem] border border-border bg-surface md:grid-cols-2"
    >
      {AUDIENCE_PATHS.map((path) => {
        const audience = audiences[path];
        return (
          <AudiencePathLink
            key={path}
            audience={path}
            href={audience.href}
            className="group min-h-64 border-border p-7 outline-none transition-colors hover:bg-surface-alt focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring md:p-10 md:[&:first-child]:border-r"
          >
            <span className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
              {audience.eyebrow}
            </span>
            <h3 className="mt-5 max-w-lg text-3xl font-medium">{audience.headline}</h3>
            <span className="mt-10 inline-flex min-h-11 items-center gap-2 font-medium">
              {audience.label}
              <ArrowUpRight aria-hidden="true" className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
            </span>
          </AudiencePathLink>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 5: Make the shared shell own audience state and replace generic Apply links**

Add explicit `audience: "founder"` and `audience: "business"` metadata to
those two `primaryRoutes` entries and encode the pairing in the `SiteRoute`
type. Do not derive a path from `href`, route position, label, or fallback.
Desktop and mobile navigation must both map only `primaryRoutes`, rendering
entries with explicit audience metadata through `AudiencePathLink` and every
other entry through ordinary Next `Link`. Keep the gated Possibilities route
absent; Task 5 must not add it.

In `src/components/layout/site-shell.tsx`, add:

```ts
import { AudiencePreferenceProvider } from "@/components/audience/audience-preference-provider";
```

Wrap the shell fragment returned by `SiteShell` with the provider:

```tsx
<AudiencePreferenceProvider>
  <SkipNavLink id="main-content">Skip to content</SkipNavLink>
  <SiteHeader initialTheme={initialTheme} />
  <SkipNavContent asChild id="main-content">
    <main data-testid="site-main">{children}</main>
  </SkipNavContent>
  <SiteFooter />
</AudiencePreferenceProvider>
```

Keep `src/app/layout.tsx` rendering one `<SiteShell initialTheme={theme}>{children}</SiteShell>` without an additional provider. This makes every production and isolated `SiteShell` render satisfy the same context contract.

In `site-header.tsx`, import `AudienceApplyLink`, remove the old Shark Button import, and replace its Apply block with:

```tsx
<AudienceApplyLink size="xl" pill className="hidden min-h-11 lg:inline-flex">
  Apply
</AudienceApplyLink>
```

In `mobile-navigation.tsx`, import `useAudiencePreference`, read `applyHref`, and set the existing Shark-wrapped mobile Apply `Link` to `href={applyHref}`.

Extend `site-shell.test.tsx` to choose Founder and Business through the rendered
navigation controls and prove that the shared desktop and mobile Apply
destinations update. Retain the existing keyboard-operated Sheet, focus-ring,
closed-Possibilities, and 44px practical target assertions. Add a gateway
component test for its two explicit URLs and focus/target classes.

- [ ] **Step 6: Run audience and shell regressions**

Run:

```bash
pnpm test -- src/lib/audience.test.ts src/components/audience/audience-preference-provider.test.tsx src/components/audience/audience-gateway.test.tsx src/content/site.test.ts src/components/layout/site-shell.test.tsx
pnpm typecheck
pnpm lint
```

Expected: path selection updates application URLs and best-effort
`sessionStorage`; pre-seeded restore occurs after mount; blocked storage and
cancelled links do not break or mutate the choice; explicit Apply links retain
their explicit href; shell focus, keyboard, target-size, shared-state, and
closed-Possibilities tests remain green.

- [ ] **Step 7: Commit the two-path audience state**

```bash
git add src/lib/audience.ts src/lib/audience.test.ts src/components/audience \
  src/components/layout src/content/site.ts src/content/site.test.ts \
  docs/superpowers/plans/2026-07-23-gt-nventionz-brand-experience-implementation.md
git commit -s -m "feat: persist founder and business pathways" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

### Task 6: Implement every server-rendered narrative route and the gated Possibilities route

The route truthfulness and accessibility correction is binding for this task:

- `SiteShell` owns the only `<main>` landmark. The Task 6 homepage placeholder
  remains a non-main section with its approved H1.
- Route H1s are the two approved audience headlines, `How We Create`,
  `About GT Nventionz`, and the three supporting route names.
- Founder and business routes render only their approved message, complete
  capability list, and an `Apply to build with us` CTA with an explicit
  audience query.
- Process and About routes render only exact content contract fields. Null
  outputs, collaborator selection, and portrait fields render nothing.
- Each legal page uses only its own approved flag and non-blank body. The
  aggregate legal gate remains a separate production launch check. A blocked
  page says only `This content is not approved for publication.`
- The default Possibilities route calls `notFound()`. Its pure view accepts
  injected verified signals for isolated rendering tests.
- Every route exports truthful page-specific metadata and remains a synchronous
  Server Component. Supporting route descriptions are
  `Application-data processing, retention, and contact rights.`,
  `Website and engagement boundaries.`, and
  `Accessibility intent and feedback route.`

**Files:**
- Modify: `src/app/page.tsx`
- Modify: `src/app/page.test.tsx`
- Create: `src/components/shared/editorial-page.tsx`
- Create: `src/components/shared/legal-review-page.tsx`
- Create: `src/app/for-founders/page.tsx`
- Create: `src/app/for-businesses/page.tsx`
- Create: `src/app/how-we-create/page.tsx`
- Create: `src/app/about/page.tsx`
- Create: `src/app/possibilities/page.tsx`
- Create: `src/app/privacy/page.tsx`
- Create: `src/app/terms/page.tsx`
- Create: `src/app/accessibility/page.tsx`
- Create: `src/app/not-found.tsx`
- Create: `src/app/static-routes.test.tsx`

**Interfaces:**
- Consumes: typed content modules, `AudienceApplyLink`, and `canPublishPossibilities()`.
- Produces: `/for-founders`, `/for-businesses`, `/how-we-create`, `/about`, conditionally `/possibilities`, `/privacy`, `/terms`, `/accessibility`, and the branded Next.js not-found boundary.

- [ ] **Step 1: Write failing route-content tests**

Create `src/app/static-routes.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { AudiencePreferenceProvider } from "@/components/audience/audience-preference-provider";
import { SiteShell } from "@/components/layout/site-shell";
import { LegalReviewPage } from "@/components/shared/legal-review-page";
import { audiences } from "@/content/audiences";
import { hasApprovedLegalContent } from "@/content/legal";
import type { PossibilitySignal } from "@/content/possibilities";
import AboutPage from "./about/page";
import AccessibilityPage from "./accessibility/page";
import ForBusinessesPage from "./for-businesses/page";
import ForFoundersPage from "./for-founders/page";
import HowWeCreatePage from "./how-we-create/page";
import NotFound from "./not-found";
import PossibilitiesPage, { PossibilitiesView } from "./possibilities/page";
import PrivacyPage from "./privacy/page";
import TermsPage from "./terms/page";

const navigation = vi.hoisted(() => {
  const sentinel = { kind: "local-not-found-sentinel" };

  return {
    sentinel,
    notFound: vi.fn((): never => {
      throw sentinel;
    }),
  };
});

vi.mock("next/navigation", () => ({ notFound: navigation.notFound }));

function renderRoute(route: React.ReactNode) {
  return render(<AudiencePreferenceProvider>{route}</AudiencePreferenceProvider>);
}

const verifiedPossibility = (slug: string): PossibilitySignal => ({
  slug,
  title: `Verified ${slug}`,
  status: "Studio Concept",
  summary: `Verified summary for ${slug}.`,
  relationship: "Created by GT Nventionz.",
  approved: true,
  verification: {
    relationshipVerified: true,
    claimsVerified: true,
    publicationAuthorised: true,
  },
});

describe("narrative routes", () => {
  afterEach(() => {
    navigation.notFound.mockClear();
  });

  it.each([
    [<ForFoundersPage />, audiences.founder.headline],
    [<ForBusinessesPage />, audiences.business.headline],
    [<HowWeCreatePage />, "How We Create"],
    [<AboutPage />, "About GT Nventionz"],
    [<PrivacyPage />, "Privacy"],
    [<TermsPage />, "Terms"],
    [<AccessibilityPage />, "Accessibility"],
  ])("renders exactly one approved page heading", (page, heading) => {
    renderRoute(page);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
  });

  it("keeps SiteShell as the only main landmark", () => {
    render(<SiteShell initialTheme="light"><ForFoundersPage /></SiteShell>);
    expect(screen.getAllByRole("main")).toHaveLength(1);
  });

  it.each([
    [<ForFoundersPage />, "/apply?audience=founder"],
    [<ForBusinessesPage />, "/apply?audience=business"],
  ])("renders the exact path-specific CTA", (page, href) => {
    renderRoute(page);
    expect(screen.getByRole("link", { name: "Apply to build with us" }))
      .toHaveAttribute("href", href);
  });

  it("uses framework notFound control flow for the closed default route", () => {
    let thrown: unknown;
    try {
      PossibilitiesPage();
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBe(navigation.sentinel);
    expect(navigation.notFound).toHaveBeenCalledOnce();
  });

  it("renders the pure view from two injected verified fixtures", () => {
    render(
      <PossibilitiesView
        signals={[verifiedPossibility("one"), verifiedPossibility("two")]}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Possibilities" }))
      .toBeInTheDocument();
  });

  it("omits both output elements and labels for null process outputs", () => {
    const { container } = renderRoute(<HowWeCreatePage />);
    expect(screen.queryByText(/^Output:/)).not.toBeInTheDocument();
    expect(container.querySelector("[data-process-output]")).not.toBeInTheDocument();
  });

  it.each([
    [<PrivacyPage />, "Privacy"],
    [<TermsPage />, "Terms"],
    [<AccessibilityPage />, "Accessibility"],
  ])("renders only the factual blocked status for %s", (page, heading) => {
    renderRoute(page);
    expect(screen.getByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
    expect(screen.getByText("This content is not approved for publication.")).toBeInTheDocument();
    expect(screen.queryByText(/controller|processor|jurisdiction|feedback contact/i)).not.toBeInTheDocument();
  });

  it("publishes one independently approved legal page without the aggregate gate", () => {
    expect(hasApprovedLegalContent()).toBe(false);
    render(
      <LegalReviewPage
        title="Privacy"
        page={{ approved: true, body: "Approved privacy body." }}
      />,
    );
    expect(screen.getByText("Approved privacy body.")).toBeInTheDocument();
  });

  it("gives the branded not-found boundary exactly one H1", () => {
    render(<NotFound />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  // Also assert every route metadata export, article root, approved capability
  // list, founder nullable-field omission, and synchronous component result.
});
```

- [ ] **Step 2: Run the route tests and verify the route modules are absent**

Run: `pnpm exec vitest run src/app/static-routes.test.tsx src/app/page.test.tsx`

Expected: FAIL because the narrative route files do not exist.

- [ ] **Step 3: Add the reusable editorial route layout**

Create `src/components/shared/editorial-page.tsx`:

```tsx
import type { ReactNode } from "react";

interface EditorialPageProps {
  eyebrow?: string;
  title: string;
  introduction?: string;
  children?: ReactNode;
}

export function EditorialPage({
  eyebrow,
  title,
  introduction,
  children,
}: EditorialPageProps) {
  return (
    <article className="relative mx-auto max-w-[90rem] px-5 py-20 md:px-8 md:py-28">
      <header className="max-w-4xl">
        {eyebrow ? (
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">{eyebrow}</p>
        ) : null}
        <h1 className="mt-6 text-5xl font-medium leading-[0.96] sm:text-6xl lg:text-8xl">
          {title}
        </h1>
        {introduction ? (
          <p className="mt-8 max-w-2xl text-lg leading-8 text-muted-foreground md:text-xl">
            {introduction}
          </p>
        ) : null}
      </header>
      {children ? <div className="mt-20 grid gap-8">{children}</div> : null}
    </article>
  );
}

export function EditorialSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-5 border-t border-border py-10 md:grid-cols-[minmax(14rem,0.7fr)_1.6fr]">
      <h2 className="text-2xl font-medium">{title}</h2>
      <div className="max-w-3xl space-y-5 text-base leading-7 text-muted-foreground">
        {children}
      </div>
    </section>
  );
}
```

- [ ] **Step 4: Add the two audience routes**

Create `src/app/for-founders/page.tsx`:

```tsx
import { AudienceApplyLink } from "@/components/audience/audience-apply-link";
import { EditorialPage } from "@/components/shared/editorial-page";
import { audiences } from "@/content/audiences";

export default function ForFoundersPage() {
  const content = audiences.founder;

  return (
    <EditorialPage
      eyebrow={content.eyebrow}
      title={content.headline}
      introduction={content.message}
    >
      <ul className="grid gap-3">
        {content.needs.map((need) => <li key={need}>{need}</li>)}
      </ul>
      <AudienceApplyLink
        audience="founder"
        className="min-h-11 w-fit"
        size="xl"
        pill
      >
        Apply to build with us
      </AudienceApplyLink>
    </EditorialPage>
  );
}
```

Create `src/app/for-businesses/page.tsx`:

```tsx
import { AudienceApplyLink } from "@/components/audience/audience-apply-link";
import { EditorialPage } from "@/components/shared/editorial-page";
import { audiences } from "@/content/audiences";

export default function ForBusinessesPage() {
  const content = audiences.business;

  return (
    <EditorialPage
      eyebrow={content.eyebrow}
      title={content.headline}
      introduction={content.message}
    >
      <ul className="grid gap-3">
        {content.needs.map((need) => <li key={need}>{need}</li>)}
      </ul>
      <AudienceApplyLink
        audience="business"
        className="min-h-11 w-fit"
        size="xl"
        pill
      >
        Apply to build with us
      </AudienceApplyLink>
    </EditorialPage>
  );
}
```

- [ ] **Step 5: Add process and founder-led company routes**

Create `src/app/how-we-create/page.tsx`:

```tsx
import { EditorialPage, EditorialSection } from "@/components/shared/editorial-page";
import { creationProcess } from "@/content/process";

export default function HowWeCreatePage() {
  return (
    <EditorialPage
      title="How We Create"
    >
      {creationProcess.map((stage) => (
        <EditorialSection key={stage.id} title={`${stage.index} · ${stage.title}`}>
          <p>{stage.description}</p>
          {stage.output ? (
            <p data-process-output className="font-medium text-foreground">
              {stage.output}
            </p>
          ) : null}
        </EditorialSection>
      ))}
    </EditorialPage>
  );
}
```

Create `src/app/about/page.tsx`:

```tsx
import Image from "next/image";
import { EditorialPage, EditorialSection } from "@/components/shared/editorial-page";
import { brand } from "@/content/brand";
import { founder } from "@/content/founder";

export default function AboutPage() {
  return (
    <EditorialPage
      title="About GT Nventionz"
      introduction={brand.purpose}
    >
      <EditorialSection title={`${founder.name}, ${founder.role}`}>
        <p>{founder.conviction}</p>
        <p>{founder.directResponsibility}</p>
        <p>{founder.projectSelectivity}</p>
        {founder.collaboratorSelection ? (
          <p>{founder.collaboratorSelection}</p>
        ) : null}
        {founder.portrait ? (
          <Image src={founder.portrait} alt={founder.name} fill />
        ) : null}
      </EditorialSection>
    </EditorialPage>
  );
}
```

- [ ] **Step 6: Add truthful supporting pages and branded recovery**

Create `src/components/shared/legal-review-page.tsx`:

```tsx
import type { LegalPage } from "@/content/legal";
import { EditorialPage } from "./editorial-page";

const BLOCKED_STATUS = "This content is not approved for publication.";
const ENGAGEMENT_BOUNDARY =
  "A submission is an application for review, not an implied commitment, quote, or guaranteed engagement.";

function isReviewedFact(value: string | null): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function LegalReviewPage({
  title,
  page,
  facts = [],
  includeEngagementBoundary = false,
}: {
  title: "Privacy" | "Terms" | "Accessibility";
  page: LegalPage;
  facts?: readonly (string | null)[];
  includeEngagementBoundary?: boolean;
}) {
  const body = page.approved && page.body?.trim() ? page.body : null;

  return (
    <EditorialPage title={title} introduction={body ?? BLOCKED_STATUS}>
      {body ? (
        <>
          {facts.filter(isReviewedFact).map((fact) => <p key={fact}>{fact}</p>)}
          {includeEngagementBoundary ? <p>{ENGAGEMENT_BOUNDARY}</p> : null}
        </>
      ) : null}
    </EditorialPage>
  );
}
```

The factual fallback is the only approved blocked-state copy. Do not add
application-processing, legal, controller, jurisdiction, rights, or
accessibility claims before the corresponding page record and complete legal
contract are independently approved. Do not call `hasApprovedLegalContent()`
from this view; that function remains the aggregate production gate.

Create `src/app/privacy/page.tsx`:

```tsx
import { LegalReviewPage } from "@/components/shared/legal-review-page";
import { legalContent } from "@/content/legal";

export default function PrivacyPage() {
  return (
    <LegalReviewPage
      title="Privacy"
      page={legalContent.privacyNotice}
      facts={[
        legalContent.controllerName,
        legalContent.controllerContact,
        legalContent.lawfulBasis,
        ...legalContent.processors,
        legalContent.retentionPeriod,
        legalContent.rightsContact,
        legalContent.reviewedAt,
      ]}
    />
  );
}
```

Create `src/app/terms/page.tsx`:

```tsx
import { LegalReviewPage } from "@/components/shared/legal-review-page";
import { legalContent } from "@/content/legal";

export default function TermsPage() {
  return (
    <LegalReviewPage
      title="Terms"
      page={legalContent.terms}
      facts={[legalContent.reviewedAt]}
      includeEngagementBoundary
    />
  );
}
```

Create `src/app/accessibility/page.tsx`:

```tsx
import { LegalReviewPage } from "@/components/shared/legal-review-page";
import { legalContent } from "@/content/legal";

export default function AccessibilityPage() {
  return (
    <LegalReviewPage
      title="Accessibility"
      page={legalContent.accessibilityStatement}
      facts={[legalContent.accessibilityContact, legalContent.reviewedAt]}
    />
  );
}
```

Create `src/app/not-found.tsx`:

```tsx
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <article className="mx-auto flex min-h-[70vh] max-w-[90rem] flex-col justify-center px-5 py-20 md:px-8">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">404</p>
      <h1 className="mt-5 max-w-4xl text-5xl font-medium sm:text-7xl">
        Page not found
      </h1>
      <Button asChild size="xl" pill className="mt-9 min-h-11 w-fit">
        <Link href="/">Return home</Link>
      </Button>
    </article>
  );
}
```

- [ ] **Step 7: Add the route that remains inaccessible until the evidence gate passes**

Create `src/app/possibilities/page.tsx`:

```tsx
import { notFound } from "next/navigation";
import { EditorialPage } from "@/components/shared/editorial-page";
import {
  canPublishPossibilities,
  isPublishablePossibility,
  possibilitySignals,
  type PossibilitySignal,
} from "@/content/possibilities";

export function PossibilitiesView({
  signals,
}: {
  signals: readonly PossibilitySignal[];
}) {
  return (
    <EditorialPage title="Possibilities">
      <div className="grid gap-5 md:grid-cols-2">
        {signals.map((signal) => (
          <article key={signal.slug} className="rounded-3xl border border-border bg-surface p-7">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
              {signal.status}
            </p>
            <h2 className="mt-4 text-3xl font-medium">{signal.title}</h2>
            <p className="mt-4 text-muted-foreground">{signal.summary}</p>
            <p className="mt-6 text-sm">{signal.relationship}</p>
          </article>
        ))}
      </div>
    </EditorialPage>
  );
}

export default function PossibilitiesPage() {
  if (!canPublishPossibilities()) {
    notFound();
  }

  return (
    <PossibilitiesView
      signals={possibilitySignals.filter(isPublishablePossibility)}
    />
  );
}
```

- [ ] **Step 8: Run route tests, build, and check that `/possibilities` is omitted from navigation**

Run:

```bash
pnpm exec vitest run src/app/page.test.tsx src/app/static-routes.test.tsx src/content/site.test.ts
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

Expected: the narrative headings pass; a null process output renders neither an
element nor an `Output:` label; the default Possibilities route calls
`notFound()` and renders no Possibilities content; each legal route renders only
the exact factual blocked status; the route list excludes `/possibilities`;
and the build lists the server-rendered narrative routes plus the not-found
boundary. Every route also exports page-specific metadata. Because the root
reads the explicit theme cookie, these routes are
dynamically rendered rather than prerendered.

- [ ] **Step 9: Commit the complete narrative route set**

```bash
git add docs/superpowers/plans/2026-07-23-gt-nventionz-brand-experience-implementation.md src/app src/components/shared
git commit -s -m "feat: add truthful narrative routes" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

### Task 7: Compose the complete responsive homepage without depending on motion

**Files:**
- Create: `src/components/home/homepage-sections.tsx`
- Create: `src/app/theme-tokens.test.ts`
- Replace: `src/app/page.tsx`
- Replace: `src/app/page.test.tsx`
- Modify: `src/app/globals.css`
- Modify: `src/components/audience/audience-gateway.tsx`
- Modify: `src/components/layout/site-header.tsx`
- Modify: `src/components/layout/site-shell.test.tsx`
- Modify: `src/components/theme/theme-toggle.tsx`
- Modify: `src/components/theme/theme-toggle.test.tsx`
- Modify: `docs/superpowers/plans/2026-07-23-gt-nventionz-brand-experience-implementation.md`

**Interfaces:**
- Consumes: approved brand, audience, outcome, process, founder, and Possibility Signal content; `AudienceGateway`; `AudienceApplyLink`.
- Produces: stable IDs `home-hero`, `possibility-field`, `hero-founder-path`, `hero-business-path`, `imagination-gap`, `audience-gateway-section`, `audience-gateway`, `outcome-systems`, `creation-process`, `founder-accountability`, conditionally `possibility-signal`, and `final-application-cta`.

- [ ] **Step 1: Write the failing homepage journey test**

Replace `src/app/page.test.tsx` with a comprehensive contract suite. The
following examples are the minimum assertions; the committed suite also locks
ordered outcome/process content, the static SVG anatomy, practical targets,
responsive and 200%-zoom-safe class contracts, named Ion action tokens with
programmed contrast, and every nullable omission:

```tsx
import { render, screen, within } from "@testing-library/react";
import { AudiencePreferenceProvider } from "@/components/audience/audience-preference-provider";
import { HomepageSections } from "@/components/home/homepage-sections";
import { SiteShell } from "@/components/layout/site-shell";
import type { PossibilitySignal } from "@/content/possibilities";

describe("HomePage", () => {
  it("preserves approved copy, hierarchy, links, and launch omissions", () => {
    render(
      <AudiencePreferenceProvider>
        <HomepageSections signals={[]} />
      </AudiencePreferenceProvider>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "The future needs creators." })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "The Imagination Gap" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Choose Your Path" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "What We Help Create" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "The Creation Process" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(document.querySelector("main")).not.toBeInTheDocument();
    expect(screen.getByTestId("hero-founder-path")).toHaveAttribute("href", "/for-founders");
    expect(screen.getByTestId("hero-business-path")).toHaveAttribute("href", "/for-businesses");
    expect(screen.queryByText(/^Output:/)).not.toBeInTheDocument();
    expect(document.querySelector("[data-process-output]")).not.toBeInTheDocument();
    expect(document.querySelector("[data-founder-collaborator]")).not.toBeInTheDocument();
    expect(document.querySelector("[data-founder-portrait]")).not.toBeInTheDocument();
    expect(screen.queryByTestId("possibility-signal")).not.toBeInTheDocument();
    expect(screen.queryByText(/coming soon|portfolio/i)).not.toBeInTheDocument();
  });

  it("renders a nonessential static seed-to-structure-to-two-directions SVG", () => {
    render(<AudiencePreferenceProvider><HomepageSections /></AudiencePreferenceProvider>);
    const field = screen.getByTestId("possibility-field");
    expect(field.tagName).toBe("svg");
    expect(field).toHaveAttribute("data-motion", "static");
    expect(field).toHaveAttribute("aria-hidden", "true");
    expect(field).toHaveAttribute("focusable", "false");
    expect(field.querySelectorAll("[data-field-node]").length).toBeGreaterThan(0);
    expect(field.querySelectorAll("[data-field-connection]").length).toBeGreaterThan(0);
    expect(field.querySelectorAll("[data-field-direction]")).toHaveLength(2);
  });

  it("shows only an injected verified Studio Concept", () => {
    const verifiedConcept = {
      slug: "directed-possibility",
      title: "Directed Possibility",
      status: "Studio Concept",
      summary: "A verified exploration of one possible digital direction.",
      relationship: "Created by GT Nventionz as a studio concept.",
      approved: true,
      verification: {
        relationshipVerified: true,
        claimsVerified: true,
        publicationAuthorised: true,
      },
    } satisfies PossibilitySignal;

    const { rerender } = render(
      <AudiencePreferenceProvider>
        <HomepageSections signals={[{ ...verifiedConcept, approved: false }]} />
      </AudiencePreferenceProvider>,
    );
    expect(screen.queryByTestId("possibility-signal")).not.toBeInTheDocument();

    rerender(
      <AudiencePreferenceProvider>
        <HomepageSections signals={[verifiedConcept]} />
      </AudiencePreferenceProvider>,
    );
    expect(screen.getByTestId("possibility-signal")).toHaveTextContent("Studio Concept");
    expect(within(screen.getByTestId("possibility-signal")).getByText("Studio Concept")).toHaveClass("text-foreground");
  });

  it("separates narrow hero geometry from shared section padding", () => {
    render(<AudiencePreferenceProvider><HomepageSections /></AudiencePreferenceProvider>);
    const hero = screen.getByTestId("home-hero");
    const heading = within(hero).getByRole("heading", { level: 1 });
    const founderAction = screen.getByTestId("hero-founder-path");

    expect(hero).toHaveClass(
      "px-3",
      "min-[360px]:px-5",
      "py-4",
      "min-[360px]:py-10",
      "[@media(max-height:32rem)]:py-1!",
    );
    expect(hero).not.toHaveClass("py-20", "md:py-28");
    expect(heading).toHaveClass(
      "break-words",
      "text-[clamp(2rem,14vw,5.75rem)]",
      "[@media(max-height:32rem)]:text-[clamp(2rem,8vw,3.25rem)]!",
    );
    expect(founderAction).toHaveClass("h-auto!", "w-full", "min-w-0", "whitespace-normal!", "sm:w-auto");
  });
});
```

- [ ] **Step 2: Run the test and verify the minimal homepage fails**

Run: `pnpm test -- src/app/page.test.tsx`

Expected: FAIL because the minimal page lacks the homepage journey and test IDs.

- [ ] **Step 3: Implement the semantic, mobile-first homepage sections**

Create `src/components/home/homepage-sections.tsx`:

```tsx
import { ArrowUpRight } from "lucide-react";
import { AudienceApplyLink } from "@/components/audience/audience-apply-link";
import { AudienceGateway } from "@/components/audience/audience-gateway";
import { AudiencePathLink } from "@/components/audience/audience-path-link";
import { Button } from "@/components/ui/button";
import { audiences } from "@/content/audiences";
import { brand } from "@/content/brand";
import { founder } from "@/content/founder";
import { outcomes } from "@/content/outcomes";
import {
  isPublishablePossibility,
  possibilitySignals,
  type PossibilitySignal,
} from "@/content/possibilities";
import { creationProcess } from "@/content/process";

const sectionFrame =
  "mx-auto w-full max-w-[90rem] px-5 md:px-8 xl:px-10";
const section = `${sectionFrame} py-20 md:py-28`;
const heroFrame =
  "mx-auto w-full max-w-[90rem] px-3 min-[360px]:px-5 md:px-8 xl:px-10";

export function HomeHero() {
  return (
    <section data-testid="home-hero" className={`${heroFrame} grid min-h-[calc(100svh-5rem)] grid-cols-1 items-center gap-8 py-4 min-[360px]:gap-12 min-[360px]:py-10 md:gap-16 md:py-12 xl:grid-cols-[minmax(0,1.08fr)_minmax(24rem,.92fr)] xl:gap-8 xl:py-16 [@media(max-height:32rem)]:py-1!`}>
      <div className="relative z-10 min-w-0">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">{brand.motto}</p>
        <h1 className="mt-3 min-w-0 max-w-[9ch] break-words text-[clamp(2rem,14vw,5.75rem)] font-medium leading-[.92] min-[360px]:mt-5 min-[360px]:leading-[.88] xl:text-[clamp(6.5rem,8vw,8.5rem)] [@media(max-height:32rem)]:mt-1! [@media(max-height:32rem)]:text-[clamp(2rem,8vw,3.25rem)]! [@media(max-height:32rem)]:leading-[.88]!">
          The future needs creators.
        </h1>
        <p className="mt-4 max-w-2xl text-[clamp(1rem,4vw,1.25rem)] leading-[1.55] text-muted-foreground min-[360px]:mt-6 md:mt-8">
          GT Nventionz awakens people to what is possible and helps them turn ambitious ideas into meaningful digital reality.
        </p>
        <div data-testid="hero-actions" className="mt-5 flex min-w-0 max-w-full flex-col gap-3 min-[360px]:mt-8 sm:flex-row md:mt-10">
          <Button asChild size="xl" pill className="h-auto! min-h-12 w-full min-w-0 max-w-full whitespace-normal! px-4 py-3 sm:w-auto sm:px-6">
            <AudiencePathLink
              audience="founder"
              href="/for-founders"
              data-testid="hero-founder-path"
            >
              {audiences.founder.label}<ArrowUpRight aria-hidden="true" size={18} />
            </AudiencePathLink>
          </Button>
          <Button
            asChild
            size="xl"
            pill
            variant="outline"
            className="h-auto! min-h-12 w-full min-w-0 max-w-full whitespace-normal! bg-surface px-4 py-3 hover:bg-surface-alt sm:w-auto sm:px-6"
          >
            <AudiencePathLink
              audience="business"
              href="/for-businesses"
              data-testid="hero-business-path"
            >
              {audiences.business.label}<ArrowUpRight aria-hidden="true" size={18} />
            </AudiencePathLink>
          </Button>
        </div>
      </div>
      <svg
        data-testid="possibility-field"
        data-motion="static"
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 640 560"
        className="aspect-[8/7] w-full text-ion"
      >
        <circle data-field-seed cx="116" cy="280" r="8" className="fill-ion" />
        <g data-field-connection className="fill-none stroke-current">
          <path d="M116 280C164 280 178 214 226 214" />
          <path d="M116 280C164 280 178 346 226 346" />
        </g>
        <circle data-field-node cx="320" cy="280" r="12" />
        <path data-field-direction d="M414 214C470 214 488 158 548 158" />
        <path data-field-direction d="M414 346C470 346 488 402 548 402" />
      </svg>
    </section>
  );
}

export function ImaginationGap() {
  return (
    <section data-testid="imagination-gap" className={`${section} border-y border-border`}>
      <h2 className="max-w-6xl text-4xl font-medium leading-tight sm:text-6xl">
        The Imagination Gap
      </h2>
      <p className="mt-8 max-w-3xl text-2xl font-medium leading-9">
        Technological capability is advancing faster than many people’s awareness of what they can create.
      </p>
      <p className="mt-8 max-w-2xl text-lg leading-8 text-muted-foreground">
        {brand.philosophy}
      </p>
    </section>
  );
}

export function OutcomeSystems() {
  return (
    <section data-testid="outcome-systems" className={section}>
      <h2 className="max-w-4xl text-4xl font-medium sm:text-6xl">What We Help Create</h2>
      <div className="mt-14 grid border-t border-border md:grid-cols-3">
        {outcomes.map((outcome) => (
          <article key={outcome.id} className="border-b border-border py-8 md:min-h-72 md:border-r md:px-7 md:last:border-r-0">
            <p className="font-mono text-xs text-primary">{outcome.index}</p>
            <h3 className="mt-10 text-3xl font-medium">{outcome.title}</h3>
            <p className="mt-5 leading-7 text-muted-foreground">{outcome.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function CreationProcess() {
  return (
    <section data-testid="creation-process" className={`${section} bg-surface`}>
      <h2 className="max-w-3xl text-4xl font-medium sm:text-6xl">The Creation Process</h2>
      <ol className="mt-14 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {creationProcess.map((stage) => (
          <li key={stage.id} className="rounded-3xl border border-border bg-background p-6">
            <p className="font-mono text-xs text-primary">{stage.index}</p>
            <h3 className="mt-8 text-2xl font-medium">{stage.title}</h3>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">{stage.description}</p>
            {stage.output ? (
              <p data-process-output className="mt-6 text-sm font-medium">
                {stage.output}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function TrustAndPossibility({
  signals = possibilitySignals,
}: {
  signals?: readonly PossibilitySignal[];
}) {
  const signal = signals.find(
    (entry) =>
      entry.status === "Studio Concept" &&
      isPublishablePossibility(entry),
  );

  return (
    <div className={`${section} grid gap-6 ${signal ? "lg:grid-cols-2" : ""}`}>
      <section data-testid="founder-accountability" className="rounded-[2rem] border border-border bg-surface p-8 md:p-12">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">Founder accountability</p>
        <h2 className="mt-6 text-4xl font-medium">{founder.name}</h2>
        <p className="mt-2 text-muted-foreground">{founder.role}</p>
        <p className="mt-8 max-w-xl text-lg leading-8">{founder.conviction}</p>
        <p className="mt-6 text-sm leading-6 text-muted-foreground">{founder.directResponsibility}</p>
        <p className="mt-6 text-sm leading-6 text-muted-foreground">{founder.projectSelectivity}</p>
      </section>
      {signal ? (
        <section data-testid="possibility-signal" className="rounded-[2rem] border border-border bg-surface-alt p-8 md:p-12">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-foreground">{signal.status}</p>
          <h2 className="mt-6 text-4xl font-medium">{signal.title}</h2>
          <p className="mt-8 max-w-xl text-lg leading-8 text-muted-foreground">{signal.summary}</p>
          <p className="mt-8 text-sm font-medium">{signal.relationship}</p>
        </section>
      ) : null}
    </div>
  );
}

export function FinalApplicationCta() {
  return (
    <section data-testid="final-application-cta" className={`${section} pb-28`}>
      <div className="relative overflow-hidden rounded-[2.5rem] border border-border bg-surface p-8 md:p-16">
        <h2 className="max-w-5xl text-4xl font-medium leading-tight sm:text-6xl">
          You do not need to know every technical answer. You need a meaningful opportunity and the willingness to build it properly.
        </h2>
        <AudienceApplyLink size="xl" pill className="mt-10 min-h-12 bg-ion text-ion-foreground hover:bg-ion-hover">
          Apply to build with us
        </AudienceApplyLink>
      </div>
    </section>
  );
}

export function HomepageSections({
  signals = possibilitySignals,
}: {
  signals?: readonly PossibilitySignal[];
}) {
  return (
    <>
      <HomeHero />
      <ImaginationGap />
      <section data-testid="audience-gateway-section" className={section}>
        <h2 className="mb-6 text-4xl font-medium sm:text-6xl">Choose Your Path</h2>
        <AudienceGateway />
      </section>
      <OutcomeSystems />
      <CreationProcess />
      <TrustAndPossibility signals={signals} />
      <FinalApplicationCta />
    </>
  );
}
```

Replace `src/app/page.tsx` with:

```tsx
import { HomepageSections } from "@/components/home/homepage-sections";

export default function HomePage() {
  return <HomepageSections />;
}
```

- [ ] **Step 4: Run focused, full, type, lint, build, and browser checks**

Run:

```bash
pnpm exec vitest run src/app/page.test.tsx src/app/theme-tokens.test.ts
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

Expected: the comprehensive homepage contract and full suite pass; typecheck,
lint, and production build exit 0.

Then use browser control to inspect `390x844`, `768x1024`, `1024x768`, and
`1440x900` in Porcelain Cobalt and Midnight Cobalt. At every viewport, verify
the first hero action is inside the initial viewport, all five homepage links
have visible full-opacity keyboard focus, the static field has visible nodes
and connections, and the page has no horizontal overflow. Repeat at 200% zoom
and with reduced motion. Automated DOM tests do not satisfy this gate. If
browser control is unavailable, record the gate as pending for the controller
without claiming viewport, theme, focus, zoom, contrast, overflow, or
reduced-motion acceptance.

- [ ] **Step 5: Commit the motion-independent homepage**

```bash
git add src/components/home src/app/page.tsx src/app/page.test.tsx \
  docs/superpowers/plans/2026-07-23-gt-nventionz-brand-experience-implementation.md
git commit -s -m "feat: compose responsive conversion homepage" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

- [ ] **Step 6: Apply the 200% zoom and Ion-token approval correction**

Keep shared content sections on `section`, but compose the hero from
`heroFrame` so `py-20 md:py-28` can never override the hero's narrow padding.
At sub-360 CSS-pixel widths, use the 2rem fluid display floor, `break-words`,
12-pixel gutters, and vertically growing full-width actions with
`whitespace-normal!`; retain the `xl` two-column threshold. At viewport heights
of 32rem or less, force compact hero padding, heading scale, and vertical
spacing so the first action remains in the initial viewport at the effective
195 × 422, 384 × 512, 512 × 384, and 720 × 450 CSS-pixel zoom geometries.
At the sub-360 extreme, collapse the theme toggle to its still-labelled icon,
compact the header logo and gaps without shrinking either 44-pixel control,
allow gateway and terminal actions to grow vertically, and use
`overflow-wrap: anywhere` only where long display words otherwise establish a
minimum content width. Export
`ion-foreground` and `ion-hover` through Tailwind and verify both Ion action
states remain at least 4.5:1 in Porcelain Cobalt and Midnight Cobalt.

Run:

```bash
pnpm exec vitest run src/app/page.test.tsx src/app/theme-tokens.test.ts \
  src/components/layout/site-shell.test.tsx \
  src/components/theme/theme-toggle.test.tsx
pnpm exec vitest run --no-file-parallelism
pnpm typecheck
pnpm lint
pnpm build
```

Expected: focused reflow/token tests, the deterministic full suite, typecheck,
lint, and production build pass. Controller browser acceptance must confirm
zero horizontal root overflow, usable non-overlapping actions, and the first
action inside the initial viewport at the four approved physical viewports
under 200% zoom.

Measured against the production build in Chrome at the four effective 200%
geometries:

- 195 × 422: root scroll/client width 180/180; first CTA bottom/client height
  420.86/422.
- 384 × 512: root scroll/client width 369/369; first CTA bottom/client height
  320.64/512.
- 512 × 384: root scroll/client width 497/497; first CTA bottom/client height
  361.09/384.
- 720 × 450: root scroll/client width 705/705; first CTA bottom/client height
  362.25/450.

The 195 × 422 inspection must additionally confirm no horizontal content
overflow in any rendered `h1`, `h2`, `h3`, or `p`, including inside the
overflow-clipped founder card.

```bash
git add src/components/audience/audience-gateway.tsx \
  src/components/home/homepage-sections.tsx \
  src/components/layout/site-header.tsx \
  src/components/layout/site-shell.test.tsx \
  src/components/theme/theme-toggle.tsx \
  src/components/theme/theme-toggle.test.tsx \
  src/app/globals.css src/app/page.test.tsx src/app/theme-tokens.test.ts \
  docs/superpowers/plans/2026-07-23-gt-nventionz-brand-experience-implementation.md
git commit -s -m "fix: preserve homepage reflow at zoom" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

### Task 8: Replace the static hero field with the custom SVG possibility field

**Files:**
- Create: `src/components/possibility/possibility-field.tsx`
- Create: `src/components/possibility/possibility-field.test.tsx`
- Modify: `src/components/home/homepage-sections.tsx`

**Interfaces:**
- Consumes: Motion’s `useInView`, `useMotionValue`, `useReducedMotion`, `useSpring`, and `useTransform`.
- Produces: `PossibilityField()` with explicit `latent`, `awakened`, `formed`, and `directed` phases; two audience directions; distance-bounded node response; off-screen pause; a complete reduced-motion composition; and `data-motion="active|static"`.

- [ ] **Step 1: Write failing phase, direction, and reduced-motion contracts**

Create `src/components/possibility/possibility-field.test.tsx`:

```tsx
import { act, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { PossibilityField } from "./possibility-field";

const motionState = vi.hoisted(() => ({ reduced: true, inView: true }));

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return {
    ...actual,
    useReducedMotion: () => motionState.reduced,
    useInView: () => motionState.inView,
  };
});

describe("PossibilityField", () => {
  afterEach(() => {
    motionState.reduced = true;
    motionState.inView = true;
    vi.useRealTimers();
  });

  it("renders the complete directed composition without motion when requested", () => {
    render(<PossibilityField />);
    const field = screen.getByTestId("possibility-field");

    expect(field).toHaveAttribute("data-motion", "static");
    expect(field).toHaveAttribute("data-phase", "directed");
    expect(field.querySelectorAll("[data-node]")).toHaveLength(8);
    expect(field.querySelectorAll("[data-path]")).toHaveLength(11);
    expect(field.querySelectorAll("[data-direction]")).toHaveLength(2);
  });

  it("advances once through all four conceptual phases while in view", () => {
    vi.useFakeTimers();
    motionState.reduced = false;
    render(<PossibilityField />);
    const field = screen.getByTestId("possibility-field");

    expect(field).toHaveAttribute("data-phase", "latent");
    act(() => vi.advanceTimersByTime(220));
    expect(field).toHaveAttribute("data-phase", "awakened");
    act(() => vi.advanceTimersByTime(460));
    expect(field).toHaveAttribute("data-phase", "formed");
    act(() => vi.advanceTimersByTime(520));
    expect(field).toHaveAttribute("data-phase", "directed");
  });
});
```

- [ ] **Step 2: Run the test and verify the custom field is absent**

Run: `pnpm test -- src/components/possibility/possibility-field.test.tsx`

Expected: FAIL because `possibility-field.tsx` does not exist.

- [ ] **Step 3: Implement the responsive four-state visual as one bounded client island**

Create `src/components/possibility/possibility-field.tsx`:

```tsx
"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  motion,
  type MotionValue,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";

type FieldPhase = "latent" | "awakened" | "formed" | "directed";
type FieldPoint = { x: number; y: number };

const PHASE_INDEX: Record<FieldPhase, number> = {
  latent: 0,
  awakened: 1,
  formed: 2,
  directed: 3,
};

const NEXT_PHASE: Record<Exclude<FieldPhase, "directed">, FieldPhase> = {
  latent: "awakened",
  awakened: "formed",
  formed: "directed",
};

const PHASE_DELAY: Record<Exclude<FieldPhase, "directed">, number> = {
  latent: 220,
  awakened: 460,
  formed: 520,
};

const nodes = [
  [104, 210], [190, 122], [286, 182], [382, 92],
  [472, 196], [344, 302], [486, 380], [566, 246],
] as const;

const paths = [
  { d: "M104 210L190 122", revealAt: 1 },
  { d: "M104 210L286 182", revealAt: 1 },
  { d: "M190 122L286 182", revealAt: 1 },
  { d: "M286 182L382 92", revealAt: 2 },
  { d: "M286 182L344 302", revealAt: 2 },
  { d: "M382 92L472 196", revealAt: 2 },
  { d: "M344 302L472 196", revealAt: 2 },
  { d: "M344 302L486 380", revealAt: 2 },
  { d: "M472 196L566 246", revealAt: 2 },
  { d: "M566 246L642 174", revealAt: 3, direction: "founder" },
  { d: "M566 246L642 326", revealAt: 3, direction: "business" },
] as const;

function ResponsiveNode({
  cx,
  cy,
  index,
  instant,
  interactive,
  pointer,
  visible,
}: {
  cx: number;
  cy: number;
  index: number;
  instant: boolean;
  interactive: boolean;
  pointer: MotionValue<FieldPoint>;
  visible: boolean;
}) {
  const rawX = useTransform(pointer, ({ x, y }) => {
    if (!interactive) return 0;
    const dx = x - cx;
    const dy = y - cy;
    const distance = Math.hypot(dx, dy);
    const strength = Math.max(0, 1 - distance / 145);
    return distance === 0 ? 0 : (dx / distance) * strength * 10;
  });
  const rawY = useTransform(pointer, ({ x, y }) => {
    if (!interactive) return 0;
    const dx = x - cx;
    const dy = y - cy;
    const distance = Math.hypot(dx, dy);
    const strength = Math.max(0, 1 - distance / 145);
    return distance === 0 ? 0 : (dy / distance) * strength * 10;
  });
  const x = useSpring(rawX, { stiffness: 150, damping: 24 });
  const y = useSpring(rawY, { stiffness: 150, damping: 24 });

  return (
    <motion.circle
      data-node={index}
      cx={cx}
      cy={cy}
      r={index === 0 ? 7 : 5}
      fill="var(--background)"
      stroke="var(--ion)"
      strokeWidth="3"
      initial={false}
      animate={{ scale: visible ? 1 : 0, opacity: visible ? 1 : 0 }}
      style={{ x, y }}
      transition={{ duration: instant ? 0 : 0.35 }}
    />
  );
}

export function PossibilityField() {
  const ref = useRef<SVGSVGElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(ref, { amount: 0.2 });
  const pointer = useMotionValue<FieldPoint>({ x: -1000, y: -1000 });
  const [phase, setPhase] = useState<FieldPhase>("latent");
  const active = Boolean(inView && !reduced);
  const phaseIndex = PHASE_INDEX[phase];

  useEffect(() => {
    if (reduced) {
      setPhase("directed");
      return;
    }
    if (!inView || phase === "directed") return;

    const currentPhase: Exclude<FieldPhase, "directed"> = phase;
    const timeout = window.setTimeout(
      () => setPhase(NEXT_PHASE[currentPhase]),
      PHASE_DELAY[currentPhase],
    );
    return () => window.clearTimeout(timeout);
  }, [inView, phase, reduced]);

  useEffect(() => {
    if (!active) pointer.set({ x: -1000, y: -1000 });
  }, [active, pointer]);

  function influence(event: PointerEvent<SVGSVGElement>) {
    if (!active || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    pointer.set({
      x: ((event.clientX - box.left) / box.width) * 680,
      y: ((event.clientY - box.top) / box.height) * 500,
    });
  }

  return (
    <motion.svg
      ref={ref}
      data-testid="possibility-field"
      data-motion={active ? "active" : "static"}
      data-phase={phase}
      aria-hidden="true"
      viewBox="0 0 680 500"
      onPointerMove={influence}
      onPointerLeave={() => pointer.set({ x: -1000, y: -1000 })}
      className="aspect-[1.18] w-full overflow-visible rounded-[2rem] border border-border bg-surface-alt/45 p-4"
    >
      <defs>
        <radialGradient id="field-energy">
          <stop offset="0" stopColor="var(--ion)" stopOpacity=".34" />
          <stop offset="1" stopColor="var(--ion)" stopOpacity="0" />
        </radialGradient>
        <marker
          id="field-arrow"
          markerHeight="8"
          markerWidth="8"
          orient="auto"
          refX="7"
          refY="4"
        >
          <path d="M0 0L8 4L0 8Z" fill="var(--ion)" />
        </marker>
      </defs>
      <motion.circle
        cx="286"
        cy="182"
        r="152"
        fill="url(#field-energy)"
        initial={false}
        animate={{ opacity: phaseIndex >= 1 ? 1 : 0.18 }}
        transition={{ duration: reduced ? 0 : 0.4 }}
      />
      {paths.map((path, index) => {
        const visible = phaseIndex >= path.revealAt;
        return (
        <motion.path
          key={path.d}
          data-path={index}
          data-direction={"direction" in path ? path.direction : undefined}
          d={path.d}
          fill="none"
          markerEnd={"direction" in path ? "url(#field-arrow)" : undefined}
          stroke="var(--ion)"
          strokeWidth="1.5"
          initial={false}
          animate={{
            pathLength: visible ? 1 : 0,
            opacity: visible ? (path.revealAt === 1 ? 0.72 : 0.46) : 0,
          }}
          transition={{
            duration: reduced ? 0 : 0.55,
            delay: reduced ? 0 : index * 0.035,
            ease: [0.16, 1, 0.3, 1],
          }}
        />
        );
      })}
      {nodes.map(([cx, cy], index) => {
        const visible =
          phaseIndex >= 2 || (phaseIndex === 1 && index <= 2) || index === 0;
        return (
        <ResponsiveNode
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          index={index}
          instant={Boolean(reduced)}
          interactive={active}
          pointer={pointer}
          visible={visible}
        />
        );
      })}
    </motion.svg>
  );
}
```

- [ ] **Step 4: Replace the static hero field with the custom component**

Add:

```ts
import { PossibilityField } from "@/components/possibility/possibility-field";
```

Replace the `data-testid="possibility-field"` static `<div />` in `HomeHero` with:

```tsx
<PossibilityField />
```

- [ ] **Step 5: Verify static parity, homepage integration, and checks**

Run:

```bash
pnpm test -- src/components/possibility/possibility-field.test.tsx src/app/page.test.tsx
pnpm typecheck
pnpm lint
```

Expected: reduced motion renders the complete directed composition with all 8 nodes, 11 paths, and 2 audience directions; the active field advances once through all four named phases; homepage regression passes.

- [ ] **Step 6: Commit the signature possibility field**

```bash
git add src/components/possibility src/components/home/homepage-sections.tsx
git commit -s -m "feat: add four-phase possibility field" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

### Task 9: Add the restrained Magic UI motion layer and subtle global interactive grid

**Files:**
- Create via registry: `src/components/magicui/text-animate.tsx`
- Create via registry: `src/components/magicui/text-reveal.tsx`
- Create via registry then adapt: `src/components/magicui/interactive-grid-pattern.tsx`
- Create via registry: `src/components/magicui/animated-beam.tsx`
- Create via registry: `src/components/magicui/border-beam.tsx`
- Create: `src/components/motion/ambient-grid.tsx`
- Create: `src/components/motion/brand-motion.tsx`
- Create: `src/components/motion/ambient-grid.test.tsx`
- Modify: `src/components/home/homepage-sections.tsx`
- Modify: `src/components/layout/site-shell.tsx`

**Interfaces:**
- Consumes: approved Magic UI registry source and Motion reduced-motion preference.
- Produces: `AmbientGrid`, `BrandHeroHeading`, `BrandThesisReveal`, `BrandProcessBeam`, and `ApplicationBoundary`; all expose content-equivalent static output.

- [ ] **Step 1: Add exactly the five approved Magic UI sources**

Run:

```bash
pnpm dlx shadcn@latest add \
  @magicui/text-animate \
  @magicui/text-reveal \
  @magicui/interactive-grid-pattern \
  @magicui/animated-beam \
  @magicui/border-beam \
  --yes
```

Expected: five source-owned components exist under `src/components/magicui`; no excluded Magic UI component is present.

- [ ] **Step 2: Write failing ambient reduced-motion and bounded-DOM tests**

Create `src/components/motion/ambient-grid.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { AmbientGrid } from "./ambient-grid";

const motionState = vi.hoisted(() => ({ reduced: true }));

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return { ...actual, useReducedMotion: () => motionState.reduced };
});

describe("AmbientGrid", () => {
  afterEach(() => {
    motionState.reduced = true;
  });

  it("uses a noninteractive static grid for reduced motion", () => {
    render(<AmbientGrid />);
    expect(screen.getByTestId("ambient-grid")).toHaveAttribute("data-motion", "static");
    expect(screen.getByTestId("ambient-grid")).toHaveAttribute("aria-hidden", "true");
  });

  it("uses a patterned grid without creating one React node per cell", () => {
    motionState.reduced = false;
    render(<AmbientGrid />);

    const grid = screen.getByTestId("interactive-grid-pattern");
    expect(grid.querySelectorAll("pattern")).toHaveLength(2);
    expect(grid.querySelectorAll("rect").length).toBeLessThanOrEqual(3);
  });
});
```

- [ ] **Step 3: Adapt the Magic UI grid so it observes the pointer without capturing it**

Replace `src/components/magicui/interactive-grid-pattern.tsx` with:

```tsx
"use client";

import { useEffect, useId, type SVGProps } from "react";
import { motion, useMotionValue } from "motion/react";
import { cn } from "@/lib/utils";

interface InteractiveGridPatternProps extends SVGProps<SVGSVGElement> {
  width?: number;
  height?: number;
  influenceRadius?: number;
  cellClassName?: string;
}

export function InteractiveGridPattern({
  width = 48,
  height = 48,
  influenceRadius = 150,
  className,
  cellClassName,
  ...props
}: InteractiveGridPatternProps) {
  const instanceId = useId().replaceAll(":", "");
  const pointerX = useMotionValue(-1000);
  const pointerY = useMotionValue(-1000);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    let frame = 0;

    const move = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        pointerX.set(event.clientX);
        pointerY.set(event.clientY);
      });
    };

    const clear = () => {
      pointerX.set(-1000);
      pointerY.set(-1000);
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", clear);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", clear);
    };
  }, [pointerX, pointerY]);

  const basePatternId = `grid-base-${instanceId}`;
  const maskPatternId = `grid-mask-pattern-${instanceId}`;
  const gridMaskId = `grid-mask-${instanceId}`;
  const highlightId = `grid-highlight-${instanceId}`;

  return (
    <svg
      data-testid="interactive-grid-pattern"
      aria-hidden="true"
      width="100%"
      height="100%"
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
      {...props}
    >
      <defs>
        <pattern
          id={basePatternId}
          width={width}
          height={height}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M ${width} 0H0V${height}`}
            fill="none"
            vectorEffect="non-scaling-stroke"
            className={cn("stroke-ion/10", cellClassName)}
          />
        </pattern>
        <pattern
          id={maskPatternId}
          width={width}
          height={height}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M ${width} 0H0V${height}`}
            fill="none"
            stroke="white"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </pattern>
        <mask id={gridMaskId}>
          <rect width="100%" height="100%" fill={`url(#${maskPatternId})`} />
        </mask>
        <motion.radialGradient
          id={highlightId}
          gradientUnits="userSpaceOnUse"
          cx={pointerX}
          cy={pointerY}
          r={influenceRadius}
        >
          <stop offset="0" stopColor="var(--ion)" stopOpacity=".52" />
          <stop offset=".55" stopColor="var(--ion)" stopOpacity=".18" />
          <stop offset="1" stopColor="var(--ion)" stopOpacity="0" />
        </motion.radialGradient>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${basePatternId})`} />
      <rect
        width="100%"
        height="100%"
        fill={`url(#${highlightId})`}
        mask={`url(#${gridMaskId})`}
      />
    </svg>
  );
}
```

This implementation keeps the Magic UI grid idea but renders two repeated SVG patterns and at most three rectangles. Pointer coordinates stay in fixed viewport pixels, MotionValues update without React re-renders, only nearby grid strokes brighten, and the `pointer-events-none` layer never captures input.

- [ ] **Step 4: Implement the global grid and reduced-motion-aware approved choreography**

Create `src/components/motion/ambient-grid.tsx`:

```tsx
"use client";

import { useReducedMotion } from "motion/react";
import { InteractiveGridPattern } from "@/components/magicui/interactive-grid-pattern";

export function AmbientGrid() {
  const reduced = useReducedMotion();
  return (
    <div
      data-testid="ambient-grid"
      data-motion={reduced ? "static" : "active"}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-55 [mask-image:linear-gradient(to_bottom,black,transparent_92%)]"
    >
      {reduced ? (
        <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:48px_48px] opacity-25" />
      ) : (
        <InteractiveGridPattern influenceRadius={150} />
      )}
    </div>
  );
}
```

Create `src/components/motion/brand-motion.tsx`:

```tsx
"use client";

import { useRef, type PropsWithChildren } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { AnimatedBeam } from "@/components/magicui/animated-beam";
import { BorderBeam } from "@/components/magicui/border-beam";
import { TextAnimate } from "@/components/magicui/text-animate";
import { TextReveal } from "@/components/magicui/text-reveal";

export function BrandHeroHeading() {
  const reduced = useReducedMotion();
  const className = "mt-6 max-w-5xl text-6xl font-medium leading-[.9] sm:text-7xl lg:text-[clamp(5rem,8vw,8.5rem)]";
  return reduced ? <h1 data-motion="static" className={className}>The future needs creators.</h1> : (
    <TextAnimate data-motion="active" as="h1" by="line" animation="blurInUp" duration={0.65} className={className}>
      The future needs creators.
    </TextAnimate>
  );
}

export function BrandThesisReveal() {
  const reduced = useReducedMotion();
  const text = "Technology is expanding what people can create faster than most people can imagine their place within it.";
  return reduced ? <h2 data-motion="static" className="mt-7 max-w-6xl text-4xl font-medium leading-tight sm:text-6xl">{text}</h2> : (
    <div data-motion="active" className="max-h-[125vh] overflow-clip">
      <h2 className="sr-only">{text}</h2>
      <div aria-hidden="true"><TextReveal className="h-[125vh]">{text}</TextReveal></div>
    </div>
  );
}

export function BrandProcessBeam({ children }: PropsWithChildren) {
  const reduced = useReducedMotion();
  const container = useRef<HTMLDivElement>(null);
  const start = useRef<HTMLSpanElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  const inView = useInView(container, { amount: 0.2 });
  return (
    <div ref={container} data-motion={reduced || !inView ? "static" : "active"} className="relative">
      <span ref={start} className="absolute left-[10%] top-1/2 size-1" />
      <span ref={end} className="absolute right-[10%] top-1/2 size-1" />
      {!reduced && inView && <AnimatedBeam containerRef={container} fromRef={start} toRef={end} duration={4.5} pathColor="var(--border)" gradientStartColor="#164FB8" gradientStopColor="#4D88FF" />}
      {children}
    </div>
  );
}

export function ApplicationBoundary({ children }: PropsWithChildren) {
  const reduced = useReducedMotion();
  const boundary = useRef<HTMLDivElement>(null);
  const inView = useInView(boundary, { amount: 0.35, once: true });
  return (
    <div ref={boundary} data-motion={reduced || !inView ? "static" : "active"} className="relative overflow-hidden rounded-[2.5rem] border border-border bg-surface p-8 md:p-16">
      {!reduced && inView && <BorderBeam duration={2.2} transition={{ repeat: 0 }} colorFrom="#164FB8" colorTo="#4D88FF" />}
      {children}
    </div>
  );
}
```

- [ ] **Step 5: Install motion in the shell and the four approved homepage positions**

Replace `src/components/layout/site-shell.tsx` with:

```tsx
import type { PropsWithChildren } from "react";
import type { Theme } from "@/lib/theme";
import { AudiencePreferenceProvider } from "@/components/audience/audience-preference-provider";
import { AmbientGrid } from "@/components/motion/ambient-grid";
import { SkipNavContent, SkipNavLink } from "@/components/ui/skip-nav";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

interface SiteShellProps extends PropsWithChildren {
  initialTheme: Theme;
}

export function SiteShell({ children, initialTheme }: SiteShellProps) {
  return (
    <AudiencePreferenceProvider>
      <>
        <AmbientGrid />
        <div className="relative z-10">
          <SkipNavLink id="main-content">Skip to content</SkipNavLink>
          <SiteHeader initialTheme={initialTheme} />
          <SkipNavContent asChild id="main-content">
            <main data-testid="site-main">{children}</main>
          </SkipNavContent>
          <SiteFooter />
        </div>
      </>
    </AudiencePreferenceProvider>
  );
}
```

In `homepage-sections.tsx`, import:

```ts
import {
  ApplicationBoundary,
  BrandHeroHeading,
  BrandProcessBeam,
  BrandThesisReveal,
} from "@/components/motion/brand-motion";
```

Make these exact replacements:

```tsx
// HomeHero H1
<BrandHeroHeading />

// ImaginationGap H2
<BrandThesisReveal />

// CreationProcess OL
<BrandProcessBeam>
  <ol className="relative z-10 mt-14 grid gap-4 lg:grid-cols-5">
    {creationProcess.map((stage) => (
      <li key={stage.id} className="rounded-3xl border border-border bg-background p-6">
        <p className="font-mono text-xs text-primary">{stage.index}</p>
        <h3 className="mt-8 text-2xl font-medium">{stage.title}</h3>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">{stage.description}</p>
        {stage.output ? (
          <p data-process-output className="mt-6 text-sm font-medium">
            Output: {stage.output}
          </p>
        ) : null}
      </li>
    ))}
  </ol>
</BrandProcessBeam>

// FinalApplicationCta inner boundary
<ApplicationBoundary>
  <h2 className="max-w-5xl text-4xl font-medium leading-tight sm:text-6xl">
    You do not need every technical answer. You need a meaningful opportunity and the willingness to build it properly.
  </h2>
  <AudienceApplyLink size="xl" pill className="mt-10 min-h-11">
    Apply to build with us
  </AudienceApplyLink>
</ApplicationBoundary>
```

- [ ] **Step 6: Run motion parity, homepage, and build checks**

Run:

```bash
pnpm test -- src/components/motion/ambient-grid.test.tsx src/components/possibility/possibility-field.test.tsx src/app/page.test.tsx
pnpm typecheck
pnpm lint
pnpm build
```

Expected: reduced-motion tests report `static`; the active grid uses two
patterns and no more than three rectangles; no pointer movement triggers a
React cell-array render; the homepage still omits the empty Possibility Signal
section and every null process output element and label; all checks exit 0.

- [ ] **Step 7: Commit the restrained Magic UI layer**

```bash
git add package.json pnpm-lock.yaml src/components/magicui src/components/motion src/components/home src/components/layout
git commit -s -m "feat: add restrained brand motion system" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

### Task 10: Run the brand-experience release gate

**Files:**
- Verify only; no new production file.

**Interfaces:**
- Consumes: every contract produced by Tasks 1–9.
- Produces: a green, reviewable brand-experience slice ready for the application-pipeline and launch-hardening plans.

- [ ] **Step 1: Run the complete local quality gate**

Run:

```bash
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

Expected: all tests pass; TypeScript and ESLint exit 0; Next.js production build succeeds.

- [ ] **Step 2: Verify prohibited language, fake proof, and excluded effects are absent**

Run:

```bash
if rg -n -i 'revolutionary ai solutions|award-winning|trusted by|testimonial|shimmer|particles|orbiting|globe|number ticker' src; then
  echo "Prohibited launch language or excluded effects found"
  exit 1
fi
```

Expected: no matches and exit status 0.

- [ ] **Step 3: Verify route, motion, and hydration boundaries**

Run:

```bash
rg -n 'data-testid="(home-hero|possibility-field|audience-gateway|outcome-systems|creation-process|founder-accountability|possibility-signal|final-application-cta|ambient-grid)"' src
rg -n 'data-motion=' src/components
if rg -n '^"use client"' src/app; then
  echo "Route-level client boundary found"
  exit 1
fi
```

Expected: every stable homepage/motion ID is found; motion islands expose `data-motion`; no route file under `src/app` is a Client Component.

- [ ] **Step 4: Produce the optimised build consumed by the launch-hardening budget test**

Run: `pnpm build`

Expected: build succeeds with no route-level client-boundary warning. The launch-hardening plan must measure the generated homepage route at or below 200 KB compressed before production; a failing budget requires removing or lazy-loading decorative motion rather than waiving the limit.

- [ ] **Step 5: Commit only if verification required a corrective edit**

```bash
git add src package.json pnpm-lock.yaml
git commit -s -m "fix: satisfy brand experience release gate" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: skip this commit when the worktree is unchanged.
