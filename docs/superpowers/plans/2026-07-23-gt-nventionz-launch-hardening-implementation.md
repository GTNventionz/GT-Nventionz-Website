# GT Nventionz Launch Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the completed GT Nventionz experience discoverable, observable, secure, accessible, fast, and deployable without weakening its visual identity or exposing application data.

**Architecture:** Keep metadata and structured content server-rendered. Add privacy-allowlisted telemetry at one narrow client boundary, keep application orchestration behind dependency-injected server interfaces, and bind only real production services in the public Server Action. Prove the integrated site with deterministic unit, integration, Playwright, screenshot, JavaScript-budget, Lighthouse, staged-production, and rollback gates.

**Tech Stack:** Next.js 16 App Router, TypeScript, Tailwind CSS v4, Shark UI, Zod, Supabase, Resend, `@vercel/config`, Vercel Web Analytics and Speed Insights, Vitest, Playwright, `@axe-core/playwright`, Lighthouse CI, Sharp, Node.js 24, and Vercel Fluid Compute.

## Global Constraints

- Execute after:
  - `docs/superpowers/plans/2026-07-23-gt-nventionz-brand-experience-implementation.md`
  - `docs/superpowers/plans/2026-07-23-gt-nventionz-application-pipeline-implementation.md`
- Consume `primaryRoutes`, `supportingRoutes`, `canPublishPossibilities`, `Theme`, `AudiencePath`, `ApplicationEvent`, `applicationEventSchema`, `ApplicationActionState`, and `SubmitApplicationDependencies` from the predecessor plans. Do not create a competing route, theme, audience, application, or analytics contract.
- Use `software-products` as the software outcome ID everywhere.
- Use only verified company, founder, address, contact, service-area, and work facts in metadata and JSON-LD.
- Keep `/possibilities` out of navigation, sitemap, structured data, and crawl paths until `canPublishPossibilities()` returns `true`.
- Do not mass-generate thin landing pages or keyword variants.
- Never send application names, emails, organisations, URLs, summaries, impact statements, budgets, timing, referrals, idempotency tokens, or public references to analytics, error monitoring, session replay, or ordinary logs.
- Do not add session replay at launch.
- Treat WCAG 2.2 AA, keyboard equivalence, 200% zoom, reduced-motion parity, and theme contrast as release gates.
- Treat LCP below 2.5 seconds, CLS below 0.1, INP below 200 milliseconds at the 75th percentile, and no more than 200 KB compressed initial homepage JavaScript as release gates.
- Use exactly one Vercel configuration source: `vercel.ts`. Do not add `vercel.json`.
- Run Node.js 24 with Fluid Compute. Upgrade Vercel CLI from `56.2.1` before any remote deployment.
- A public Server Action must bind real production services directly. No request header, query parameter, cookie, public environment variable, or production route may select a fake repository or notifier.
- Production promotion requires Godstime's explicit desktop and mobile visual approval.

---

## File and interface map

```text
src/
├── instrumentation.ts
├── app/
│   ├── error.tsx
│   ├── global-error.tsx
│   ├── layout.tsx
│   ├── manifest.ts
│   ├── robots.ts
│   ├── sitemap.ts
│   ├── opengraph-image.png
│   ├── opengraph-image.alt.txt
│   ├── twitter-image.png
│   └── twitter-image.alt.txt
├── components/
│   ├── analytics/telemetry.tsx
│   └── recovery/error-panel.tsx
├── content/
│   ├── seo.ts
│   └── verified-company.ts
├── env/server.ts
└── lib/
    ├── analytics/
    │   ├── application-events.ts
    │   ├── site-events.ts
    │   └── site-events.test.ts
    ├── application/
    │   ├── production-dependencies.server.ts
    │   ├── production-dependencies.test.ts
    │   ├── test-adapters.server.ts
    │   ├── submit-application.server.ts
    │   └── submit-application.integration.test.ts
    ├── observability/
    │   ├── logger.server.ts
    │   └── logger.test.ts
    ├── security/
    │   ├── headers.ts
    │   └── headers.test.ts
    └── seo/
        ├── metadata.ts
        ├── metadata.test.ts
        ├── structured-data.ts
        └── structured-data.test.ts
tests/
├── e2e/
│   ├── accessibility.spec.ts
│   ├── application.spec.ts
│   ├── application-public.spec.ts
│   ├── deployment-contract.spec.ts
│   ├── navigation-and-theme.spec.ts
│   └── route-health.spec.ts
├── integration/application-pipeline.supabase.test.ts
├── performance/homepage.spec.ts
└── visual/core-routes.spec.ts
scripts/
├── check-homepage-js-budget.mjs
└── generate-social-images.mjs
lighthouserc.cjs
playwright.config.ts
playwright.application.config.ts
vercel.ts
vercel.test.ts
docs/launch/
├── environment-contract.md
├── launch-readiness.md
├── observability.md
└── visual-approval.md
```

### Task 1: Reconcile the production-like test harness

**Files:**
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`
- Modify: `playwright.config.ts`
- Create: `playwright.application.config.ts`
- Create: `tests/e2e/route-health.spec.ts`
- Modify: `src/lib/application/test-adapters.server.ts`
- Modify: `src/lib/application/production-dependencies.server.ts`
- Create: `src/lib/application/production-dependencies.test.ts`

**Interfaces:**
- Consumes: the existing Vitest scripts, the local-only application recovery
  adapter and Playwright configuration produced by Plan 2, an existing Vercel
  project selected by Godstime, and optional Vercel Deployment Protection.
- Produces: one production-like `playwright.config.ts`, one isolated
  `playwright.application.config.ts`, Playwright projects named
  `chromium-desktop` and `chromium-pixel-7`, `PLAYWRIGHT_BASE_URL`,
  `PLAYWRIGHT_EXTERNAL_SERVER`, optional
  `VERCEL_AUTOMATION_BYPASS_SECRET` headers, a production route-health gate, and
  retained deterministic browser proof for persistence and notification
  recovery. No production deployment can enable the local adapter.

- [ ] **Step 1: Upgrade, authenticate, and bind the exact existing Vercel project**

Upgrade the CLI before any repository command that reads Vercel project state:

```bash
npm i -g vercel@latest
vercel --version
vercel whoami
vercel link
vercel project inspect
```

Use the interactive `vercel link` selection so Godstime can choose the exact
existing team and project. Do not accept creation of a new project. Inspect
`.vercel/project.json` without printing tokens and confirm the project name is
GT Nventionz before proceeding. If account, scope, or project is wrong, stop.

- [ ] **Step 2: Install the launch dependencies and scripts**

Run:

```bash
pnpm add @vercel/analytics @vercel/speed-insights @vercel/config
pnpm add -D @playwright/test @axe-core/playwright @lhci/cli sharp
pnpm exec playwright install chromium
pnpm pkg set scripts.test:e2e="playwright test tests/e2e"
pnpm pkg set scripts.test:e2e:application="playwright test --config=playwright.application.config.ts tests/e2e/application.spec.ts"
pnpm pkg set scripts.test:visual="playwright test tests/visual"
pnpm pkg set scripts.test:performance="playwright test tests/performance"
pnpm pkg set scripts.lighthouse="lhci autorun"
pnpm pkg set scripts.verify="pnpm test && pnpm typecheck && pnpm lint && pnpm build && pnpm test:e2e && pnpm test:e2e:application"
```

Expected: dependencies install, Chromium installs, and all seven script updates
are present in `package.json`.

- [ ] **Step 3: Separate production-like browser tests from the local recovery harness**

First preserve the Plan 2 recovery configuration:

```bash
git mv playwright.config.ts playwright.application.config.ts
```

In `playwright.application.config.ts`, retain the synthetic values and
`APPLICATION_E2E_ADAPTERS: "1"` from Plan 2, set
`testMatch: "application.spec.ts"`, and keep only Chromium-based Desktop Chrome
and Pixel 7 projects. This configuration may run `pnpm dev`; it is the only
browser configuration allowed to select the in-memory adapter.

Create this complete production-like `playwright.config.ts`:

```ts
import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";
const externalServer = process.env.PLAYWRIGHT_EXTERNAL_SERVER === "1";
const bypassSecret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;

export default defineConfig({
  testDir: "./tests",
  testIgnore: ["**/application.spec.ts"],
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["html", { open: "never" }], ["list"]] : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    reducedMotion: "no-preference",
    extraHTTPHeaders: bypassSecret
      ? {
          "x-vercel-protection-bypass": bypassSecret,
          "x-vercel-set-bypass-cookie": "true",
        }
      : undefined,
  },
  webServer: externalServer
    ? undefined
    : {
        command: "pnpm build && pnpm start",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
  projects: [
    {
      name: "chromium-desktop",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "chromium-pixel-7",
      use: { ...devices["Pixel 7"] },
    },
  ],
});
```

Do not add `APPLICATION_E2E_ADAPTERS`, a request-selectable failure mode, or a
fake-service branch to the production-like configuration.

Keep `src/lib/application/test-adapters.server.ts`, but make its existing guard
fail closed when either `NODE_ENV === "production"` or `VERCEL_ENV` is present.
Keep the adapter selection in `production-dependencies.server.ts` behind
`e2eAdaptersEnabled()` and nowhere else. Add
`production-dependencies.test.ts` with module-reset tests proving:

- ordinary development and every Vercel environment select real dependencies;
- local development with `APPLICATION_E2E_ADAPTERS=1` selects the test seam;
- production or any Vercel environment with that flag throws before the app can
  build or start.

- [ ] **Step 4: Write the route-health contract**

Create `tests/e2e/route-health.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

const publicRoutes = [
  "/",
  "/for-founders",
  "/for-businesses",
  "/how-we-create",
  "/about",
  "/apply",
  "/privacy",
  "/terms",
  "/accessibility",
] as const;

for (const route of publicRoutes) {
  test(`${route} renders one reachable document`, async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });

    const response = await page.goto(route);
    expect(response?.status()).toBeLessThan(500);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

    const skipLink = page.getByRole("link", { name: /skip to (main )?content/i });
    await skipLink.focus();
    await skipLink.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
    expect(consoleErrors).toEqual([]);
  });
}

test("unknown routes use the branded 404", async ({ page }) => {
  const response = await page.goto("/this-route-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("link", { name: /home|return/i })).toBeVisible();
});

test("possibilities stays unpublished until its content gate passes", async ({ page }) => {
  const response = await page.goto("/possibilities");
  expect(response?.status()).toBe(404);
});
```

- [ ] **Step 5: Verify both harnesses and the fail-closed build**

Run:

```bash
pnpm exec playwright test tests/e2e/route-health.spec.ts
pnpm test:e2e:application
pnpm test -- src/lib/application/production-dependencies.test.ts
if APPLICATION_E2E_ADAPTERS=1 pnpm build; then
  echo "Expected the production build to reject APPLICATION_E2E_ADAPTERS" >&2
  exit 1
fi
pnpm build
```

Expected: both Playwright projects pass every route case against a production
build; the isolated application suite proves its recovery journeys; an ordinary
production build passes; and a production build with the test flag fails before
emitting an artifact.

- [ ] **Step 6: Commit**

```bash
git add package.json pnpm-lock.yaml playwright.config.ts playwright.application.config.ts tests/e2e/route-health.spec.ts src/lib/application
git commit -s -m "test: establish production route harness" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: the commit contains two explicit harnesses. The recovery adapter is
reachable only from the local application configuration and is provably
impossible to enable in a production or Vercel build.

### Task 2: Add truthful metadata, crawl controls, and static social images

**Files:**
- Create: `src/content/seo.ts`
- Create: `src/lib/seo/metadata.ts`
- Create: `src/lib/seo/metadata.test.ts`
- Modify: each public route `page.tsx`
- Create: `src/app/robots.ts`
- Create: `src/app/sitemap.ts`
- Create: `src/app/manifest.ts`
- Create: `scripts/generate-social-images.mjs`
- Create by script: `src/app/opengraph-image.png`
- Create: `src/app/opengraph-image.alt.txt`
- Create by script: `src/app/twitter-image.png`
- Create: `src/app/twitter-image.alt.txt`
- Create: `src/app/metadata-routes.test.ts`

**Interfaces:**
- Consumes: `primaryRoutes`, `supportingRoutes`, `canPublishPossibilities()`, `brand`, the canonical logo SVG, cobalt tokens, and validated `NEXT_PUBLIC_SITE_URL`.
- Produces: `SeoPath`, `SeoEntry`, `seoEntries`, `createMetadata(entry, siteUrl)`, environment-aware robots, a publication-gated sitemap, a browser-display manifest, and two checked-in 1200 × 630 PNG social images.

- [ ] **Step 1: Define the route metadata source without duplicating navigation**

Create `src/content/seo.ts`:

```ts
export const seoEntries = {
  "/": {
    title: "Create What the Future Needs",
    description:
      "GT Nventionz helps founders and established businesses shape, design, build, launch, and evolve meaningful digital realities.",
  },
  "/for-founders": {
    title: "Build Your Software Product",
    description:
      "Shape, validate, design, build, launch, and evolve a promising idea with an end-to-end digital creation partner.",
  },
  "/for-businesses": {
    title: "Build a Stronger Digital Business",
    description:
      "Create a stronger website, ecommerce experience, custom software system, or practical AI-enabled workflow.",
  },
  "/how-we-create": {
    title: "How We Create",
    description:
      "Explore GT Nventionz's five-stage Discover, Define, Design, Build, and Evolve creation process.",
  },
  "/about": {
    title: "About",
    description:
      "Meet the founder-led company awakening human imagination and helping people create meaningful technology.",
  },
  "/possibilities": {
    title: "Possibility Signals",
    description:
      "Explore honestly labelled GT Nventionz concepts, prototypes, work in development, and verified client work.",
  },
  "/apply": {
    title: "Apply to Build With Us",
    description:
      "Tell GT Nventionz about your idea or business and apply for a selective end-to-end digital creation partnership.",
  },
  "/privacy": {
    title: "Privacy",
    description: "How GT Nventionz handles project application information and privacy rights.",
  },
  "/terms": {
    title: "Terms",
    description: "The boundaries for using the GT Nventionz website and submitting a project application.",
  },
  "/accessibility": {
    title: "Accessibility",
    description: "GT Nventionz's accessibility intent and route for reporting a barrier.",
  },
} as const;

export type SeoPath = keyof typeof seoEntries;
export type SeoEntry = (typeof seoEntries)[SeoPath] & { path: SeoPath };

export function seoEntry(path: SeoPath): SeoEntry {
  return { path, ...seoEntries[path] };
}
```

Route modules must call `createMetadata(seoEntry("/exact-path"), new URL(serverEnv.NEXT_PUBLIC_SITE_URL))`. They must not copy title or description strings locally.

- [ ] **Step 2: Write the metadata builder and tests**

Create `src/lib/seo/metadata.ts`:

```ts
import type { Metadata } from "next";
import type { SeoEntry } from "@/content/seo";

export function createMetadata(entry: SeoEntry, siteUrl: URL): Metadata {
  const canonical = new URL(entry.path, siteUrl);

  return {
    title: entry.title,
    description: entry.description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      siteName: "GT Nventionz",
      title: entry.title,
      description: entry.description,
      url: canonical,
      images: [new URL("/opengraph-image.png", siteUrl)],
    },
    twitter: {
      card: "summary_large_image",
      title: entry.title,
      description: entry.description,
      images: [new URL("/twitter-image.png", siteUrl)],
    },
  };
}
```

Create `src/lib/seo/metadata.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { seoEntries, seoEntry } from "@/content/seo";
import { createMetadata } from "./metadata";

describe("route metadata", () => {
  it("uses unique truthful titles and descriptions", () => {
    const entries = Object.values(seoEntries);
    expect(new Set(entries.map((entry) => entry.title)).size).toBe(entries.length);
    expect(new Set(entries.map((entry) => entry.description)).size).toBe(entries.length);
    expect(entries.every((entry) => !/award-winning|guaranteed|revolutionary/i.test(entry.description))).toBe(true);
  });

  it("builds one absolute canonical origin without application data", () => {
    const metadata = createMetadata(
      seoEntry("/apply"),
      new URL("https://gtnventionz.example"),
    );

    expect(metadata.alternates?.canonical?.toString()).toBe(
      "https://gtnventionz.example/apply",
    );
    expect(JSON.stringify(metadata)).not.toMatch(/applicant|email|budget|summary/i);
  });
});
```

In `src/app/layout.tsx`, set:

```ts
export const metadata: Metadata = {
  metadataBase: new URL(serverEnv.NEXT_PUBLIC_SITE_URL),
  title: {
    default: "GT Nventionz",
    template: "%s | GT Nventionz",
  },
  description:
    "GT Nventionz helps people turn ambitious ideas and established businesses into meaningful digital realities.",
};
```

- [ ] **Step 3: Add deterministic robots, sitemap, and manifest files**

Create `src/app/robots.ts`:

```ts
import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { serverEnv } from "@/env/server";

function normaliseHost(value: string | null): string | null {
  const host = value?.trim().toLowerCase() ?? "";
  if (!host || host.includes(",")) return null;
  return host.endsWith(".") ? host.slice(0, -1) : host;
}

export function robotsFor(
  environment: string | undefined,
  requestHost: string | null,
  canonicalSiteUrl: string,
): MetadataRoute.Robots {
  const canonicalHost = normaliseHost(new URL(canonicalSiteUrl).host);
  const isCanonicalProduction =
    environment === "production" &&
    normaliseHost(requestHost) === canonicalHost;

  if (!isCanonicalProduction) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/_next/", "/api/", "/error"],
    },
    sitemap: "/sitemap.xml",
  };
}

export default async function robots(): Promise<MetadataRoute.Robots> {
  const requestHeaders = await headers();
  const requestHost =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  return robotsFor(
    process.env.VERCEL_ENV,
    requestHost,
    serverEnv.NEXT_PUBLIC_SITE_URL,
  );
}
```

The host gate is deliberate. A staged Production deployment has
`VERCEL_ENV=production`, but its `*.vercel.app` deployment host must remain
non-indexable. The exact same saved artifact becomes indexable only when served
through the approved canonical host after promotion.

Create `src/app/sitemap.ts`:

```ts
import type { MetadataRoute } from "next";
import { canPublishPossibilities } from "@/content/possibilities";
import { primaryRoutes, supportingRoutes } from "@/content/site";
import { serverEnv } from "@/env/server";

export default function sitemap(): MetadataRoute.Sitemap {
  const hrefs = [
    "/",
    ...primaryRoutes.map((route) => route.href),
    ...supportingRoutes.map((route) => route.href),
  ].filter((href) => href !== "/possibilities" || canPublishPossibilities());

  return hrefs.map((href) => ({
    url: new URL(href, serverEnv.NEXT_PUBLIC_SITE_URL).toString(),
    changeFrequency: href === "/" ? "monthly" : "yearly",
    priority: href === "/" ? 1 : href === "/apply" ? 0.9 : 0.7,
  }));
}
```

Create `src/app/manifest.ts`:

```ts
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GT Nventionz",
    short_name: "GT Nventionz",
    description: "Invent. Innovate. Inspire.",
    start_url: "/",
    display: "browser",
    background_color: "#F4F7FB",
    theme_color: "#164FB8",
  };
}
```

Create `src/app/metadata-routes.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { canPublishPossibilities } from "@/content/possibilities";
import manifest from "./manifest";
import { robotsFor } from "./robots";

describe("metadata routes", () => {
  it("blocks every preview from crawling", () => {
    expect(
      robotsFor(
        "preview",
        "gt-nventionz-preview.vercel.app",
        "https://gt-nventionz.example",
      ),
    ).toEqual({
      rules: { userAgent: "*", disallow: "/" },
    });
  });

  it("blocks a staged Production deployment until it serves the canonical host", () => {
    expect(
      robotsFor(
        "production",
        "gt-nventionz-candidate.vercel.app",
        "https://gt-nventionz.example",
      ),
    ).toEqual({
      rules: { userAgent: "*", disallow: "/" },
    });
  });

  it("allows only canonical production and uses approved cobalt", () => {
    expect(
      robotsFor(
        "production",
        "gt-nventionz.example",
        "https://gt-nventionz.example",
      ).rules,
    ).toMatchObject({ allow: "/" });
    expect(manifest()).toMatchObject({
      display: "browser",
      background_color: "#F4F7FB",
      theme_color: "#164FB8",
    });
  });

  it("starts with possibilities unpublished", () => {
    expect(canPublishPossibilities()).toBe(false);
  });
});
```

- [ ] **Step 4: Generate static social images without unsupported WOFF2 loading**

Create `scripts/generate-social-images.mjs`:

```js
import { copyFile, readFile } from "node:fs/promises";
import sharp from "sharp";

const logo = await readFile("public/brand/gt-nventionz-logo-light.svg");
const scaledLogo = await sharp(logo)
  .resize({ height: 300, withoutEnlargement: false })
  .png()
  .toBuffer();
const canvas = Buffer.from(`
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#F4F7FB"/>
    <path d="M0 92H1200M0 538H1200M92 0V630M1108 0V630"
      stroke="#164FB8" stroke-opacity=".18" stroke-width="1"/>
    <circle cx="1044" cy="120" r="7" fill="#164FB8"/>
    <circle cx="156" cy="510" r="7" fill="#164FB8"/>
  </svg>
`);

await sharp(canvas)
  .composite([{ input: scaledLogo, gravity: "centre" }])
  .png({ compressionLevel: 9 })
  .toFile("src/app/opengraph-image.png");

await copyFile(
  "src/app/opengraph-image.png",
  "src/app/twitter-image.png",
);
```

Create both alt files with exactly:

```text
GT Nventionz: Invent. Innovate. Inspire.
```

Run:

```bash
node scripts/generate-social-images.mjs
file src/app/opengraph-image.png src/app/twitter-image.png
```

Expected: both files are 1200 × 630 PNG images. No `ImageResponse` route or WOFF2 font parser is involved.

- [ ] **Step 5: Verify and commit**

Run:

```bash
pnpm test -- src/lib/seo/metadata.test.ts src/app/metadata-routes.test.ts
pnpm typecheck
pnpm lint
pnpm build
git add src/content/seo.ts src/lib/seo src/app scripts/generate-social-images.mjs
git commit -s -m "feat: add truthful search and social metadata" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: tests pass; the build emits robots, sitemap, manifest, and static social-image metadata without duplicated titles or unverified claims.

### Task 3: Add verified structured data with a disabled-until-approved state

**Files:**
- Create: `src/content/verified-company.ts`
- Create: `src/lib/seo/structured-data.ts`
- Create: `src/lib/seo/structured-data.test.ts`
- Create: `src/components/seo/structured-data.tsx`
- Create: `src/components/seo/structured-data.test.tsx`
- Modify: `src/app/layout.tsx`

**Interfaces:**
- Consumes: verified public facts supplied and approved by Godstime and the canonical site URL.
- Produces: `VerifiedCompanyFacts`, `CompanyFactsState`, `companyFactsState`, `buildStructuredData(state)`, and `StructuredData({ state })`. The unverified state builds successfully and emits no JSON-LD.

- [ ] **Step 1: Create an explicit state that never requires invented facts**

Create `src/content/verified-company.ts`:

```ts
import { z } from "zod";

export const verifiedCompanyFactsSchema = z
  .object({
    legalName: z.string().min(1),
    publicName: z.literal("GT Nventionz"),
    canonicalUrl: z.string().url(),
    logoUrl: z.string().url(),
    founderName: z.string().min(1),
    contactEmail: z.string().email(),
    addressCountry: z.string().length(2),
    areaServed: z.array(z.string().min(1)).min(1),
    sameAs: z.array(z.string().url()),
    verifiedAt: z.string().date(),
  })
  .strict();

export type VerifiedCompanyFacts = z.infer<typeof verifiedCompanyFactsSchema>;

export type CompanyFactsState =
  | { status: "unverified" }
  | { status: "verified"; facts: VerifiedCompanyFacts };

export const companyFactsState: CompanyFactsState = {
  status: "unverified",
};
```

Do not change the state to `verified` until Godstime has supplied or approved every populated value. This is an intentional safe state, not a content placeholder.

- [ ] **Step 2: Write the failing schema and rendering tests**

Create `src/lib/seo/structured-data.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import type { CompanyFactsState } from "@/content/verified-company";
import { buildStructuredData } from "./structured-data";

const verified: CompanyFactsState = {
  status: "verified",
  facts: {
    legalName: "GT Nventionz",
    publicName: "GT Nventionz",
    canonicalUrl: "https://gtnventionz.example",
    logoUrl: "https://gtnventionz.example/brand/gt-nventionz-logo-light.svg",
    founderName: "Approved Founder",
    contactEmail: "approved@example.test",
    addressCountry: "IE",
    areaServed: ["Ireland"],
    sameAs: [],
    verifiedAt: "2026-07-23",
  },
};

describe("structured data boundary", () => {
  it("emits nothing while facts are unverified", () => {
    expect(buildStructuredData({ status: "unverified" })).toBeNull();
  });

  it("emits only verified organisation and service facts", () => {
    const result = buildStructuredData(verified);
    expect(result?.["@graph"].map((node) => node["@type"])).toEqual([
      "Organization",
      "ProfessionalService",
    ]);
    expect(JSON.stringify(result)).not.toMatch(
      /aggregateRating|review|award|client|testimonial/i,
    );
  });
});
```

Create `src/components/seo/structured-data.test.tsx`:

```tsx
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StructuredData } from "./structured-data";

describe("StructuredData", () => {
  it("renders no script for an unverified state", () => {
    const { container } = render(
      <StructuredData state={{ status: "unverified" }} />,
    );
    expect(container.querySelector("script")).toBeNull();
  });
});
```

Run:

```bash
pnpm test -- src/lib/seo/structured-data.test.ts src/components/seo/structured-data.test.tsx
```

Expected: FAIL because the builder and component do not exist.

- [ ] **Step 3: Implement the validated graph and escaped renderer**

Create `src/lib/seo/structured-data.ts`:

```ts
import {
  type CompanyFactsState,
  verifiedCompanyFactsSchema,
} from "@/content/verified-company";

type StructuredNode = Record<string, unknown> & { "@type": string };
export type CompanyGraph = {
  "@context": "https://schema.org";
  "@graph": StructuredNode[];
};

export function buildStructuredData(
  state: CompanyFactsState,
): CompanyGraph | null {
  if (state.status !== "verified") return null;

  const facts = verifiedCompanyFactsSchema.parse(state.facts);
  const organisationId = `${facts.canonicalUrl}/#organisation`;
  const serviceId = `${facts.canonicalUrl}/#professional-service`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organisationId,
        name: facts.publicName,
        legalName: facts.legalName,
        url: facts.canonicalUrl,
        logo: facts.logoUrl,
        founder: {
          "@type": "Person",
          name: facts.founderName,
        },
        ...(facts.sameAs.length > 0 ? { sameAs: facts.sameAs } : {}),
      },
      {
        "@type": "ProfessionalService",
        "@id": serviceId,
        name: facts.publicName,
        url: facts.canonicalUrl,
        email: facts.contactEmail,
        address: {
          "@type": "PostalAddress",
          addressCountry: facts.addressCountry,
        },
        areaServed: facts.areaServed,
        provider: { "@id": organisationId },
        knowsAbout: [
          "Websites and ecommerce",
          "Software products",
          "Web and mobile applications",
          "Automation",
          "AI-enabled innovation",
        ],
      },
    ],
  };
}
```

Create `src/components/seo/structured-data.tsx`:

```tsx
import type { CompanyFactsState } from "@/content/verified-company";
import { buildStructuredData } from "@/lib/seo/structured-data";

export function StructuredData({ state }: { state: CompanyFactsState }) {
  const graph = buildStructuredData(state);
  if (!graph) return null;

  const json = JSON.stringify(graph).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
```

Render `<StructuredData state={companyFactsState} />` once at the end of the root layout `<body>`.

- [ ] **Step 4: Verify and commit**

Run:

```bash
pnpm test -- src/lib/seo/structured-data.test.ts src/components/seo/structured-data.test.tsx
pnpm typecheck
pnpm lint
git add src/content/verified-company.ts src/lib/seo src/components/seo src/app/layout.tsx
git commit -s -m "feat: gate verified company structured data" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: the unverified state emits no script, verified fixtures emit exactly two validated nodes, and the app builds without inventing public facts.

### Task 4: Add composed privacy-safe telemetry and bounded operational logs

**Files:**
- Modify: `src/lib/analytics/application-events.ts`
- Modify: `src/lib/analytics/application-events.test.ts`
- Create: `src/lib/analytics/site-events.ts`
- Create: `src/lib/analytics/site-events.test.ts`
- Create: `src/components/analytics/telemetry.tsx`
- Create: `src/components/analytics/telemetry.test.tsx`
- Create: `src/lib/observability/logger.server.ts`
- Create: `src/lib/observability/logger.test.ts`
- Create: `src/instrumentation.ts`
- Create: `src/instrumentation.test.ts`
- Modify: `src/env/server.ts`
- Modify: `.env.example`
- Modify: `src/app/layout.tsx`
- Modify: audience event call sites
- Modify: `src/app/apply/actions.ts`
- Modify: `src/lib/application/submit-application.server.ts`
- Modify: `src/lib/application/submit-application.test.ts`
- Modify: `src/lib/application/process-notifications.server.ts`
- Modify: `src/lib/application/process-notifications.test.ts`
- Modify: `src/lib/application/production-dependencies.server.ts`
- Modify: `tests/integration/application-pipeline.supabase.test.ts`
- Modify: `src/app/api/internal/application-notifications/route.ts`
- Modify: `src/app/api/internal/application-notifications/route.test.ts`

**Interfaces:**
- Consumes: the application plan's `ApplicationEvent`, `applicationEventSchema`, application event call sites, and the brand plan's `AudiencePath`.
- Produces: `SiteEvent`, `siteEventSchema`, `dispatchSiteEvent(event)`,
  fail-closed `trackSiteEvent(event, enabled)`, `Telemetry({ enabled })`,
  `OperationalEventInput`, runtime-strict `logOperationalEvent(event)`,
  `onRequestError`, and wired persistence, notification, abuse, rate-limit,
  worker, and route-failure signals. Application events remain owned by
  `application-events.ts`.

- [ ] **Step 1: Make the predecessor application schema explicitly reusable**

Keep the existing `ApplicationEvent` union unchanged and ensure `src/lib/analytics/application-events.ts` exports this strict runtime schema:

```ts
import { z } from "zod";

export const applicationEventSchema = z.discriminatedUnion("name", [
  z
    .object({
      name: z.literal("application_started"),
      audiencePath: z.enum(["founder", "business"]),
    })
    .strict(),
  z
    .object({
      name: z.literal("application_validation_failed"),
      errorCount: z.number().int().min(1).max(100),
    })
    .strict(),
  z
    .object({
      name: z.literal("application_outcome_selected"),
      outcomeType: z.enum([
        "digital-presence",
        "software-products",
        "ai-enabled-innovation",
      ]),
    })
    .strict(),
  z
    .object({
      name: z.literal("application_completed"),
      audiencePath: z.enum(["founder", "business"]),
      notification: z.enum(["sent", "delayed"]),
    })
    .strict(),
]);

export type ApplicationEvent = z.infer<typeof applicationEventSchema>;
```

Keep the predecessor test cases and add an assertion that `outcomeType: "software-product"` is rejected while `software-products` passes.

- [ ] **Step 2: Compose site-only events around the application owner**

Create `src/lib/analytics/site-events.ts`:

```ts
import { z } from "zod";
import { applicationEventSchema } from "./application-events";

const audienceEventSchema = z
  .object({
    name: z.literal("audience_path_selected"),
    audiencePath: z.enum(["founder", "business"]),
    source: z.enum(["hero", "gateway", "navigation"]),
  })
  .strict();

const webVitalEventSchema = z
  .object({
    name: z.literal("web_vital_recorded"),
    metric: z.enum(["LCP", "CLS", "INP"]),
    routeGroup: z.enum([
      "home",
      "founders",
      "businesses",
      "process",
      "about",
      "apply",
      "support",
      "other",
    ]),
    rating: z.enum(["good", "needs-improvement", "poor"]),
    value: z.number().finite().nonnegative(),
  })
  .strict();

export const siteEventSchema = z.union([
  applicationEventSchema,
  audienceEventSchema,
  webVitalEventSchema,
]);

export type SiteEvent = z.infer<typeof siteEventSchema>;
export const SITE_EVENT_NAME = "gt:site-event" as const;

export function dispatchSiteEvent(event: SiteEvent): void {
  window.dispatchEvent(new CustomEvent(SITE_EVENT_NAME, {
    detail: siteEventSchema.parse(event),
  }));
}

export function routeGroup(pathname: string): Extract<
  SiteEvent,
  { name: "web_vital_recorded" }
>["routeGroup"] {
  if (pathname === "/") return "home";
  if (pathname === "/for-founders") return "founders";
  if (pathname === "/for-businesses") return "businesses";
  if (pathname === "/how-we-create") return "process";
  if (pathname === "/about") return "about";
  if (pathname === "/apply") return "apply";
  if (["/privacy", "/terms", "/accessibility"].includes(pathname)) return "support";
  return "other";
}
```

Create `src/lib/analytics/site-events.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { routeGroup, siteEventSchema } from "./site-events";

describe("site analytics allowlist", () => {
  it("composes the owned application contract", () => {
    expect(
      siteEventSchema.parse({
        name: "application_outcome_selected",
        outcomeType: "software-products",
      }),
    ).toBeTruthy();
  });

  it.each([
    "email",
    "name",
    "organisation",
    "url",
    "summary",
    "impact",
    "budget",
    "timing",
    "referral",
    "reference",
    "idempotencyToken",
  ])("rejects the sensitive key %s", (key) => {
    expect(() =>
      siteEventSchema.parse({
        name: "application_started",
        audiencePath: "founder",
        [key]: "private",
      }),
    ).toThrow();
  });

  it("maps unknown and dynamic URLs to a bounded group", () => {
    expect(routeGroup("/apply?email=private")).toBe("other");
    expect(routeGroup("/privacy")).toBe("support");
  });
});
```

- [ ] **Step 3: Add one explicit server-only telemetry switch**

Extend `src/env/server.ts` without weakening the existing schema:

```ts
const emptyToUndefined = (value: unknown) => (value === "" ? undefined : value);

// Add inside serverEnvSchema:
ENABLE_TELEMETRY: z.preprocess(
  emptyToUndefined,
  z.enum(["true", "false"]).default("false"),
),
```

Add this name with no value to `.env.example`:

```text
ENABLE_TELEMETRY=
```

`ENABLE_TELEMETRY` is server-only. In `src/app/layout.tsx`, pass:

```tsx
const telemetryEnabled =
  serverEnv.ENABLE_TELEMETRY === "true" &&
  process.env.VERCEL_ENV === "production";

<Telemetry enabled={telemetryEnabled} />
```

Do not use a `NEXT_PUBLIC_` telemetry flag.

- [ ] **Step 4: Implement the narrow client boundary**

Create `src/components/analytics/telemetry.tsx`:

```tsx
"use client";

import { Analytics, track } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { usePathname } from "next/navigation";
import { useReportWebVitals } from "next/web-vitals";
import { useEffect } from "react";
import { APPLICATION_EVENT_NAME } from "@/lib/analytics/application-events";
import {
  SITE_EVENT_NAME,
  routeGroup,
  siteEventSchema,
  type SiteEvent,
} from "@/lib/analytics/site-events";

export function trackSiteEvent(
  event: SiteEvent,
  enabled: boolean,
): void {
  if (!enabled) return;
  const parsed = siteEventSchema.parse(event);
  const { name, ...properties } = parsed;
  track(name, properties);
}

export function Telemetry({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!enabled) return;

    const forward = (event: Event) => {
      const parsed = siteEventSchema.safeParse(
        (event as CustomEvent<unknown>).detail,
      );
      if (parsed.success) trackSiteEvent(parsed.data, true);
    };

    window.addEventListener(SITE_EVENT_NAME, forward);
    window.addEventListener(APPLICATION_EVENT_NAME, forward);
    return () => {
      window.removeEventListener(SITE_EVENT_NAME, forward);
      window.removeEventListener(APPLICATION_EVENT_NAME, forward);
    };
  }, [enabled]);

  useReportWebVitals((metric) => {
    if (!enabled || !["LCP", "CLS", "INP"].includes(metric.name)) return;

    trackSiteEvent(
      {
        name: "web_vital_recorded",
        metric: metric.name as "LCP" | "CLS" | "INP",
        routeGroup: routeGroup(pathname),
        rating: metric.rating,
        value: metric.value,
      },
      enabled,
    );
  });

  if (!enabled) return null;

  return (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  );
}
```

Create `src/components/analytics/telemetry.test.tsx`:

```tsx
import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { APPLICATION_EVENT_NAME } from "@/lib/analytics/application-events";
import { Telemetry, trackSiteEvent } from "./telemetry";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("next/web-vitals", () => ({ useReportWebVitals: vi.fn() }));
const { track } = vi.hoisted(() => ({ track: vi.fn() }));
vi.mock("@vercel/analytics/react", () => ({
  Analytics: () => <div data-testid="analytics" />,
  track,
}));
vi.mock("@vercel/speed-insights/next", () => ({
  SpeedInsights: () => <div data-testid="speed-insights" />,
}));

describe("Telemetry", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renders nothing until the server-approved flag is true", () => {
    const { container } = render(<Telemetry enabled={false} />);
    expect(container).toBeEmptyDOMElement();
    trackSiteEvent(
      {
        name: "audience_path_selected",
        audiencePath: "founder",
        source: "hero",
      },
      false,
    );
    act(() => {
      window.dispatchEvent(new CustomEvent(APPLICATION_EVENT_NAME, {
        detail: {
          name: "application_started",
          audiencePath: "founder",
        },
      }));
    });
    expect(track).not.toHaveBeenCalled();
  });

  it("renders both approved providers when enabled", () => {
    const { getByTestId } = render(<Telemetry enabled />);
    expect(getByTestId("analytics")).toBeInTheDocument();
    expect(getByTestId("speed-insights")).toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new CustomEvent(APPLICATION_EVENT_NAME, {
        detail: {
          name: "application_started",
          audiencePath: "founder",
        },
      }));
    });
    expect(track).toHaveBeenCalledWith("application_started", {
      audiencePath: "founder",
    });
  });

  it("drops malformed event details even when enabled", () => {
    render(<Telemetry enabled />);
    act(() => {
      window.dispatchEvent(new CustomEvent(APPLICATION_EVENT_NAME, {
        detail: {
          name: "application_started",
          audiencePath: "founder",
          email: "private@example.test",
        },
      }));
    });
    expect(track).not.toHaveBeenCalled();
  });
});
```

All audience call sites use `dispatchSiteEvent()`. They never import Vercel's
`track()` directly. Application call sites keep using
`dispatchApplicationEvent()` from Plan 2; `Telemetry` is the only listener that
can forward either event family to the provider, and it installs no listeners
while disabled.

- [ ] **Step 5: Implement bounded server logging**

Create `src/lib/observability/logger.server.ts`:

```ts
import "server-only";
import { z } from "zod";

export const operationalEventCodes = [
  "application_persistence_failed",
  "application_notification_failed",
  "application_rate_limited",
  "application_abuse_rejected",
  "notification_worker_failed",
  "route_failed",
] as const;

export const operationalEventInputSchema = z
  .object({
    code: z.enum(operationalEventCodes),
    route: z.enum([
      "apply",
      "home",
      "founders",
      "businesses",
      "process",
      "about",
      "support",
      "worker",
      "unknown",
    ]),
    errorClass: z.enum([
      "database-unavailable",
      "notification-provider",
      "rate-limit",
      "abuse",
      "worker",
      "render",
      "unknown",
    ]),
    count: z.number().int().min(1).max(1_000),
  })
  .strict();

export type OperationalEventInput = z.infer<
  typeof operationalEventInputSchema
>;

function deploymentEnvironment():
  | "production"
  | "preview"
  | "development" {
  return process.env.VERCEL_ENV === "production" ||
    process.env.VERCEL_ENV === "preview"
    ? process.env.VERCEL_ENV
    : "development";
}

export function logOperationalEvent(event: unknown): boolean {
  const parsed = operationalEventInputSchema.safeParse(event);
  if (!parsed.success) return false;

  console.error(JSON.stringify({
    source: "gt-nventionz",
    occurredAt: new Date().toISOString(),
    environment: deploymentEnvironment(),
    code: parsed.data.code,
    route: parsed.data.route,
    errorClass: parsed.data.errorClass,
    count: parsed.data.count,
  }));
  return true;
}
```

Create `src/lib/observability/logger.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { logOperationalEvent } from "./logger.server";

vi.mock("server-only", () => ({}));

describe("operational logger", () => {
  it("emits only the bounded contract", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    logOperationalEvent({
      code: "application_notification_failed",
      route: "apply",
      errorClass: "notification-provider",
      count: 1,
    });

    expect(error).toHaveBeenCalledOnce();
    expect(error.mock.calls[0][0]).not.toMatch(
      /email|applicant|summary|budget|reference/i,
    );
  });

  it("drops a runtime object containing an extra sensitive key", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(logOperationalEvent({
      code: "application_persistence_failed",
      route: "apply",
      errorClass: "database-unavailable",
      count: 1,
      email: "private@example.test",
    })).toBe(false);
    expect(error).not.toHaveBeenCalled();
  });
});
```

Create `src/instrumentation.ts`:

```ts
import type { Instrumentation } from "next";
import { logOperationalEvent } from "@/lib/observability/logger.server";

function boundedRoute(path: string):
  | "apply"
  | "home"
  | "founders"
  | "businesses"
  | "process"
  | "about"
  | "support"
  | "unknown" {
  const pathname = path.split("?")[0];
  if (pathname === "/") return "home";
  if (pathname.startsWith("/apply")) return "apply";
  if (pathname.startsWith("/for-founders")) return "founders";
  if (pathname.startsWith("/for-businesses")) return "businesses";
  if (pathname.startsWith("/how-we-create")) return "process";
  if (pathname.startsWith("/about")) return "about";
  if (
    pathname.startsWith("/privacy") ||
    pathname.startsWith("/terms") ||
    pathname.startsWith("/accessibility")
  ) return "support";
  return "unknown";
}

export const onRequestError: Instrumentation.onRequestError = (
  error,
  request,
  context,
) => {
  void error;
  void context;
  logOperationalEvent({
    code: "route_failed",
    route: boundedRoute(request.path),
    errorClass: "render",
    count: 1,
  });
};
```

`src/instrumentation.test.ts` must call `onRequestError` with a query-bearing
synthetic path and assert that the emitted JSON contains only a bounded route
label, never the raw path, query, exception message, digest, or headers.

Wire the logger into the real application boundaries:

- Add `recordOperationalEvent(event: OperationalEventInput): boolean` to
  `SubmitApplicationDependencies` and `NotificationDependencies`; production
  dependencies bind it to `logOperationalEvent`, while tests use a spy.
- Update the real local-Supabase integration fixture to pass
  `recordOperationalEvent: vi.fn(() => true)` into every directly constructed
  submission and notification dependency object. Assert the post-persistence
  recovery-error case emits the bounded code but still resolves
  `stored/delayed`.
- In `submitApplication`, emit `application_rate_limited` only when the atomic
  reservation returns `allowed: false`.
- In `recoverNotification`, catch every post-persistence delivery or
  notification-state exception, emit one `application_notification_failed`
  event with `route: "apply"`, `errorClass: "unknown"`, and `count: 1`, then
  return the authoritative stored row as `stored/delayed`. Never rethrow into
  the Server Action's save-failure branch.
- In `processNotificationJob`, emit one
  `application_notification_failed` event for each bounded failed channel after
  its failure state is persisted. Never pass the provider result or application
  object to the logger.
- In `submitApplicationAction`, emit `application_abuse_rejected` for the
  honeypot branch and `application_persistence_failed` in the outer persistence
  catch. Do not log `raw`, `formData`, field errors, or the caught value.
- In the authenticated notification-worker route, catch an unexpected worker
  failure, emit `notification_worker_failed`, and return a generic 500 response.
  Authentication failures remain unlogged to avoid an attacker-controlled
  signal storm.
- Route render and Server Component failures flow through `onRequestError`.

Add focused tests at each call site that assert the correct code is emitted
once and the logger receives no exception, provider body, request body, raw
address, user agent, applicant field, hash, or public reference. Runtime schema
rejection is the final guard; TypeScript alone is not treated as a privacy
boundary.

- [ ] **Step 6: Verify and commit**

Run:

```bash
pnpm test -- src/lib/analytics/application-events.test.ts src/lib/analytics/site-events.test.ts src/components/analytics/telemetry.test.tsx src/lib/observability/logger.test.ts src/instrumentation.test.ts src/lib/application/submit-application.test.ts src/lib/application/process-notifications.test.ts src/app/apply/actions.test.ts src/app/api/internal/application-notifications/route.test.ts
pnpm typecheck
pnpm lint
git add src/lib/analytics src/components/analytics src/lib/observability src/instrumentation.ts src/instrumentation.test.ts src/env/server.ts .env.example src/app/layout.tsx src/app/apply/actions.ts src/lib/application src/app/api/internal/application-notifications tests/integration/application-pipeline.supabase.test.ts
git commit -s -m "feat: add privacy-safe site telemetry" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: application events have one owner, telemetry is absent and inert by
default, malformed events fail closed, and every required operational failure
path emits only a runtime-validated bounded event.

### Task 5: Enforce security headers and typed Vercel configuration

**Files:**
- Create: `src/lib/security/headers.ts`
- Create: `src/lib/security/headers.test.ts`
- Create: `vercel.ts`
- Create: `vercel.test.ts`
- Modify: `package.json`
- Modify: `.nvmrc`

**Interfaces:**
- Consumes: the same-origin Next.js application, same-origin Vercel telemetry endpoints, Node.js 24, and `VERCEL_ENV`.
- Produces: `securityHeaders(environment)`, a static CSP compatible with the
  current Next.js bootstrap, a 15-minute authenticated notification-recovery
  cron, and the repository's only Vercel configuration export.

- [ ] **Step 1: Write the header contract**

Create `src/lib/security/headers.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { securityHeaders } from "./headers";

function headerMap(environment: "production" | "preview" | "development") {
  return new Map(
    securityHeaders(environment).map(({ key, value }) => [key, value]),
  );
}

describe("security headers", () => {
  it("uses a bounded CSP without wildcard sources or unsafe-eval", () => {
    const csp = headerMap("preview").get("Content-Security-Policy") ?? "";
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain("*");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).not.toContain("supabase");
    expect(csp).not.toContain("resend");
  });

  it("adds HSTS only to production", () => {
    expect(headerMap("production").has("Strict-Transport-Security")).toBe(true);
    expect(headerMap("preview").has("Strict-Transport-Security")).toBe(false);
    expect(headerMap("development").has("Strict-Transport-Security")).toBe(false);
  });
});
```

Run:

```bash
pnpm test -- src/lib/security/headers.test.ts
```

Expected: FAIL because `headers.ts` does not exist.

- [ ] **Step 2: Implement the complete static header set**

Create `src/lib/security/headers.ts`:

```ts
export type DeploymentEnvironment =
  | "production"
  | "preview"
  | "development";

export type SecurityHeader = {
  key: string;
  value: string;
};

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
].join("; ");

const commonHeaders: SecurityHeader[] = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

export function securityHeaders(
  environment: DeploymentEnvironment,
): SecurityHeader[] {
  if (environment !== "production") return commonHeaders;

  return [
    ...commonHeaders,
    {
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    },
  ];
}
```

This static CSP intentionally permits inline scripts and styles because Next.js emits inline bootstrap/style content and a build-time `vercel.ts` header cannot create per-request nonces. It still prohibits wildcard sources and `unsafe-eval`. Do not claim nonce-based CSP protection unless a later, measured `proxy.ts` implementation actually supplies nonces to both the response header and rendered scripts.

- [ ] **Step 3: Add the typed platform configuration**

Create `vercel.ts`:

```ts
import { routes, type VercelConfig } from "@vercel/config/v1";
import {
  securityHeaders,
  type DeploymentEnvironment,
} from "./src/lib/security/headers";

function deploymentEnvironment(): DeploymentEnvironment {
  const value = process.env.VERCEL_ENV;
  return value === "production" || value === "preview"
    ? value
    : "development";
}

export const config: VercelConfig = {
  framework: "nextjs",
  installCommand: "pnpm install --frozen-lockfile",
  buildCommand: "pnpm build",
  fluid: true,
  cleanUrls: true,
  trailingSlash: false,
  crons: [
    {
      path: "/api/internal/application-notifications",
      schedule: "*/15 * * * *",
    },
  ],
  headers: [
    routes.header("/:path*", securityHeaders(deploymentEnvironment())),
  ],
};
```

Create `vercel.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { config } from "./vercel";

describe("Vercel project configuration", () => {
  it("schedules the authenticated notification outbox", () => {
    expect(config.crons).toEqual([
      {
        path: "/api/internal/application-notifications",
        schedule: "*/15 * * * *",
      },
    ]);
  });

  it("keeps one typed framework and runtime contract", () => {
    expect(config).toMatchObject({
      framework: "nextjs",
      fluid: true,
      cleanUrls: true,
      trailingSlash: false,
    });
  });
});
```

Set:

```json
{
  "engines": {
    "node": "24.x"
  }
}
```

in `package.json`, and write exactly `24` followed by a newline to `.nvmrc`. Do not add `vercel.json`, function memory, or an unused `proxy.ts`.

- [ ] **Step 4: Validate configuration**

Run:

```bash
pnpm test -- src/lib/security/headers.test.ts vercel.test.ts
pnpm typecheck
```

Expected: tests and typecheck pass. Do not run `vercel build` here; Task 8
performs the first Vercel build only after the authenticated project link and
environment pulls are verified.

- [ ] **Step 5: Commit**

```bash
git add src/lib/security vercel.ts vercel.test.ts package.json pnpm-lock.yaml .nvmrc
git commit -s -m "feat: harden Vercel runtime configuration" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: the repository has one Vercel configuration source and no orphaned proxy file.

### Task 6: Add branded error recovery and prove integrated journeys

**Files:**
- Create: `src/components/recovery/error-panel.tsx`
- Create: `src/components/recovery/error-panel.test.tsx`
- Create: `src/app/error.tsx`
- Create: `src/app/global-error.tsx`
- Modify: `src/lib/application/submit-application.server.ts`
- Create: `src/lib/application/submit-application.integration.test.ts`
- Create: `tests/e2e/navigation-and-theme.spec.ts`
- Create: `tests/e2e/accessibility.spec.ts`
- Review and retain: `tests/e2e/application.spec.ts`
- Create: `tests/e2e/application-public.spec.ts`
- Modify: practical target owners in `src/components/layout/`
- Modify: practical target owners in `src/components/audience/`
- Modify: practical target owners in `src/components/application/`

**Interfaces:**
- Consumes: `Theme`, the Shark-powered shell, `ApplicationActionState`,
  `ApplicationInput`, `SubmitApplicationDependencies`, the production Server
  Action binding, and Task 1's isolated local recovery harness.
- Produces: `ErrorPanel({ reset, global })`, direct verification of
  `submitApplication(input, dependencies)`, deterministic in-process service
  tests, production-like public Playwright journeys, and retained browser proof
  of successful persistence, stored notification failure, and idempotent
  duplicate behavior without exposing a selector in any Vercel artifact.

- [ ] **Step 1: Add reusable branded recovery boundaries**

Create `src/components/recovery/error-panel.tsx`:

```tsx
"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export function ErrorPanel({
  reset,
  global = false,
}: {
  reset: () => void;
  global?: boolean;
}) {
  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-20"
    >
      <p className="font-body text-sm uppercase tracking-[0.18em] text-muted-foreground">
        {global ? "Experience interrupted" : "This route paused"}
      </p>
      <h1 className="mt-4 font-display text-5xl text-foreground">
        Something did not complete.
      </h1>
      <p className="mt-6 max-w-xl text-lg text-muted-foreground">
        Your next step is still available. Try this view again or return to
        the main experience.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button type="button" onClick={reset}>
          Try again
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Return home</Link>
        </Button>
      </div>
    </main>
  );
}
```

Create `src/app/error.tsx`:

```tsx
"use client";

import { useEffect } from "react";
import { ErrorPanel } from "@/components/recovery/error-panel";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    void error.digest;
  }, [error]);

  return <ErrorPanel reset={reset} />;
}
```

Create `src/app/global-error.tsx`:

```tsx
"use client";

import { ErrorPanel } from "@/components/recovery/error-panel";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <ErrorPanel reset={reset} global />
      </body>
    </html>
  );
}
```

Create `src/components/recovery/error-panel.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ErrorPanel } from "./error-panel";

describe("ErrorPanel", () => {
  it("offers retry and home recovery without exposing an exception", async () => {
    const reset = vi.fn();
    render(<ErrorPanel reset={reset} />);

    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Return home" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(document.body.textContent).not.toMatch(/stack|digest|database/i);
  });
});
```

- [ ] **Step 2: Preserve the production-safe application service seam**

Keep the application plan's complete pure seam unchanged:

```ts
export async function submitApplication(
  input: ApplicationInput,
  dependencies: SubmitApplicationDependencies,
): Promise<ApplicationActionState>;
```

`src/app/apply/actions.ts` remains the only public action and calls:

```ts
return submitApplication(parsed.data, productionSubmitDependencies);
```

`productionSubmitDependencies` must be imported directly from
`src/lib/application/production-dependencies.server.ts`. In ordinary
development and every production or Vercel environment it resolves to an
immutable composition of the real Supabase repository, notification processor,
clock, HMAC helpers, trusted proxy metadata adapter, operational recorder, and
reference generator. The Server Action never inspects a request header, query
parameter, cookie, submitted field, or public environment variable to choose a
dependency object.

The sole exception is the already-audited `e2eAdaptersEnabled()` check in that
server-only composition root. It may select the Plan 2 in-memory dependency only
when `APPLICATION_E2E_ADAPTERS=1`, `NODE_ENV !== "production"`, and no
`VERCEL_ENV` exists. Do not delete the adapter or its recovery tests. Task 1's
negative build and module-reset tests are the release gate proving that this seam
cannot enter a production or Vercel runtime.

- [ ] **Step 3: Prove persistence and notification outcomes by direct dependency injection**

Create `src/lib/application/submit-application.integration.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import type { ApplicationRepository } from "./repository.server";
import type { ApplicationInput } from "./schema";
import type { SubmitApplicationDependencies } from "./submit-application.server";
import { submitApplication } from "./submit-application.server";

const input: ApplicationInput = {
  audiencePath: "founder",
  applicantName: "Synthetic Applicant",
  email: "synthetic@example.test",
  organisationName: "",
  websiteUrl: "",
  opportunitySummary:
    "A synthetic opportunity used only to verify the submission boundary.",
  intendedImpact: "Verify truthful persistence and recovery behaviour.",
  outcomeTypes: ["software-products"],
  currentStage: "exploring",
  budgetRange: "prefer-to-discuss",
  desiredTiming: "flexible",
  referralSource: "",
  privacyConsent: "accepted",
  idempotencyToken: "00000000-0000-4000-8000-000000000000",
};

function dependencies(notification: "sent" | "failed"): {
  services: SubmitApplicationDependencies;
  order: string[];
} {
  const order: string[] = [];
  const repository = {
    findByIdempotencyHash: vi.fn().mockResolvedValue(null),
    reserveAttempt: vi.fn().mockResolvedValue({
      allowed: true,
      retryAfterSeconds: 0,
    }),
    insert: vi.fn().mockImplementation(async () => {
      order.push("persisted");
      return {
        kind: "inserted" as const,
        application: {
        id: "synthetic-id",
        publicReference: "GTN-ABCDEFGH23",
        notificationStatus: "pending",
        },
      };
    }),
    claimNotificationById: vi.fn().mockResolvedValue(null),
    claimDueNotifications: vi.fn().mockResolvedValue([]),
    markChannelSent: vi.fn().mockResolvedValue(undefined),
    markChannelFailed: vi.fn().mockResolvedValue(undefined),
    refreshNotificationStatus: vi.fn(),
  } satisfies ApplicationRepository;

  return {
    order,
    services: {
      repository,
      now: () => new Date("2026-07-23T12:00:00.000Z"),
      createPublicReference: () => "GTN-ABCDEFGH23",
      hashIdempotencyToken: () => "idempotency-hash",
      deriveAbuseHash: async () => "abuse-hash",
      recordOperationalEvent: vi.fn(() => true),
      processNotificationById: vi.fn().mockImplementation(async () => {
        order.push("notified");
        return {
          id: "synthetic-id",
          publicReference: "GTN-ABCDEFGH23",
          notificationStatus: notification,
        };
      }),
    },
  };
}

describe("application service seam", () => {
  it.each([
    ["sent", "sent"],
    ["failed", "delayed"],
  ] as const)("stores before reporting %s notification", async (mode, expected) => {
    const { services, order } = dependencies(mode);
    const result = await submitApplication(input, services);

    expect(services.repository.insert).toHaveBeenCalledOnce();
    expect(order).toEqual(["persisted", "notified"]);
    expect(result).toMatchObject({
      status: "stored",
      notification: expected,
      reference: "GTN-ABCDEFGH23",
    });
  });

  it("returns the first row for a repeated idempotency token", async () => {
    const { services } = dependencies("sent");
    const find = vi.mocked(services.repository.findByIdempotencyHash);
    find
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: "synthetic-id",
        publicReference: "GTN-ABCDEFGH23",
        notificationStatus: "sent",
      });

    const first = await submitApplication(input, services);
    const second = await submitApplication(input, services);

    expect(services.repository.insert).toHaveBeenCalledOnce();
    expect(first).toMatchObject({ reference: "GTN-ABCDEFGH23" });
    expect(second).toMatchObject({ reference: "GTN-ABCDEFGH23" });
  });
});
```

This test injects services in-process. It does not add a fake route, runtime switch, browser cookie, or production-build fixture.

- [ ] **Step 4: Add exact navigation and theme journeys**

Create `tests/e2e/navigation-and-theme.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test("first visit is light even when the OS prefers dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  const response = await page.goto("/");
  const html = await response?.text();
  expect(html).toContain('data-theme="light"');
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("explicit Midnight Cobalt persists without a light response", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByTestId("theme-toggle").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const response = await page.goto("/for-founders");
  const html = await response?.text();
  expect(html).toContain('data-theme="dark"');
  expect(html).not.toContain('data-theme="light"');
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("audience choice updates the application path but does not trap navigation", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByTestId("hero-founder-path").click();
  await expect(page).toHaveURL(/\/for-founders$/);
  await expect(page.getByRole("link", { name: /apply/i }).first()).toHaveAttribute(
    "href",
    "/apply?audience=founder",
  );
  await page.getByRole("link", { name: "Businesses" }).click();
  await expect(page).toHaveURL(/\/for-businesses$/);
});

test("mobile menu remains keyboard operable", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium-pixel-7");
  await page.goto("/");
  const menu = page.getByRole("button", { name: /menu|navigation/i });
  await menu.focus();
  await menu.press("Enter");
  await page.getByRole("link", { name: "How We Create" }).press("Enter");
  await expect(page).toHaveURL(/\/how-we-create$/);
});
```

- [ ] **Step 5: Add accessibility journeys**

Create `tests/e2e/accessibility.spec.ts`:

```ts
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const routes = [
  "/",
  "/for-founders",
  "/for-businesses",
  "/how-we-create",
  "/about",
  "/apply",
] as const;

for (const route of routes) {
  test(`${route} passes the automated WCAG scan`, async ({ page }) => {
    await page.goto(route);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}

test("reduced motion keeps content and actions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator('[data-motion="active"]')).toHaveCount(0);
  await expect(page.locator('[data-motion="static"]').first()).toBeVisible();
  await expect(page.getByRole("link", { name: /apply/i }).first()).toBeVisible();
});

test("320 CSS pixels and 200 percent zoom retain every action", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/apply?audience=founder");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
  await expect(page.getByRole("button", { name: /next|submit/i }).first()).toBeVisible();
});

test("declared touch targets meet the 44 pixel contract", async ({ page }) => {
  await page.goto("/");
  const controls = page.locator("[data-touch-target]");
  const count = await controls.count();
  expect(count).toBeGreaterThan(0);

  for (let index = 0; index < count; index += 1) {
    const control = controls.nth(index);
    if (!(await control.isVisible())) continue;
    const box = await control.boundingBox();
    if (!box) continue;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});
```

Add `data-touch-target` only to navigation controls, buttons, icon controls, and
the clickable wrappers for checkbox/radio controls that the design contract
intends to size to at least 44 × 44 CSS pixels. Do not apply the assertion to
inline text links or native form inputs that meet WCAG 2.2 target-size spacing
exceptions. The 200% case is supplemented by Godstime's manual browser-zoom
check in Task 8; CSS root-size emulation alone is not accepted as final proof.

- [ ] **Step 6: Keep both recovery and production-like browser application coverage**

Keep Plan 2's `tests/e2e/application.spec.ts` unchanged as the local-only
recovery suite. It must continue to prove successful persistence, stored
notification failure, retry with preserved answers, pending double-activation,
and repeated-token single-row behavior through the four-step UI.

Create `tests/e2e/application-public.spec.ts` for production-like and remote
deployments:

```ts
import { expect, test } from "@playwright/test";

test("founder and business links preselect the public application", async ({
  page,
}) => {
  await page.goto("/for-founders");
  await page.getByRole("link", { name: /apply/i }).first().click();
  await expect(page).toHaveURL(/audience=founder/);
  await expect(page.getByLabel(/founder|idea/i).first()).toBeChecked();
});

test("invalid submission focuses the summary and preserves entered values", async ({
  page,
}) => {
  await page.goto("/apply?audience=business");
  const applicantName = page.getByLabel("Your name", { exact: true });
  await applicantName.fill("S");
  await page.getByRole("button", { name: /next|submit/i }).click();
  await expect(page.getByRole("alert")).toBeFocused();
  await expect(applicantName).toHaveValue("S");
});

test("application answers never enter analytics requests or console output", async ({
  page,
}) => {
  const marker = "PRIVATE-E2E-MARKER";
  const leaked: string[] = [];
  page.on("request", (request) => {
    if (
      request.url().includes("/_vercel/insights") &&
      request.postData()?.includes(marker)
    ) {
      leaked.push(request.url());
    }
  });
  page.on("console", (message) => {
    if (message.text().includes(marker)) leaked.push(message.text());
  });

  await page.goto("/apply?audience=founder");
  await page.getByLabel("Your name", { exact: true }).fill(marker);
  expect(leaked).toEqual([]);
});
```

The production-like suite has no failure selector. Successful persistence,
notification failure, duplicate idempotency, and call order remain mandatory in
the isolated browser recovery suite and injected integration tests. Preview and
staged Production additionally prove real persistence and duplicate behavior
with approved synthetic data; they do not deliberately break a live provider.

- [ ] **Step 7: Verify and commit**

Run:

```bash
pnpm test -- src/components/recovery/error-panel.test.tsx src/lib/application/submit-application.integration.test.ts
pnpm exec playwright test tests/e2e/navigation-and-theme.spec.ts tests/e2e/accessibility.spec.ts tests/e2e/application-public.spec.ts
pnpm test:e2e:application
pnpm typecheck
pnpm lint
git add src/components/recovery src/components/layout src/components/audience src/components/application src/app/error.tsx src/app/global-error.tsx src/lib/application tests/e2e
git commit -s -m "test: prove inclusive recovery journeys" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: error boundaries recover without leaking exception details,
dependency-injected tests prove stored/sent, stored/delayed, and idempotent
duplicate states; the isolated browser suite proves the same recovery contracts
through the UI; and the production-like browser suite exposes no fake selector.

### Task 7: Lock visual quality and performance budgets

**Files:**
- Create: `tests/visual/core-routes.spec.ts`
- Create: `tests/performance/homepage.spec.ts`
- Create: `scripts/check-homepage-js-budget.mjs`
- Create: `lighthouserc.cjs`
- Modify: `package.json`
- Create after approval: `tests/visual/core-routes.spec.ts-snapshots/*`

**Interfaces:**
- Consumes: both theme cookies, Playwright's `PLAYWRIGHT_BASE_URL` and `PLAYWRIGHT_EXTERNAL_SERVER`, the six core routes, and the production build.
- Produces: approved screenshots, a deterministic same-origin compressed-JavaScript measurement, Lighthouse thresholds, and a single documented server lifecycle used locally and in CI.

- [ ] **Step 1: Add deterministic visual baselines**

Create `tests/visual/core-routes.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

const routes = [
  ["/", "home"],
  ["/for-founders", "founders"],
  ["/for-businesses", "businesses"],
  ["/how-we-create", "process"],
  ["/about", "about"],
  ["/apply", "apply"],
] as const;

const themes = ["light", "dark"] as const;

for (const [route, slug] of routes) {
  for (const theme of themes) {
    test(`${slug} ${theme} visual`, async ({ context, page }) => {
      await context.addCookies([
        {
          name: "gt-theme",
          value: theme,
          url: "http://127.0.0.1:3000",
          sameSite: "Lax",
        },
      ]);
      await page.goto(route);
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`${slug}-${theme}.png`, {
        fullPage: true,
        animations: "disabled",
        maxDiffPixelRatio: 0.003,
      });
    });
  }
}

test("home reduced-motion visual", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot("home-reduced-motion.png", {
    fullPage: true,
    animations: "disabled",
    maxDiffPixelRatio: 0.003,
  });
});
```

Before accepting generated snapshots, Godstime must inspect every desktop/mobile and light/dark image. Do not use `--update-snapshots` after a failure unless the visual change is intentional and approved.

- [ ] **Step 2: Add the exact JavaScript budget script**

Create `scripts/check-homepage-js-budget.mjs`:

```js
import { gzipSync } from "node:zlib";
import { chromium } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";
const origin = new URL(baseURL).origin;
const bodies = new Map();
const responseTasks = [];
const browser = await chromium.launch();
const page = await browser.newPage();

page.on("response", (response) => {
  responseTasks.push((async () => {
    const url = new URL(response.url());
    const contentType = response.headers()["content-type"] ?? "";
    const isJavaScript =
      contentType.includes("javascript") ||
      url.pathname.endsWith(".js") ||
      url.pathname.endsWith(".mjs");

    if (url.origin !== origin || !isJavaScript || bodies.has(url.href)) return;
    if (!response.ok()) throw new Error(`JavaScript request failed: ${url.href}`);
    bodies.set(url.href, await response.body());
  })());
});

await page.goto(baseURL, { waitUntil: "networkidle" });
await page.waitForTimeout(1_000);
await Promise.all(responseTasks);
await browser.close();

const rows = [...bodies.entries()]
  .map(([url, body]) => ({ url, bytes: gzipSync(body).byteLength }))
  .sort((left, right) => right.bytes - left.bytes);
const total = rows.reduce((sum, row) => sum + row.bytes, 0);

for (const row of rows) {
  process.stdout.write(`${String(row.bytes).padStart(8)} ${row.url}\n`);
}
process.stdout.write(`${String(total).padStart(8)} TOTAL_GZIP_BYTES\n`);

if (total > 204_800) {
  process.stderr.write(
    `Homepage JavaScript budget exceeded: ${total} > 204800 bytes\n`,
  );
  process.exitCode = 1;
}
```

This includes framework, layout, animation, analytics, and shared same-origin chunks required by the first homepage load.

- [ ] **Step 3: Add Lighthouse CI and a direct homepage contract**

Create `lighthouserc.cjs`:

```js
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";

module.exports = {
  ci: {
    collect: {
      numberOfRuns: 3,
      url: [
        `${baseURL}/`,
        `${baseURL}/for-founders`,
        `${baseURL}/for-businesses`,
      ],
      settings: {
        preset: "desktop",
        onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.9 }],
        "categories:accessibility": ["error", { minScore: 0.95 }],
        "categories:best-practices": ["error", { minScore: 0.95 }],
        "categories:seo": ["error", { minScore: 0.95 }],
        "largest-contentful-paint": ["error", { maxNumericValue: 2500 }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.1 }],
        "total-blocking-time": ["error", { maxNumericValue: 200 }],
      },
    },
  },
};
```

Create `tests/performance/homepage.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test("homepage has no autoplay video and keeps bounded SVG complexity", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("video[autoplay]")).toHaveCount(0);
  const svgNodes = await page
    .getByTestId("possibility-field")
    .locator("*")
    .count();
  expect(svgNodes).toBeLessThanOrEqual(180);
});

test("off-screen custom motion pauses", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("final-application-cta").scrollIntoViewIfNeeded();
  await expect(page.getByTestId("possibility-field")).toHaveAttribute(
    "data-motion",
    "static",
  );
});
```

Field INP remains an operational 75th-percentile gate because Lighthouse cannot prove field INP.

- [ ] **Step 4: Run every budget under one explicit server lifecycle**

Run:

```bash
pnpm build
pnpm start &
site_pid=$!
trap 'kill "$site_pid" 2>/dev/null || true' EXIT
for attempt in {1..60}; do
  curl -fsS http://127.0.0.1:3000/ >/dev/null && break
  kill -0 "$site_pid" 2>/dev/null || exit 1
  sleep 1
done
curl -fsS http://127.0.0.1:3000/ >/dev/null
PLAYWRIGHT_EXTERNAL_SERVER=1 pnpm test:visual
PLAYWRIGHT_EXTERNAL_SERVER=1 pnpm test:performance
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 node scripts/check-homepage-js-budget.mjs
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 pnpm lighthouse
```

Expected: the server becomes healthy within 60 seconds, approved screenshots match, the JavaScript total is at most 204,800 gzip bytes, SVG nodes are at most 180, and every Lighthouse assertion passes. The trap always terminates the server.

- [ ] **Step 5: Simplify before raising a budget**

If a gate fails, inspect animation islands, font subsets, client boundaries, third-party scripts, SVG node count, image sizing, and route splitting. Do not raise a threshold without Godstime's explicit written approval and measured evidence.

- [ ] **Step 6: Commit**

```bash
git add tests/visual tests/performance scripts/check-homepage-js-budget.mjs lighthouserc.cjs package.json pnpm-lock.yaml
git commit -s -m "test: enforce visual and performance budgets" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: the commit contains only approved baselines and executable budget tooling.

### Task 8: Create and execute the preview-to-staged-production launch ledger

**Files:**
- Create: `docs/launch/launch-readiness.md`
- Create: `docs/launch/environment-contract.md`
- Create: `docs/launch/observability.md`
- Create: `docs/launch/visual-approval.md`
- Create: `tests/e2e/deployment-contract.spec.ts`
- Modify: `.env.example`

**Interfaces:**
- Consumes: all local gates, the Task 1 Vercel link, Preview and Production
  environments, optional Deployment Protection automation bypass, Supabase,
  Resend, the canonical domain, Godstime's approval, and the deployment URLs
  emitted below.
- Produces: a verified non-indexable Preview deployment, a separately verified
  non-indexable staged Production deployment, pre-promotion security-header
  evidence, the exact promoted URL, the previous production URL, cron and alert
  evidence, post-launch canonical/indexability evidence, and an executable
  rollback command.

- [ ] **Step 1: Reconfirm the authenticated project binding**

```bash
vercel --version
vercel whoami
test -f .vercel/project.json
vercel project inspect
```

Expected: the version is newer than `56.2.1`, the intended account is
authenticated, `.vercel/project.json` exists, and the linked project and team
still match the exact GT Nventionz selection from Task 1.

- [ ] **Step 2: Write the environment and observability contracts**

Create `docs/launch/environment-contract.md` with this table and fill only the owner and verification-result columns; never write secret values:

```markdown
# Environment contract

| Variable | Exposure | Preview | Production | Owner | Verification |
| --- | --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Browser-safe origin | Required | Required |  | Absolute HTTPS URL |
| `SUPABASE_URL` | Server only | Required | Required |  | Admin client health check |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Required | Required |  | Masked Vercel metadata only |
| `APPLICATION_FINGERPRINT_SECRET` | Server only | Required | Required |  | Minimum 32 characters, value never read back |
| `RESEND_API_KEY` | Server only | Required | Required |  | Synthetic acknowledgement |
| `APPLICATION_FROM_EMAIL` | Server only | Required | Required |  | Verified sending domain |
| `APPLICATION_NOTIFICATION_EMAIL` | Server only | Required | Required |  | Synthetic internal notification |
| `CRON_SECRET` | Server only | Required | Required |  | Minimum 32 characters, value never read back |
| `ENABLE_TELEMETRY` | Server only | Reviewed | Reviewed |  | `false` until legal approval; then `true` |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | Local automation only | If protection enabled | If protection enabled |  | Header injection verified; value never printed or committed |
```

Create `docs/launch/observability.md`:

```markdown
# Observability contract

| Signal | Vercel query or metric | Trigger | Destination alias | Verified |
| --- | --- | --- | --- | --- |
| Persistence failure | `application_persistence_failed` | Any event in 5 minutes |  | [ ] |
| Notification failure | `application_notification_failed` | Any event in 15 minutes |  | [ ] |
| Elevated rate limiting | `application_rate_limited` | 10 events in 15 minutes |  | [ ] |
| Elevated honeypot rejection | `application_abuse_rejected` | 10 events in 15 minutes |  | [ ] |
| Worker failure | `notification_worker_failed` | Any event in 15 minutes |  | [ ] |
| Route failure | `route_failed` | Any event in 5 minutes |  | [ ] |
| LCP | Speed Insights p75 LCP | Above 2.5 s |  | [ ] |
| CLS | Speed Insights p75 CLS | Above 0.1 |  | [ ] |
| INP | Speed Insights p75 INP | Above 200 ms |  | [ ] |

Destination aliases name a team or channel, never an email address, webhook, token, or applicant identifier.
```

In the Vercel dashboard, create each rule exactly as listed, trigger a synthetic
bounded event where possible, and check `Verified` only after the intended
destination receives it. Confirm the `/api/internal/application-notifications`
cron appears with the 15-minute schedule after the staged Production deployment
and record one authenticated invocation. Vercel does not retry a failed cron
invocation, so the operational alert is mandatory. If the current Vercel plan
cannot configure the schedule or a required rule, keep launch blocked and record
the plan limitation.

- [ ] **Step 3: Create the launch and visual ledgers**

Create `docs/launch/visual-approval.md`:

```markdown
# Visual approval

- [ ] Desktop Porcelain Cobalt core routes approved
- [ ] Desktop Midnight Cobalt core routes approved
- [ ] Mobile Porcelain Cobalt core routes approved
- [ ] Mobile Midnight Cobalt core routes approved
- [ ] Reduced-motion homepage approved
- [ ] 200% browser zoom approved
- [ ] Keyboard and visible-focus journey approved

Approved by:
Approved UTC:
Approved commit:
```

Create `docs/launch/launch-readiness.md`:

```markdown
# Launch readiness

## Exact artifacts

- Source commit:
- Preview deployment URL:
- Staged production deployment URL:
- Previous production deployment URL:
- Promoted deployment URL:
- Promotion UTC:

## Required gates

- [ ] Local unit, type, lint, build, database, E2E, visual, JS, and Lighthouse gates pass
- [ ] Both audience journeys and legal copy are approved
- [ ] Company/founder facts are verified and JSON-LD is emitted; until then its confirmed absence keeps launch blocked
- [ ] Font licences are recorded
- [ ] Both themes pass contrast and visual review
- [ ] Desktop, mobile, keyboard, 200% zoom, and reduced motion pass
- [ ] Stored success, stored notification failure, and idempotent duplicate are proven with synthetic data
- [ ] No fabricated claim, client, result, award, testimonial, team member, or metric appears
- [ ] Possibilities remains gated unless two verified publishable entries exist
- [ ] Field Web Vitals and operational alerts are configured
- [ ] `docs/launch/visual-approval.md` is signed by Godstime
- [ ] Rollback target and command are recorded
```

Create `tests/e2e/deployment-contract.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test.describe("deployed security and crawl contract", () => {
  test.skip(
    process.env.DEPLOYMENT_CONTRACT !== "1",
    "Runs only against an explicit deployed URL",
  );

  test("serves the required security headers before promotion", async ({
    request,
  }) => {
    const response = await request.get("/");
    expect(response.ok()).toBe(true);
    const headers = response.headers();
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-frame-options"]).toBe("DENY");
    if (process.env.EXPECT_HSTS === "1") {
      expect(headers["strict-transport-security"]).toContain("max-age=");
    }
  });

  test("uses the host-aware indexing contract", async ({ request }) => {
    const response = await request.get("/robots.txt");
    expect(response.ok()).toBe(true);
    const body = await response.text();

    if (process.env.EXPECT_INDEXING === "1") {
      expect(body).toContain("Allow: /");
      expect(body).toContain("Sitemap:");
      expect(body).not.toContain("Disallow: /");
    } else {
      expect(body).toContain("Disallow: /");
    }
  });
});
```

If Deployment Protection is enabled, enter its automation bypass secret through
a hidden terminal prompt and export it for Playwright. Never paste the value
into a command, plan, log, or repository file:

```bash
read -s "VERCEL_AUTOMATION_BYPASS_SECRET?Vercel automation bypass secret: "
export VERCEL_AUTOMATION_BYPASS_SECRET
printf '\n'
```

- [ ] **Step 4: Commit the ledger skeleton, then run the complete local gate with one server lifecycle**

Commit the unfilled ledger structure before expecting a clean tree:

```bash
git add docs/launch .env.example tests/e2e/deployment-contract.spec.ts
git commit -s -m "docs: add launch verification ledger" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Then run:

```bash
git status --short
pnpm supabase start
pnpm supabase status
pnpm supabase db reset
local_supabase_env="$(mktemp /tmp/gt-nventionz-supabase.XXXXXX)"
trap 'rm -f "$local_supabase_env"' EXIT
pnpm supabase status -o env > "$local_supabase_env"
(
  set -a
  . "$local_supabase_env"
  set +a
  export SUPABASE_URL="$API_URL"
  export SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY"
  RUN_SUPABASE_INTEGRATION=1 \
    pnpm vitest run tests/integration/application-pipeline.supabase.test.ts
)
rm -f "$local_supabase_env"
trap - EXIT
pnpm supabase test db
pnpm test
pnpm typecheck
pnpm lint
pnpm test:e2e:application
pnpm build
pnpm start &
site_pid=$!
trap 'kill "$site_pid" 2>/dev/null || true' EXIT
for attempt in {1..60}; do
  curl -fsS http://127.0.0.1:3000/ >/dev/null && break
  kill -0 "$site_pid" 2>/dev/null || exit 1
  sleep 1
done
curl -fsS http://127.0.0.1:3000/ >/dev/null
PLAYWRIGHT_EXTERNAL_SERVER=1 pnpm test:e2e
PLAYWRIGHT_EXTERNAL_SERVER=1 pnpm test:visual
PLAYWRIGHT_EXTERNAL_SERVER=1 pnpm test:performance
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 node scripts/check-homepage-js-budget.mjs
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 pnpm lighthouse
git diff --check
```

Expected: the initial `git status --short` is empty, the pinned local Supabase
stack is healthy, the production repository passes against real local
Postgres with an injected deterministic notifier, both the isolated recovery
suite and production-like suites pass, the server becomes healthy, every
command exits 0, and the trap terminates the server.

- [ ] **Step 5: Create and inspect a Preview deployment**

Run:

```bash
vercel pull --yes --environment=preview
vercel build
preview_url="$(vercel deploy --prebuilt)"
vercel inspect "$preview_url" --wait
PLAYWRIGHT_BASE_URL="$preview_url" PLAYWRIGHT_EXTERNAL_SERVER=1 pnpm test:e2e
PLAYWRIGHT_BASE_URL="$preview_url" PLAYWRIGHT_EXTERNAL_SERVER=1 pnpm test:performance
PLAYWRIGHT_BASE_URL="$preview_url" node scripts/check-homepage-js-budget.mjs
DEPLOYMENT_CONTRACT=1 EXPECT_INDEXING=0 \
  PLAYWRIGHT_BASE_URL="$preview_url" PLAYWRIGHT_EXTERNAL_SERVER=1 \
  pnpm exec playwright test tests/e2e/deployment-contract.spec.ts
```

Expected: `preview_url` is an HTTPS Vercel deployment, the common security
headers are present, Preview robots disallow crawling, all automated gates pass
against it, and the URL is recorded in
`docs/launch/launch-readiness.md`.

Manually verify real Preview Supabase and Resend connectivity with approved synthetic data. Confirm one stored result, one public reference, notification state, bounded logs, and no secret or application-answer leakage.

- [ ] **Step 6: Build and verify a staged Production artifact**

A Preview deployment cannot be promoted as the exact same artifact: Vercel rebuilds it with Production environment variables. Therefore create a staged Production deployment and verify that exact deployment before promotion:

```bash
vercel pull --yes --environment=production
vercel build --prod
production_candidate_url="$(vercel deploy --prebuilt --prod --skip-domain)"
vercel inspect "$production_candidate_url" --wait
PLAYWRIGHT_BASE_URL="$production_candidate_url" PLAYWRIGHT_EXTERNAL_SERVER=1 pnpm test:e2e
PLAYWRIGHT_BASE_URL="$production_candidate_url" PLAYWRIGHT_EXTERNAL_SERVER=1 pnpm test:performance
PLAYWRIGHT_BASE_URL="$production_candidate_url" node scripts/check-homepage-js-budget.mjs
DEPLOYMENT_CONTRACT=1 EXPECT_INDEXING=0 EXPECT_HSTS=1 \
  PLAYWRIGHT_BASE_URL="$production_candidate_url" \
  PLAYWRIGHT_EXTERNAL_SERVER=1 \
  pnpm exec playwright test tests/e2e/deployment-contract.spec.ts
```

Expected: `production_candidate_url` is a staged Production deployment using
Production environment variables but not the canonical domain. Its CSP and
security headers pass before promotion, HSTS is present, and host-aware robots
still disallow crawling. Record it in the launch ledger, submit one approved
synthetic application through the real service boundary, verify only its
reference/status metadata in Supabase, and complete Godstime's desktop/mobile
visual review against this exact URL.

- [ ] **Step 7: Record the rollback target, then promote the verified artifact**

Before promotion, use the Vercel dashboard or `vercel list --prod` plus `vercel inspect <url>` to identify the current known-good production URL and record it as `Previous production deployment URL`.

Only after every ledger gate is checked, run:

```bash
vercel promote "$production_candidate_url"
vercel promote status
```

Expected: promotion completes and the canonical production domains point to `production_candidate_url` without rebuilding it. Record the promoted URL and UTC timestamp.

- [ ] **Step 8: Run post-promotion smoke and monitoring checks**

Run:

```bash
vercel httpstat /
canonical_origin="$(
  node --env-file=.vercel/.env.production.local \
    -e 'process.stdout.write(new URL(process.env.NEXT_PUBLIC_SITE_URL).origin)'
)"
for route in / /for-founders /for-businesses /how-we-create /about /apply /privacy /terms /accessibility; do
  curl -fsS "${canonical_origin}${route}" >/dev/null
done
curl -fsSI "${canonical_origin}/" | rg -i 'content-security-policy|strict-transport-security|x-content-type-options|referrer-policy'
PLAYWRIGHT_BASE_URL="$canonical_origin" PLAYWRIGHT_EXTERNAL_SERVER=1 pnpm test:e2e
DEPLOYMENT_CONTRACT=1 EXPECT_INDEXING=1 EXPECT_HSTS=1 \
  PLAYWRIGHT_BASE_URL="$canonical_origin" PLAYWRIGHT_EXTERNAL_SERVER=1 \
  pnpm exec playwright test tests/e2e/deployment-contract.spec.ts
vercel logs --environment production --level error --since 5m
```

Expected: the canonical origin is read from the pulled Production environment
without printing secrets, every route returns successfully, the complete
production-like browser suite passes, all required security headers appear, the
same saved artifact now allows indexing only on the canonical host,
metadata/robots/sitemap are canonical, no new production error is present, and
one approved synthetic application returns a truthful stored result. Verify only
its public reference and delivery-state metadata in Supabase, then remove or
retain the synthetic row according to the approved retention procedure.

- [ ] **Step 9: Keep the exact rollback command ready**

If a post-promotion gate fails, stop further changes and run:

```bash
vercel rollback
vercel rollback status
vercel logs --environment production --level error --since 5m
```

On Pro or Enterprise, an explicitly recorded prior deployment may be targeted with:

```bash
previous_production_url="$(
  sed -n 's/^- Previous production deployment URL: //p' \
    docs/launch/launch-readiness.md
)"
test -n "$previous_production_url"
vercel rollback "$previous_production_url"
vercel rollback status
```

Do not execute rollback as a rehearsal against healthy production. Verification consists of recording an eligible prior production URL, confirming the CLI command is available, and assigning the incident owner before promotion.

- [ ] **Step 10: Commit the completed launch record**

```bash
git add docs/launch .env.example
git commit -s -m "docs: record verified production launch" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: the repository records the source commit, Preview URL, exact staged-and-promoted Production URL, previous production URL, approvals, environment checks, alert checks, and post-launch result without credentials or applicant data.

### Task 9: Run the final plan-to-spec audit

**Files:**
- Review: `docs/superpowers/specs/2026-07-23-gt-nventionz-website-design.md`
- Review: every implementation, test, configuration, and launch file named in this plan
- Modify: `docs/launch/launch-readiness.md`

**Interfaces:**
- Consumes: all 20 specification sections and every evidence artifact produced by Tasks 1-8.
- Produces: a section-by-section evidence map and a clean repository scan. It does not waive a failed gate.

- [ ] **Step 1: Map every specification section to evidence**

Append this table to `docs/launch/launch-readiness.md` and replace each unchecked evidence cell only with a real file, test, deployment, or explicit blocked dependency:

```markdown
## Specification evidence

| Spec section | Evidence | Pass |
| --- | --- | --- |
| 1. Executive summary | Homepage and audience route review | [ ] |
| 2. Brand foundation | Typed brand content tests | [ ] |
| 3. Goals and non-goals | Content and launch scan | [ ] |
| 4. Audiences and conversion | Audience and application E2E | [ ] |
| 5. Information architecture | Route-health E2E | [ ] |
| 6. Homepage journey | Homepage component and visual tests | [ ] |
| 7. Content and voice | Claim scan and human review | [ ] |
| 8. Visual system | Theme tests and approved screenshots | [ ] |
| 9. Motion and interaction | Reduced-motion and performance tests | [ ] |
| 10. Component ownership | Source/import review | [ ] |
| 11. Technical architecture | Build, application, database, and dependency tests | [ ] |
| 12. Performance | JS budget, Lighthouse, and field monitoring | [ ] |
| 13. Accessibility | axe, keyboard, zoom, and manual review | [ ] |
| 14. SEO and discoverability | Metadata tests and deployed inspection | [ ] |
| 15. Analytics and observability | Allowlist tests and alert evidence | [ ] |
| 16. Testing strategy | Complete local and staged-production gates | [ ] |
| 17. Deployment and configuration | `vercel.ts` and deployment ledger | [ ] |
| 18. Launch gates | Required-gates checklist | [ ] |
| 19. Acceptance criteria | Godstime's final journey review | [ ] |
| 20. Reference documentation | Dependency/API review notes | [ ] |
```

- [ ] **Step 2: Run exact repository scans**

Run:

```bash
! rg -n -i '\b(TODO|TBD|FIXME|lorem ipsum|example\.com|acme)\b' \
  src public docs/launch \
  -g '!**/*.test.*' \
  -g '!**/fixtures/**'
! rg -n -i 'award-winning|trusted by|guaranteed|revolutionary AI|cutting-edge' \
  src \
  -g '!**/*.test.*'
! rg -n 'console\.(log|info|debug)' src
! rg -n '[?&](failure|mode)=' src tests playwright*.ts
! rg -n 'APPLICATION_E2E_ADAPTERS|test-adapters\.server|gt-e2e-application-mode' \
  src tests playwright*.ts \
  -g '!src/lib/application/test-adapters.server.ts' \
  -g '!src/lib/application/production-dependencies.server.ts' \
  -g '!src/lib/application/production-dependencies.test.ts' \
  -g '!tests/e2e/application.spec.ts' \
  -g '!playwright.application.config.ts'
! rg -n '(sk_(live|test)_[A-Za-z0-9]{16,}|re_[A-Za-z0-9]{20,}|sb_secret_[A-Za-z0-9_-]{16,}|eyJ[A-Za-z0-9_-]{40,})' \
  src public docs package.json vercel.ts .env.example
! rg -n 'process\.env\.(SUPABASE_SERVICE_ROLE_KEY|RESEND_API_KEY|APPLICATION_FINGERPRINT_SECRET|CRON_SECRET)' \
  src \
  -g '!src/env/server.ts' \
  -g '!src/test/setup.ts'
test -z "$(git ls-files '.env*' | rg -v '^\\.env\\.example$')"
```

Expected: every negative scan returns no prohibited match. Reserved test addresses
inside `*.test.*` and fixtures are allowed, secret identifier usage through
`serverEnv` is allowed, and only the five audited local-harness files may mention
the adapter flag, module, or cookie. No credential-shaped value or tracked
environment file is allowed.

- [ ] **Step 3: Run the final deterministic gate**

Run:

```bash
pnpm test
pnpm typecheck
pnpm lint
pnpm build
git diff --check
git status --short
```

Expected: all code gates exit 0 and `git status --short` contains only the intentional, reviewed launch-ledger update before its commit.

- [ ] **Step 4: Stop on any failed gate**

Do not call the site launch-ready while any engineering, content, legal, environment, monitoring, performance, accessibility, visual, deployment, or approval gate remains red.

- [ ] **Step 5: Commit the final evidence map and prove a clean tree**

```bash
git add docs/launch/launch-readiness.md
git commit -s -m "docs: complete final launch evidence audit" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
git status --short
```

Expected: the evidence map is committed and `git status --short` is empty.
