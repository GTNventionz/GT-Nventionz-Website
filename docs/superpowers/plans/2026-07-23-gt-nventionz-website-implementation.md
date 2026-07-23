# GT Nventionz Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the approved GT Nventionz design into a production-ready, Awwwards-calibre website that converts founders and established businesses into qualified project applications.

**Architecture:** Deliver the website through three ordered, independently reviewable plans. The brand experience establishes the application shell, design system, content contracts, audience state, and public routes. The application pipeline consumes those contracts to add durable, privacy-conscious intake. Launch hardening then verifies both systems together and owns discoverability, observability, security, accessibility, performance, and Vercel release gates.

**Tech Stack:** Node.js 24, pnpm, Next.js App Router, React, TypeScript, Tailwind CSS v4, Shark UI, selected Magic UI components, Motion, Zod, Supabase, Resend, Vitest, Testing Library, Playwright, axe-core, Lighthouse CI, and Vercel.

## Global Constraints

- The approved design specification at `docs/superpowers/specs/2026-07-23-gt-nventionz-website-design.md` is the product contract.
- Execute the plans in the order listed below. Later plans may consume earlier contracts but must not silently redefine them.
- Keep React Server Components as the default. Client Components are limited to stateful controls, the adaptive application, and approved motion islands.
- First visits render the Porcelain Cobalt light theme regardless of operating-system preference. A named theme choice persists server-side without a flash, and Midnight Cobalt remains fully equivalent.
- Shark owns accessible stateful primitives. Magic UI owns only the five approved presentational effects. The custom SVG possibility field remains a GT Nventionz-owned component.
- Do not fabricate proof, clients, team members, outcomes, awards, testimonials, metrics, company facts, or legal approval.
- Persist a valid application before attempting email delivery. Notification failure must never destroy a stored application or produce a false failure message.
- Never send application names, contact details, summaries, budgets, or answers to analytics or ordinary logs.
- Treat WCAG 2.2 AA, reduced-motion parity, keyboard access, LCP below 2.5 seconds, CLS below 0.1, INP below 200 milliseconds, and no more than 200 KB compressed initial homepage JavaScript as release gates.
- Use test-driven steps and commit after each coherent task. Do not begin the next plan while the current plan's verification checkpoint is red.
- Upgrade the installed Vercel CLI from `56.2.1` before deployment with `npm i -g vercel@latest` or `pnpm add -g vercel@latest`.

---

## Execution order

### Plan 1: Brand experience

**Plan:** `docs/superpowers/plans/2026-07-23-gt-nventionz-brand-experience-implementation.md`

**Owns:** application foundation, Tailwind/theme tokens, self-hosted fonts, canonical logo assets, Shark shell primitives, typed content, audience preference, public narrative routes, homepage, possibility gating, the custom SVG possibility field, the subtle interactive grid, approved Magic UI choreography, and reduced-motion fallbacks.

**Exit contract:**

- [ ] `AudiencePath`, path-aware application URLs, and session audience preference are stable and tested.
- [ ] Porcelain Cobalt is the server-rendered first-visit default; Midnight Cobalt persists without a flash.
- [ ] All non-application public routes render with non-fabricated content; legal and accessibility routes expose an explicit unapproved review status and remain launch-blocking until Plan 2 supplies Godstime-approved facts and real contact routes.
- [ ] The `/possibilities` route and navigation item remain gated until two verified publishable entries exist.
- [ ] Shark Button, Sheet, and Skip Nav plus the shared shell are available to downstream work.
- [ ] The homepage's static, animated, and reduced-motion contracts pass focused tests; Shark Sheet keyboard activation and 44 × 44 target classes pass component checks. Plan 3 owns full browser, device, focus-order, and touch E2E proof.

### Plan 2: Application pipeline

**Plan:** `docs/superpowers/plans/2026-07-23-gt-nventionz-application-pipeline-implementation.md`

**Consumes:** the brand plan's `AudiencePath`, theme tokens, `Button`, `SiteShell`, and audience preference contracts.

**Owns:** application types and Zod schemas, Supabase migration and row-level security, idempotency and rate limiting, persistence repository, Resend notification adapter, server action, adaptive Shark form journey, confirmation/error recovery, privacy/legal integration, and server-only environment contracts.

**Exit contract:**

- [ ] Founder and business paths preselect the correct adaptive journey and retain entered values across steps and retryable failures.
- [ ] Server validation, honeypot, size limits, rate limits, and idempotency are proven independently of client validation.
- [ ] Persistence happens before notification, duplicate idempotency keys return the original safe result, and Supabase failure never returns success.
- [ ] Resend failure updates notification state while returning a truthful stored-submission confirmation and public reference.
- [ ] Deterministic browser recovery adapters run only in local development and fail closed in every production or Vercel build.
- [ ] Public browser clients cannot read application rows, and sensitive application content stays out of analytics and logs.
- [ ] The `/apply`, privacy, terms, and accessibility experiences pass focused unit, component, and integration checks.

### Plan 3: Launch hardening

**Plan:** `docs/superpowers/plans/2026-07-23-gt-nventionz-launch-hardening-implementation.md`

**Consumes:** every public route, visual contract, and application seam produced by Plans 1 and 2.

**Owns:** metadata, sitemap, robots, verified JSON-LD, social images, privacy-safe analytics and Web Vitals, error monitoring, CSP and security headers, Playwright journeys, axe scans, screenshot baselines, bundle and Lighthouse budgets, typed Vercel configuration, environment/deployment checks, and the final launch ledger.

**Exit contract:**

- [ ] Every primary and supporting route has accurate server-rendered metadata and only verified structured data.
- [ ] Analytics records decisions and performance without application PII; persistence and notification failures are operationally visible.
- [ ] Keyboard, mobile, zoom, light/dark, no-flash theme, reduced-motion, duplicate-submission, and notification-failure journeys pass end to end.
- [ ] Automated accessibility, screenshot, route, bundle, Lighthouse, and production build gates are green.
- [ ] Security headers, server-only secret boundaries, Node.js 24, Fluid Compute, and `vercel.ts` are verified in Preview and again on the staged Production artifact.
- [ ] Preview and staged Production deployment hosts remain non-indexable; only the promoted canonical host allows crawling.
- [ ] Production is not promoted until legal copy, company facts, font licences, environment variables, monitoring, and Godstime's final desktop/mobile visual approval are recorded as complete.

## Final integrated acceptance checkpoint

- [ ] Run every command in each plan's final verification task from a clean working tree.
- [ ] Confirm the approved design specification's 20 sections are each covered by an implemented contract or an explicitly documented external launch dependency.
- [ ] Inspect the application database using non-sensitive fixture data and verify one successful delivery, one stored notification failure, and one idempotent duplicate.
- [ ] Manually review the homepage and both audience paths at desktop and mobile widths in Porcelain Cobalt and Midnight Cobalt.
- [ ] Manually review keyboard navigation, 200% zoom, reduced motion, touch reachability, form error recovery, and focus movement.
- [ ] Review the staged Production deployment with real approved content and remove every development fixture, unfinished marker, unsupported claim, and hidden draft route.
- [ ] Obtain Godstime's explicit launch approval before promoting the saved, verified Vercel deployment to production.
