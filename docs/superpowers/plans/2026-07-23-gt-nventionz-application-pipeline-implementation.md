# GT Nventionz Application Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a reliable, accessible, path-aware project application that stores every accepted submission before attempting email delivery and never leaks applicant data into public clients, analytics, or ordinary logs.

**Architecture:** A bounded transport schema parses every incoming field before anti-abuse branching, while one shared application schema validates legitimate submissions on both client and server. A Next.js Server Action checks the honeypot, rate limit, and idempotency key, persists a clean record through a server-only Supabase repository, then attempts two independently tracked Resend deliveries. Failed or interrupted deliveries remain in a database-backed outbox and are retried through an authenticated internal route with provider idempotency keys; the client remains a progressively disclosed Shark Steps form driven by `useActionState`.

**Tech Stack:** Next.js App Router and Server Actions, TypeScript, Zod, Shark UI source components, Supabase Postgres and `@supabase/supabase-js`, Resend, React `useActionState`, Vitest, Testing Library, Supabase CLI, and Playwright.

## Global Constraints

- Execute after `docs/superpowers/plans/2026-07-23-gt-nventionz-brand-experience-implementation.md`.
- Import `AUDIENCE_PATHS`, `AudiencePath`, `applicationHref`, `Button`, theme tokens, audience preference, and `SiteShell` from Plan 1. Do not create competing versions.
- Persist first, notify second. Supabase failure cannot return success. Resend failure cannot erase or reject a stored application.
- Client validation is convenience only; the Server Action always parses the complete payload with the same Zod schema.
- Store a hash of the idempotency token and abuse key, never the raw token, honeypot value, or IP address.
- Public references are random, non-sequential, and distinct from database UUIDs.
- Supabase service-role credentials and Resend credentials remain in server-only modules. No browser bundle may import them.
- Revoke direct table access from `anon` and `authenticated`; the public site writes only through the Server Action.
- Do not log names, email addresses, organisations, URLs, summaries, impact statements, budgets, timing, referral data, or full `FormData`.
- Do not send any application answer to analytics. Allowed events are application start, anonymous validation-failure count, selected outcome category, and completion.
- Do not add file uploads at launch.
- Every error has an accessible summary plus field association where applicable. Failed retries preserve entered values.
- The acknowledgement copy says the application was received, not accepted for engagement, priced, or scheduled.
- Track internal and applicant email delivery independently. Use stable Resend idempotency keys `application-internal/<public-reference>` and `application-ack/<public-reference>` for every retry.
- Treat `pending`, `partial`, and `failed` notification states as publicly `delayed`; never expose an internal delivery state or falsely claim that email was sent.
- `src/lib/analytics/application-events.ts` owns the application-event allowlist. The launch-hardening plan imports and composes it into the site telemetry adapter instead of redefining these events.
- Legal copy must be approved by Godstime before launch; engineering may wire the reviewed content but must not invent a privacy retention period.

---

## File and interface map

```text
src/
├── app/apply/
│   ├── actions.ts                         # Server Action composition root
│   ├── actions.test.ts
│   ├── error.tsx                          # branded route recovery
│   ├── error.test.tsx
│   ├── page.tsx                           # server route and audience preselection
│   └── apply-page.test.tsx
├── app/api/internal/application-notifications/
│   ├── route.ts                           # authenticated outbox worker/operator entrypoint
│   └── route.test.ts
├── components/application/
│   ├── application-form.tsx               # client Steps journey
│   ├── application-form.test.tsx
│   ├── application-fields.tsx             # Shark Field composition
│   ├── application-progress.tsx
│   ├── application-result.tsx
│   ├── idempotency-token.ts
│   └── idempotency-token.test.ts
├── components/ui/
│   ├── checkbox.tsx                       # Shark-owned
│   ├── field.tsx                          # Shark-owned
│   ├── input.tsx                          # Shark-owned
│   ├── native-select.tsx                  # Shark-owned
│   ├── status.tsx                         # Shark-owned
│   ├── steps.tsx                          # Shark-owned
│   ├── textarea.tsx                       # Shark-owned
│   └── toast.tsx                          # Shark-owned
├── lib/application/
│   ├── schema.ts                          # shared validation and field names
│   ├── schema.test.ts
│   ├── result.ts                          # public action-state union
│   ├── normalise-form-data.ts
│   ├── normalise-form-data.test.ts
│   ├── fingerprint.server.ts              # HMAC hashes only
│   ├── rate-limit.server.ts
│   ├── rate-limit.test.ts
│   ├── repository.server.ts               # interface
│   ├── supabase-repository.server.ts      # production adapter
│   ├── supabase-repository.test.ts
│   ├── notifier.server.ts                 # interface
│   ├── resend-notifier.server.ts          # production adapter
│   ├── resend-notifier.test.ts
│   ├── process-notifications.server.ts     # outbox delivery/retry
│   ├── process-notifications.test.ts
│   ├── production-dependencies.server.ts   # trusted composition root
│   ├── submit-application.server.ts        # persist-first use-case
│   ├── submit-application.test.ts
│   └── test-adapters.server.ts
├── lib/analytics/
│   ├── application-events.ts
│   └── application-events.test.ts
├── lib/supabase/
│   ├── admin.server.ts
│   └── database.types.ts
├── content/legal.ts
├── emails/
│   ├── internal-application-email.tsx
│   └── applicant-acknowledgement-email.tsx
└── env/server.ts
supabase/
├── config.toml
├── migrations/202607230001_create_applications.sql
└── tests/applications_rls.sql
tests/
├── e2e/application.spec.ts
├── fixtures/application.ts
└── integration/application-pipeline.supabase.test.ts
playwright.config.ts
.env.example
docs/launch/application-pipeline-verification.md
```

Public seam:

```ts
export type ApplicationActionState =
  | { status: "idle" }
  | {
      status: "invalid";
      message: string;
      fieldErrors: Record<string, string[]>;
      values: Record<string, string | string[]>;
    }
  | { status: "retryable-error"; message: string; values: Record<string, string | string[]> }
  | {
      status: "stored";
      reference: string;
      notification: "sent" | "delayed";
      message: string;
    };

export function toPublicNotificationState(
  status: "pending" | "partial" | "sent" | "failed",
): "sent" | "delayed" {
  return status === "sent" ? "sent" : "delayed";
}
```

### Task 1: Install application dependencies and establish the schema contract

**Files:**
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`
- Create: `src/lib/application/schema.ts`
- Create: `src/lib/application/schema.test.ts`
- Create: `src/lib/application/result.ts`
- Create: `src/lib/application/normalise-form-data.ts`
- Create: `src/lib/application/normalise-form-data.test.ts`

**Interfaces:**
- Consumes: Plan 1's `AUDIENCE_PATHS: readonly ["founder", "business"]` and `AudiencePath`.
- Produces: `applicationTransportSchema`, `applicationSchema`, `ApplicationTransport`, `ApplicationInput`, `OutcomeType`, `normaliseApplicationFormData(formData: FormData): Record<string, string | string[]>`, and `ApplicationActionState`.

- [ ] **Step 1: Install runtime and test dependencies**

Run:

```bash
pnpm add zod @supabase/supabase-js resend server-only
pnpm add -D @playwright/test supabase
```

Expected: `pnpm-lock.yaml` changes and installation exits 0.

- [ ] **Step 2: Write the failing schema and normaliser tests**

Create `src/lib/application/schema.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { applicationSchema, applicationTransportSchema } from "./schema";

const valid = {
  audiencePath: "founder",
  applicantName: "Ada Lovelace",
  email: "ada@example.com",
  organisationName: "",
  websiteUrl: "",
  opportunitySummary: "A useful opportunity described with enough concrete detail.",
  intendedImpact: "Make an important process more accessible.",
  outcomeTypes: ["software-products"],
  currentStage: "defining",
  budgetRange: "not-sure-yet",
  desiredTiming: "flexible",
  referralSource: "",
  privacyConsent: "accepted",
  idempotencyToken: "12345678-1234-4123-8123-123456789abc",
};

describe("applicationSchema", () => {
  it.each(["not-sure-yet", "prefer-to-discuss"] as const)(
    "accepts the flexible budget %s for both audiences",
    (budgetRange) => {
      expect(applicationSchema.safeParse({ ...valid, budgetRange }).success).toBe(true);
      expect(
        applicationSchema.safeParse({
          ...valid,
          audiencePath: "business",
          organisationName: "Analytical Engines Ltd",
          budgetRange,
        }).success,
      ).toBe(true);
    },
  );

  it("requires an organisation for the business path only", () => {
    const result = applicationSchema.safeParse({
      ...valid,
      audiencePath: "business",
      organisationName: "",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.organisationName).toEqual([
        "Enter the business or organisation name",
      ]);
    }
  });

  it.each([
    ["email", "not-an-email"],
    ["audiencePath", "visitor"],
    ["privacyConsent", "on"],
    ["opportunitySummary", "x".repeat(2_001)],
    ["intendedImpact", "x".repeat(2_001)],
  ])("rejects invalid %s", (field, value) => {
    expect(applicationSchema.safeParse({ ...valid, [field]: value }).success).toBe(false);
  });

  it("bounds the complete transport while allowing honeypot inspection before domain validation", () => {
    const transport = applicationTransportSchema.safeParse({
      ...valid,
      applicantName: "",
      companyFax: "bot-value",
    });
    expect(transport.success).toBe(true);
    expect(transport.success && transport.data.companyFax).toBe("bot-value");
  });
});
```

Create `src/lib/application/normalise-form-data.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { normaliseApplicationFormData } from "./normalise-form-data";

describe("normaliseApplicationFormData", () => {
  it("returns fixed scalar keys and all selected outcomes without logging FormData", () => {
    const formData = new FormData();
    formData.set("audiencePath", "founder");
    formData.append("outcomeTypes", "digital-presence");
    formData.append("outcomeTypes", "software-products");

    expect(normaliseApplicationFormData(formData)).toMatchObject({
      audiencePath: "founder",
      applicantName: "",
      outcomeTypes: ["digital-presence", "software-products"],
      companyFax: "",
    });
  });
});
```

- [ ] **Step 3: Verify red**

Run: `pnpm test -- src/lib/application/schema.test.ts src/lib/application/normalise-form-data.test.ts`

Expected: FAIL because the schema and normaliser modules do not exist.

- [ ] **Step 4: Implement the bounded transport, domain schema, and normaliser**

Create `src/lib/application/schema.ts`:

```ts
import { z } from "zod";
import { AUDIENCE_PATHS, type AudiencePath } from "@/lib/audience";

export const outcomeTypes = ["digital-presence", "software-products", "ai-enabled-innovation"] as const;
export const currentStages = ["exploring", "defining", "designing", "building", "already-live"] as const;
export const budgetRanges = [
  "under-5k",
  "5k-15k",
  "15k-40k",
  "40k-plus",
  "not-sure-yet",
  "prefer-to-discuss",
] as const;
export const timingOptions = ["as-soon-as-practical", "1-3-months", "3-6-months", "6-months-plus", "flexible"] as const;
export type OutcomeType = (typeof outcomeTypes)[number];
const audienceSchema: z.ZodType<AudiencePath> = z.enum(AUDIENCE_PATHS);

const optionalHttpsUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => value === "" || (() => {
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  })(), "Enter a valid https:// URL");

const applicationFields = z.object({
  audiencePath: audienceSchema,
  applicantName: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  organisationName: z.string().trim().max(160).default(""),
  websiteUrl: optionalHttpsUrl.default(""),
  opportunitySummary: z.string().trim().min(40).max(2_000),
  intendedImpact: z.string().trim().min(20).max(2_000),
  outcomeTypes: z.array(z.enum(outcomeTypes)).min(1).max(3),
  currentStage: z.enum(currentStages),
  budgetRange: z.enum(budgetRanges),
  desiredTiming: z.enum(timingOptions),
  referralSource: z.string().trim().max(240).default(""),
  privacyConsent: z.literal("accepted"),
  idempotencyToken: z.string().min(32).max(128),
});

export const applicationSchema = applicationFields.superRefine((value, context) => {
  if (value.audiencePath === "business" && value.organisationName.length === 0) {
    context.addIssue({
      code: "custom",
      path: ["organisationName"],
      message: "Enter the business or organisation name",
    });
  }
});

const transportScalar = z.string().max(20_000);
export const applicationTransportSchema = z.object({
  audiencePath: transportScalar,
  applicantName: transportScalar,
  email: transportScalar,
  organisationName: transportScalar,
  websiteUrl: transportScalar,
  opportunitySummary: transportScalar,
  intendedImpact: transportScalar,
  outcomeTypes: z.array(transportScalar).max(10),
  currentStage: transportScalar,
  budgetRange: transportScalar,
  desiredTiming: transportScalar,
  referralSource: transportScalar,
  privacyConsent: transportScalar,
  idempotencyToken: transportScalar,
  companyFax: z.string().max(200),
});

export type ApplicationInput = z.infer<typeof applicationSchema>;
export type ApplicationTransport = z.infer<typeof applicationTransportSchema>;
```

Create `src/lib/application/normalise-form-data.ts`:

```ts
const scalarFields = [
  "audiencePath",
  "applicantName",
  "email",
  "organisationName",
  "websiteUrl",
  "opportunitySummary",
  "intendedImpact",
  "currentStage",
  "budgetRange",
  "desiredTiming",
  "referralSource",
  "privacyConsent",
  "idempotencyToken",
  "companyFax",
] as const;

function stringEntry(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value : "";
}

export function normaliseApplicationFormData(
  formData: FormData,
): Record<string, string | string[]> {
  return {
    ...Object.fromEntries(
      scalarFields.map((field) => [field, stringEntry(formData.get(field))]),
    ),
    outcomeTypes: formData
      .getAll("outcomeTypes")
      .filter((value): value is string => typeof value === "string"),
  };
}
```

Create `src/lib/application/result.ts`:

```ts
export type ApplicationValues = Record<string, string | string[]>;

export type ApplicationActionState =
  | { status: "idle" }
  | {
      status: "invalid";
      message: string;
      fieldErrors: Record<string, string[]>;
      values: ApplicationValues;
    }
  | {
      status: "retryable-error";
      message: string;
      values: ApplicationValues;
    }
  | {
      status: "stored";
      reference: string;
      notification: "sent" | "delayed";
      message: string;
    };

export function toPublicNotificationState(
  status: "pending" | "partial" | "sent" | "failed",
): "sent" | "delayed" {
  return status === "sent" ? "sent" : "delayed";
}
```

- [ ] **Step 5: Verify green and commit**

Run:

```bash
pnpm test -- src/lib/application/schema.test.ts src/lib/application/normalise-form-data.test.ts
pnpm typecheck
git add package.json pnpm-lock.yaml src/lib/application
git commit -s -m "feat: define project application contract" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: focused tests, TypeScript, and commit succeed.

### Task 2: Create the private Supabase persistence boundary

**Files:**
- Create: `supabase/config.toml`
- Create: `supabase/migrations/202607230001_create_applications.sql`
- Create: `supabase/tests/applications_rls.sql`
- Create: `src/env/server.ts`
- Create: `src/lib/supabase/admin.server.ts`
- Create: `src/lib/supabase/database.types.ts` via the Supabase generator
- Create: `.env.example`
- Create locally only: `.env.local` with synthetic non-production values

**Interfaces:**
- Consumes: Node.js 24, a running Docker-compatible container runtime, and the locally pinned `supabase` CLI.
- Produces: private `project_applications` and `application_rate_limits` tables; atomic RPCs `reserve_application_attempt(text, timestamptz, integer)`, `claim_application_notification(uuid, timestamptz)`, `claim_due_application_notifications(timestamptz, integer)`, and `refresh_application_notification_status(uuid)`; validated `serverEnv`; typed `supabaseAdmin`.

- [ ] **Step 1: Initialise Supabase locally**

Run:

```bash
pnpm supabase init
pnpm supabase start
```

Expected: local services start and `pnpm supabase status` prints API and database endpoints. If the container runtime is unavailable, stop here and start Docker Desktop, OrbStack, Colima, or another Docker-compatible runtime before retrying.

- [ ] **Step 2: Add a failing pgTAP policy test**

The test must prove:

- the table exists with row-level security enabled;
- `anon` cannot select, insert, update, or delete;
- `authenticated` cannot select, insert, update, or delete;
- `service_role` can perform the repository operations;
- the idempotency hash is unique;
- public reference is unique;
- `notification_status` accepts only `pending`, `partial`, `sent`, or `failed`.
- both internal and applicant notification states accept only `pending`, `sent`, or `failed`;
- concurrent rate-limit reservations are atomic, and only the service role can execute the reservation function;
- only the service role can claim due notification jobs.

Create `supabase/tests/applications_rls.sql` with these baseline assertions before adding the migration:

```sql
begin;
select plan(20);

select has_table('public', 'project_applications');
select ok(
  (select relrowsecurity from pg_class where oid = 'public.project_applications'::regclass),
  'project_applications has RLS enabled'
);
select ok(not has_table_privilege('anon', 'public.project_applications', 'select'), 'anon cannot select');
select ok(not has_table_privilege('anon', 'public.project_applications', 'insert'), 'anon cannot insert');
select ok(not has_table_privilege('authenticated', 'public.project_applications', 'select'), 'authenticated cannot select');
select ok(not has_table_privilege('authenticated', 'public.project_applications', 'insert'), 'authenticated cannot insert');
select ok(has_table_privilege('service_role', 'public.project_applications', 'select'), 'service_role can select');
select ok(has_table_privilege('service_role', 'public.project_applications', 'insert'), 'service_role can insert');
select col_is_unique('public', 'project_applications', 'public_reference');
select col_is_unique('public', 'project_applications', 'idempotency_key_hash');
select ok(
  exists (
    select 1 from pg_constraint
    where conrelid = 'public.project_applications'::regclass
      and pg_get_constraintdef(oid) like '%notification_status%'
      and pg_get_constraintdef(oid) like '%partial%'
  ),
  'overall notification status permits the reviewed state set'
);
select ok(
  exists (
    select 1 from pg_constraint
    where conrelid = 'public.project_applications'::regclass
      and pg_get_constraintdef(oid) like '%internal_notification_status%'
  ),
  'internal delivery has its own constrained state'
);
select ok(
  exists (
    select 1 from pg_constraint
    where conrelid = 'public.project_applications'::regclass
      and pg_get_constraintdef(oid) like '%applicant_notification_status%'
  ),
  'applicant delivery has its own constrained state'
);
select ok(
  to_regprocedure('public.reserve_application_attempt(text,timestamp with time zone,integer)') is not null,
  'rate-limit reservation RPC exists'
);
select ok(
  has_function_privilege('service_role', 'public.reserve_application_attempt(text,timestamp with time zone,integer)', 'execute'),
  'service role executes rate-limit RPC'
);
select ok(
  not has_function_privilege('anon', 'public.reserve_application_attempt(text,timestamp with time zone,integer)', 'execute'),
  'anon cannot execute rate-limit RPC'
);
select ok(
  not has_function_privilege('authenticated', 'public.claim_due_application_notifications(timestamp with time zone,integer)', 'execute'),
  'authenticated cannot claim notification jobs'
);
select ok(
  not has_function_privilege('anon', 'public.claim_application_notification(uuid,timestamp with time zone)', 'execute'),
  'anon cannot claim one notification job'
);
select ok(
  to_regprocedure('public.refresh_application_notification_status(uuid)') is not null,
  'atomic notification-status refresh RPC exists'
);
select ok(
  not has_function_privilege('anon', 'public.refresh_application_notification_status(uuid)', 'execute'),
  'anon cannot refresh notification status'
);

select * from finish();
rollback;
```

Run: `pnpm supabase test db`

Expected: FAIL before the migration exists.

- [ ] **Step 3: Add the migration**

Create a table with these exact database columns:

```sql
create extension if not exists pgcrypto;

create table public.project_applications (
  id uuid primary key default gen_random_uuid(),
  public_reference text not null unique,
  submitted_at timestamptz not null default now(),
  status text not null default 'received' check (status in ('received', 'reviewing', 'closed')),
  audience_path text not null check (audience_path in ('founder', 'business')),
  applicant_name text not null,
  email text not null,
  organisation_name text,
  website_url text,
  opportunity_summary text not null,
  intended_impact text not null,
  outcome_types text[] not null,
  current_stage text not null,
  budget_range text not null,
  desired_timing text not null,
  referral_source text,
  consent_at timestamptz not null,
  idempotency_key_hash text not null unique,
  abuse_key_hash text not null,
  notification_status text not null default 'pending'
    check (notification_status in ('pending', 'partial', 'sent', 'failed')),
  internal_notification_status text not null default 'pending'
    check (internal_notification_status in ('pending', 'sent', 'failed')),
  applicant_notification_status text not null default 'pending'
    check (applicant_notification_status in ('pending', 'sent', 'failed')),
  internal_message_id text,
  applicant_message_id text,
  notification_attempts integer not null default 0 check (notification_attempts >= 0),
  next_notification_attempt_at timestamptz not null default now(),
  last_notification_error_code text,
  notified_at timestamptz
);

alter table public.project_applications enable row level security;
revoke all on public.project_applications from anon, authenticated;
grant select, insert, update on public.project_applications to service_role;

create index project_applications_abuse_window_idx
  on public.project_applications (abuse_key_hash, submitted_at desc);

create index project_applications_notification_outbox_idx
  on public.project_applications (next_notification_attempt_at, submitted_at)
  where notification_status in ('pending', 'partial', 'failed');

create table public.application_rate_limits (
  abuse_key_hash text primary key,
  window_started_at timestamptz not null,
  attempts integer not null check (attempts > 0)
);

alter table public.application_rate_limits enable row level security;
revoke all on public.application_rate_limits from anon, authenticated;
grant select, insert, update on public.application_rate_limits to service_role;

create or replace function public.reserve_application_attempt(
  requested_abuse_key_hash text,
  requested_at timestamptz,
  attempt_limit integer
)
returns table (allowed boolean, retry_after_seconds integer)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_window_started_at timestamptz;
  current_attempts integer;
  inserted_rows integer;
begin
  insert into public.application_rate_limits (
    abuse_key_hash,
    window_started_at,
    attempts
  )
  values (requested_abuse_key_hash, requested_at, 1)
  on conflict (abuse_key_hash) do nothing;

  get diagnostics inserted_rows = row_count;
  if inserted_rows = 1 then
    return query select true, 0;
    return;
  end if;

  select window_started_at, attempts
    into current_window_started_at, current_attempts
  from public.application_rate_limits
  where abuse_key_hash = requested_abuse_key_hash
  for update;

  if current_window_started_at <= requested_at - interval '1 hour' then
    update public.application_rate_limits
      set window_started_at = requested_at, attempts = 1
    where abuse_key_hash = requested_abuse_key_hash;
    return query select true, 0;
    return;
  end if;

  update public.application_rate_limits
    set attempts = attempts + 1
  where abuse_key_hash = requested_abuse_key_hash
  returning attempts into current_attempts;

  return query
    select
      current_attempts <= attempt_limit,
      case
        when current_attempts <= attempt_limit then 0
        else greatest(
          1,
          ceil(extract(epoch from (
            current_window_started_at + interval '1 hour' - requested_at
          )))::integer
        )
      end;
end;
$$;

revoke all on function public.reserve_application_attempt(text, timestamptz, integer) from public;
grant execute on function public.reserve_application_attempt(text, timestamptz, integer) to service_role;

create or replace function public.claim_application_notification(
  requested_id uuid,
  requested_at timestamptz
)
returns setof public.project_applications
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.project_applications
  set
    notification_attempts = notification_attempts + 1,
    next_notification_attempt_at = requested_at + interval '5 minutes'
  where id = requested_id
    and notification_status in ('pending', 'partial', 'failed')
    and next_notification_attempt_at <= requested_at
    and notification_attempts < 8
  returning *;
$$;

revoke all on function public.claim_application_notification(uuid, timestamptz) from public;
grant execute on function public.claim_application_notification(uuid, timestamptz) to service_role;

create or replace function public.claim_due_application_notifications(
  requested_at timestamptz,
  requested_limit integer
)
returns setof public.project_applications
language sql
security definer
set search_path = public, pg_temp
as $$
  with due as (
    select id
    from public.project_applications
    where notification_status in ('pending', 'partial', 'failed')
      and next_notification_attempt_at <= requested_at
      and notification_attempts < 8
    order by next_notification_attempt_at asc, submitted_at asc
    for update skip locked
    limit least(greatest(requested_limit, 1), 25)
  )
  update public.project_applications as application
  set
    notification_attempts = application.notification_attempts + 1,
    next_notification_attempt_at = requested_at + interval '5 minutes'
  from due
  where application.id = due.id
  returning application.*;
$$;

revoke all on function public.claim_due_application_notifications(timestamptz, integer) from public;
grant execute on function public.claim_due_application_notifications(timestamptz, integer) to service_role;

create or replace function public.refresh_application_notification_status(
  requested_id uuid
)
returns setof public.project_applications
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.project_applications
  set
    notification_status = case
      when internal_notification_status = 'sent'
        and applicant_notification_status = 'sent' then 'sent'
      when internal_notification_status = 'sent'
        or applicant_notification_status = 'sent' then 'partial'
      when internal_notification_status = 'failed'
        or applicant_notification_status = 'failed' then 'failed'
      else 'pending'
    end,
    notified_at = case
      when internal_notification_status = 'sent'
        and applicant_notification_status = 'sent'
        then coalesce(notified_at, now())
      else notified_at
    end
  where id = requested_id
  returning *;
$$;

revoke all on function public.refresh_application_notification_status(uuid) from public;
grant execute on function public.refresh_application_notification_status(uuid) to service_role;
```

Do not create any permissive policy. Service-role access bypasses RLS on the trusted server only.

- [ ] **Step 4: Add validated server environment access**

`src/env/server.ts` must call `import "server-only"` and validate these names with Zod:

```text
NEXT_PUBLIC_SITE_URL
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
APPLICATION_FINGERPRINT_SECRET
RESEND_API_KEY
APPLICATION_FROM_EMAIL
APPLICATION_NOTIFICATION_EMAIL
CRON_SECRET
```

`.env.example` lists names with empty values only. It must state that `NEXT_PUBLIC_SITE_URL` is the sole browser-safe variable in this set. `CRON_SECRET` must be at least 32 characters.

Create an ignored `.env.local` for compilation, component tests, and the
in-memory browser harness only. Use these exact non-production values; never
copy them to Preview or Production and never treat the placeholder Supabase or
Resend values as persistence evidence:

```dotenv
NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3000
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_SERVICE_ROLE_KEY=local-service-role-key-not-for-production
APPLICATION_FINGERPRINT_SECRET=local-fingerprint-secret-not-for-production
RESEND_API_KEY=re_local_not_a_real_key
APPLICATION_FROM_EMAIL=applications@example.test
APPLICATION_NOTIFICATION_EMAIL=review@example.test
CRON_SECRET=local-cron-secret-not-for-production
```

Before any local `pnpm build`, assert `.env.local` is ignored with:

```bash
git check-ignore .env.local
```

Create `src/env/server.ts`:

```ts
import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url(),
  SUPABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  APPLICATION_FINGERPRINT_SECRET: z.string().min(32),
  RESEND_API_KEY: z.string().min(1),
  APPLICATION_FROM_EMAIL: z.email(),
  APPLICATION_NOTIFICATION_EMAIL: z.email(),
  CRON_SECRET: z.string().min(32),
});

export const serverEnv = serverEnvSchema.parse(process.env);
```

Create `src/lib/supabase/admin.server.ts`:

```ts
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { serverEnv } from "@/env/server";
import type { Database } from "./database.types";

export const supabaseAdmin = createClient<Database>(
  serverEnv.SUPABASE_URL,
  serverEnv.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: { autoRefreshToken: false, persistSession: false },
  },
);
```

- [ ] **Step 5: Verify reset, policy tests, generated types, and commit**

Run:

```bash
pnpm supabase start
pnpm supabase db reset
pnpm supabase test db
pnpm supabase gen types typescript --local > src/lib/supabase/database.types.ts
pnpm typecheck
git add supabase src/env src/lib/supabase .env.example
git commit -s -m "feat: add private application persistence schema" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: all pgTAP assertions pass; generated types contain both private tables and all four RPCs; `.env.local` is ignored; no secret values are tracked.

### Task 3: Implement idempotent repository and privacy-safe abuse control

**Files:**
- Create: `src/lib/application/repository.server.ts`
- Create: `src/lib/application/supabase-repository.server.ts`
- Create: `src/lib/application/fingerprint.server.ts`
- Create: `src/lib/application/rate-limit.server.ts`
- Create: `src/lib/application/supabase-repository.test.ts`
- Create: `src/lib/application/rate-limit.test.ts`

**Interfaces:**
- Consumes: generated `Database`, a caller-supplied typed `SupabaseClient`, `ApplicationInput`, and the four database RPCs from Task 2.
- Produces: `ApplicationRepository`, `NewApplication`, `StoredApplication`, `NotificationJob`, `NotificationChannel`, `PublicReferenceCollisionError`, `hashIdempotencyToken(token)`, `deriveAbuseHash(metadata)`, and atomic `reserveAttempt`.

- [ ] **Step 1: Define repository interfaces and failing tests**

Use these interfaces:

```ts
import type { ApplicationInput } from "./schema";

export type NotificationState = "pending" | "partial" | "sent" | "failed";
export type NotificationChannelState = "pending" | "sent" | "failed";
export type NotificationChannel = "internal" | "applicant";

export type StoredApplication = {
  id: string;
  publicReference: string;
  notificationStatus: NotificationState;
};

export type NewApplication = Omit<
  ApplicationInput,
  "idempotencyToken" | "privacyConsent"
> & {
  publicReference: string;
  consentAt: Date;
  idempotencyKeyHash: string;
  abuseKeyHash: string;
};

export type NotificationJob = Omit<
  NewApplication,
  "consentAt" | "idempotencyKeyHash" | "abuseKeyHash"
> & {
  id: string;
  internalNotificationStatus: NotificationChannelState;
  applicantNotificationStatus: NotificationChannelState;
  notificationAttempts: number;
};

export type InsertApplicationResult =
  | { kind: "inserted"; application: StoredApplication }
  | { kind: "duplicate-idempotency"; application: StoredApplication };

export class PublicReferenceCollisionError extends Error {
  readonly name = "PublicReferenceCollisionError";
}

export interface ApplicationRepository {
  findByIdempotencyHash(hash: string): Promise<StoredApplication | null>;
  reserveAttempt(
    hash: string,
    at: Date,
    limit: number,
  ): Promise<{ allowed: boolean; retryAfterSeconds: number }>;
  insert(input: NewApplication): Promise<InsertApplicationResult>;
  claimNotificationById(id: string, at: Date): Promise<NotificationJob | null>;
  claimDueNotifications(at: Date, limit: number): Promise<NotificationJob[]>;
  markChannelSent(
    id: string,
    channel: NotificationChannel,
    providerMessageId: string,
    at: Date,
  ): Promise<void>;
  markChannelFailed(
    id: string,
    channel: NotificationChannel,
    code: string,
    retryAt: Date,
  ): Promise<void>;
  refreshNotificationStatus(id: string): Promise<StoredApplication>;
}
```

Create `src/lib/application/supabase-repository.test.ts` with adapter doubles for PostgREST responses. Include these exact collision assertions:

```ts
it("returns the original record only for an idempotency-key collision", async () => {
  database.insert.mockResolvedValueOnce({
    data: null,
    error: {
      code: "23505",
      details: "Key (idempotency_key_hash)=(hashed-value) already exists.",
      hint: null,
      message: 'duplicate key violates constraint "project_applications_idempotency_key_hash_key"',
    },
  });
  database.findByIdempotencyHash.mockResolvedValueOnce(existingRow);

  await expect(repository.insert(newApplication)).resolves.toEqual({
    kind: "duplicate-idempotency",
    application: existingStoredApplication,
  });
});

it("never resolves a public-reference collision to another applicant", async () => {
  database.insert.mockResolvedValueOnce({
    data: null,
    error: {
      code: "23505",
      details: "Key (public_reference)=(GTN-ABCD234567) already exists.",
      hint: null,
      message: 'duplicate key violates constraint "project_applications_public_reference_key"',
    },
  });

  await expect(repository.insert(newApplication)).rejects.toBeInstanceOf(
    PublicReferenceCollisionError,
  );
  expect(database.findByIdempotencyHash).not.toHaveBeenCalled();
});

it("maps blank optionals to null and excludes token, consent literal, and honeypot", async () => {
  await repository.insert(newApplication);
  expect(database.insert).toHaveBeenCalledWith(
    expect.objectContaining({
      public_reference: newApplication.publicReference,
      consent_at: newApplication.consentAt.toISOString(),
      organisation_name: null,
      website_url: null,
      referral_source: null,
    }),
  );
  const row = database.insert.mock.calls[0][0];
  expect(row).not.toHaveProperty("idempotencyToken");
  expect(row).not.toHaveProperty("privacyConsent");
  expect(row).not.toHaveProperty("companyFax");
});
```

Create `src/lib/application/rate-limit.test.ts`:

```ts
it("allows exactly three atomic reservations in one fixed one-hour window", async () => {
  const results = await Promise.all(
    Array.from({ length: 6 }, () =>
      repository.reserveAttempt("hashed-abuse-key", new Date("2026-07-23T10:00:00Z"), 3),
    ),
  );
  expect(results.filter((result) => result.allowed)).toHaveLength(3);
  expect(results.filter((result) => !result.allowed)).toHaveLength(3);
});
```

- [ ] **Step 2: Implement the complete Supabase repository adapter**

Create `src/lib/application/supabase-repository.server.ts`. Keep the generated Supabase client behind a narrow injectable gateway so unit tests do not import credentials or make network calls:

```ts
import "server-only";
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { AUDIENCE_PATHS } from "@/lib/audience";
import type { Database } from "@/lib/supabase/database.types";
import {
  budgetRanges,
  currentStages,
  outcomeTypes,
  timingOptions,
} from "./schema";
import {
  PublicReferenceCollisionError,
  type ApplicationRepository,
  type NewApplication,
  type NotificationJob,
  type StoredApplication,
} from "./repository.server";

type ApplicationRow =
  Database["public"]["Tables"]["project_applications"]["Row"];
type ApplicationInsert =
  Database["public"]["Tables"]["project_applications"]["Insert"];
type ApplicationUpdate =
  Database["public"]["Tables"]["project_applications"]["Update"];

type InsertResponse = {
  data: ApplicationRow | null;
  error: Pick<PostgrestError, "code" | "details" | "message"> | null;
};

export interface ApplicationDatabase {
  findByIdempotencyHash(hash: string): Promise<ApplicationRow | null>;
  insert(row: ApplicationInsert): Promise<InsertResponse>;
  reserveAttempt(
    hash: string,
    at: string,
    limit: number,
  ): Promise<{ allowed: boolean; retry_after_seconds: number }>;
  claimNotificationById(id: string, at: string): Promise<ApplicationRow | null>;
  claimDueNotifications(at: string, limit: number): Promise<ApplicationRow[]>;
  update(id: string, patch: ApplicationUpdate): Promise<void>;
  refreshNotificationStatus(id: string): Promise<ApplicationRow>;
}

export class ApplicationPersistenceError extends Error {
  readonly name = "ApplicationPersistenceError";
  constructor() {
    super("Application persistence failed");
  }
}

function required<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw new ApplicationPersistenceError();
  }
  return value;
}

function storedApplication(row: ApplicationRow): StoredApplication {
  return {
    id: row.id,
    publicReference: row.public_reference,
    notificationStatus: z
      .enum(["pending", "partial", "sent", "failed"])
      .parse(row.notification_status),
  };
}

function notificationJob(row: ApplicationRow): NotificationJob {
  const bounded = z.object({
    audiencePath: z.enum(AUDIENCE_PATHS),
    outcomeTypes: z.array(z.enum(outcomeTypes)).min(1).max(3),
    currentStage: z.enum(currentStages),
    budgetRange: z.enum(budgetRanges),
    desiredTiming: z.enum(timingOptions),
    internalNotificationStatus: z.enum(["pending", "sent", "failed"]),
    applicantNotificationStatus: z.enum(["pending", "sent", "failed"]),
  }).parse({
    audiencePath: row.audience_path,
    outcomeTypes: row.outcome_types,
    currentStage: row.current_stage,
    budgetRange: row.budget_range,
    desiredTiming: row.desired_timing,
    internalNotificationStatus: row.internal_notification_status,
    applicantNotificationStatus: row.applicant_notification_status,
  });

  return {
    id: row.id,
    publicReference: row.public_reference,
    applicantName: row.applicant_name,
    email: row.email,
    audiencePath: bounded.audiencePath,
    organisationName: row.organisation_name ?? "",
    websiteUrl: row.website_url ?? "",
    opportunitySummary: row.opportunity_summary,
    intendedImpact: row.intended_impact,
    outcomeTypes: bounded.outcomeTypes,
    currentStage: bounded.currentStage,
    budgetRange: bounded.budgetRange,
    desiredTiming: bounded.desiredTiming,
    referralSource: row.referral_source ?? "",
    internalNotificationStatus: bounded.internalNotificationStatus,
    applicantNotificationStatus: bounded.applicantNotificationStatus,
    notificationAttempts: row.notification_attempts,
  };
}

function insertRow(input: NewApplication): ApplicationInsert {
  return {
    public_reference: input.publicReference,
    audience_path: input.audiencePath,
    applicant_name: input.applicantName,
    email: input.email,
    organisation_name: input.organisationName || null,
    website_url: input.websiteUrl || null,
    opportunity_summary: input.opportunitySummary,
    intended_impact: input.intendedImpact,
    outcome_types: [...input.outcomeTypes],
    current_stage: input.currentStage,
    budget_range: input.budgetRange,
    desired_timing: input.desiredTiming,
    referral_source: input.referralSource || null,
    consent_at: input.consentAt.toISOString(),
    idempotency_key_hash: input.idempotencyKeyHash,
    abuse_key_hash: input.abuseKeyHash,
  };
}

function isConstraint(
  error: InsertResponse["error"],
  constraint: string,
): boolean {
  const detail = `${error?.message ?? ""} ${error?.details ?? ""}`;
  return error?.code === "23505" && detail.includes(constraint);
}

export function createApplicationRepository(
  database: ApplicationDatabase,
): ApplicationRepository {
  return {
    async findByIdempotencyHash(hash) {
      const row = await database.findByIdempotencyHash(hash);
      return row ? storedApplication(row) : null;
    },

    async reserveAttempt(hash, at, limit) {
      const result = await database.reserveAttempt(hash, at.toISOString(), limit);
      return {
        allowed: result.allowed,
        retryAfterSeconds: result.retry_after_seconds,
      };
    },

    async insert(input) {
      const result = await database.insert(insertRow(input));
      if (!result.error && result.data) {
        return {
          kind: "inserted",
          application: storedApplication(result.data),
        };
      }

      if (
        isConstraint(
          result.error,
          "project_applications_idempotency_key_hash_key",
        )
      ) {
        const existing = await database.findByIdempotencyHash(
          input.idempotencyKeyHash,
        );
        if (!existing) throw new ApplicationPersistenceError();
        return {
          kind: "duplicate-idempotency",
          application: storedApplication(existing),
        };
      }

      if (
        isConstraint(
          result.error,
          "project_applications_public_reference_key",
        )
      ) {
        throw new PublicReferenceCollisionError();
      }

      throw new ApplicationPersistenceError();
    },

    async claimNotificationById(id, at) {
      const row = await database.claimNotificationById(id, at.toISOString());
      return row ? notificationJob(row) : null;
    },

    async claimDueNotifications(at, limit) {
      const rows = await database.claimDueNotifications(at.toISOString(), limit);
      return rows.map(notificationJob);
    },

    async markChannelSent(id, channel, providerMessageId, at) {
      void at;
      const patch: ApplicationUpdate = channel === "internal"
        ? {
            internal_notification_status: "sent",
            internal_message_id: providerMessageId,
            last_notification_error_code: null,
          }
        : {
            applicant_notification_status: "sent",
            applicant_message_id: providerMessageId,
            last_notification_error_code: null,
          };
      await database.update(id, patch);
    },

    async markChannelFailed(id, channel, code, retryAt) {
      const patch: ApplicationUpdate = {
        ...(channel === "internal"
          ? { internal_notification_status: "failed" as const }
          : { applicant_notification_status: "failed" as const }),
        last_notification_error_code: code,
        next_notification_attempt_at: retryAt.toISOString(),
      };
      await database.update(id, patch);
    },

    async refreshNotificationStatus(id) {
      return storedApplication(
        await database.refreshNotificationStatus(id),
      );
    },
  };
}

function databaseError(error: PostgrestError | null): never {
  void error;
  throw new ApplicationPersistenceError();
}

export function createSupabaseApplicationDatabase(
  client: SupabaseClient<Database>,
): ApplicationDatabase {
  return {
    async findByIdempotencyHash(hash) {
      const { data, error } = await client
        .from("project_applications")
        .select("*")
        .eq("idempotency_key_hash", hash)
        .maybeSingle();
      if (error) databaseError(error);
      return data;
    },

    async insert(row) {
      const { data, error } = await client
        .from("project_applications")
        .insert(row)
        .select("*")
        .single();
      return { data, error };
    },

    async reserveAttempt(hash, at, limit) {
      const { data, error } = await client.rpc("reserve_application_attempt", {
        requested_abuse_key_hash: hash,
        requested_at: at,
        attempt_limit: limit,
      });
      if (error) databaseError(error);
      return required(data?.[0]);
    },

    async claimNotificationById(id, at) {
      const { data, error } = await client.rpc(
        "claim_application_notification",
        { requested_id: id, requested_at: at },
      );
      if (error) databaseError(error);
      return data?.[0] ?? null;
    },

    async claimDueNotifications(at, limit) {
      const { data, error } = await client.rpc(
        "claim_due_application_notifications",
        { requested_at: at, requested_limit: limit },
      );
      if (error) databaseError(error);
      return data ?? [];
    },

    async update(id, patch) {
      const { error } = await client
        .from("project_applications")
        .update(patch)
        .eq("id", id);
      if (error) databaseError(error);
    },

    async refreshNotificationStatus(id) {
      const { data, error } = await client.rpc(
        "refresh_application_notification_status",
        { requested_id: id },
      );
      if (error) databaseError(error);
      return required(data?.[0]);
    },
  };
}

export function createSupabaseApplicationRepository(
  client: SupabaseClient<Database>,
): ApplicationRepository {
  return createApplicationRepository(
    createSupabaseApplicationDatabase(client),
  );
}
```

Complete `supabase-repository.test.ts` by constructing `repository =
createApplicationRepository(database)`. Test every interface method, exact
snake-case mapping, null-to-empty reverse mapping, each RPC name and argument,
bounded unknown-error behavior, and the atomic refresh RPC. The adapter module
must remain free of environment reads and eager clients. Task 5's production
composition root is the only place that calls
`createSupabaseApplicationRepository(supabaseAdmin)`.

- [ ] **Step 3: Add deterministic server-only hashes**

Create `src/lib/application/fingerprint.server.ts` with domain-separated HMACs:

```ts
import "server-only";
import { createHmac } from "node:crypto";
import { serverEnv } from "@/env/server";

export type AbuseMetadata = {
  networkPrefix: string;
  userAgentFamily: string;
};

function hmac(domain: "idempotency" | "abuse", value: string): string {
  return createHmac("sha256", serverEnv.APPLICATION_FINGERPRINT_SECRET)
    .update(`${domain}:v1:${value}`)
    .digest("hex");
}

export function hashIdempotencyToken(token: string): string {
  return hmac("idempotency", token);
}

export function deriveAbuseHash(metadata: AbuseMetadata): string {
  return hmac("abuse", `${metadata.networkPrefix}|${metadata.userAgentFamily}`);
}
```

The Server Action adapter reads only Vercel's platform-owned
`x-vercel-forwarded-for` value in Preview and Production. Reject a comma-separated
chain or malformed address instead of trusting its first element. In local
development use the constant `local-network`, never an arbitrary client-supplied
forwarding header. Truncate a valid IPv4 address to `/24` and IPv6 to `/64`,
reduce user-agent data to the bounded families `chromium`, `firefox`, `safari`,
`bot`, or `other`, and pass only the resulting HMAC to the repository. Unit tests
must cover IPv4, IPv6, missing, chained, and malformed header values and assert
that raw header values do not occur in database arguments, thrown errors, or
logs.

- [ ] **Step 4: Add rate-limit policy**

Create `src/lib/application/rate-limit.server.ts`:

```ts
import type { ApplicationRepository } from "./repository.server";

export async function reserveApplicationAttempt(
  repository: ApplicationRepository,
  hash: string,
  at: Date,
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  return repository.reserveAttempt(hash, at, 3);
}
```

Resolve an existing idempotency hash before reserving a new attempt so a legitimate retry can retrieve its original result. The SQL RPC permits at most three new attempts per abuse hash in one fixed, anchored one-hour window. Honeypot hits return a generic `retryable-error` without persistence and emit only a countable abuse event; never claim that an unpersisted submission was stored.

- [ ] **Step 5: Verify and commit**

Run:

```bash
pnpm test -- src/lib/application/supabase-repository.test.ts src/lib/application/rate-limit.test.ts
pnpm typecheck
pnpm lint
git add src/lib/application src/lib/supabase
git commit -s -m "feat: enforce idempotent application storage" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: mapping, constraint-specific collision, hash, concurrent fixed-window, and raw-data exclusion tests pass.

### Task 4: Add Resend notifications without coupling delivery to acceptance

**Files:**
- Create: `src/lib/application/notifier.server.ts`
- Create: `src/lib/application/resend-notifier.server.ts`
- Create: `src/lib/application/resend-notifier.test.ts`
- Create: `src/emails/internal-application-email.tsx`
- Create: `src/emails/applicant-acknowledgement-email.tsx`

**Interfaces:**
- Consumes: `NotificationJob`, `APPLICATION_FROM_EMAIL`, `APPLICATION_NOTIFICATION_EMAIL`, and `RESEND_API_KEY`.
- Produces: `NotificationApplication`, `ApplicationNotifier.sendInternal(application, idempotencyKey)`, and `ApplicationNotifier.sendAcknowledgement(application, idempotencyKey)`. Each method returns one bounded channel result and never mutates persistence.

- [ ] **Step 1: Write failure-first adapter tests**

Define:

```ts
export type NotificationApplication = {
  publicReference: string;
  applicantName: string;
  email: string;
  audiencePath: "founder" | "business";
  opportunitySummary: string;
  intendedImpact: string;
  organisationName: string;
  websiteUrl: string;
  outcomeTypes: OutcomeType[];
  currentStage: string;
  budgetRange: string;
  desiredTiming: string;
  referralSource: string;
};

export type ChannelDeliveryResult =
  | { status: "sent"; providerMessageId: string }
  | { status: "failed"; code: "provider-rejected" | "provider-unavailable" };

export interface ApplicationNotifier {
  sendInternal(
    application: NotificationApplication,
    idempotencyKey: string,
  ): Promise<ChannelDeliveryResult>;
  sendAcknowledgement(
    application: NotificationApplication,
    idempotencyKey: string,
  ): Promise<ChannelDeliveryResult>;
}
```

Create `src/lib/application/resend-notifier.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { createResendNotifier } from "./resend-notifier.server";
import type { NotificationApplication } from "./notifier.server";

const application: NotificationApplication = {
  publicReference: "GTN-ABCD234567",
  applicantName: "Ada Lovelace",
  email: "ada@example.com",
  audiencePath: "founder",
  organisationName: "",
  websiteUrl: "",
  opportunitySummary: "A sufficiently detailed opportunity summary for review.",
  intendedImpact: "A positive and measurable public outcome.",
  outcomeTypes: ["software-products"],
  currentStage: "defining",
  budgetRange: "not-sure-yet",
  desiredTiming: "flexible",
  referralSource: "",
};

describe("Resend application notifier", () => {
  it("passes a stable per-message idempotency key to the provider", async () => {
    const send = vi.fn().mockResolvedValue({ data: { id: "email_123" }, error: null });
    const notifier = createResendNotifier(send);

    await expect(
      notifier.sendInternal(application, "application-internal/GTN-ABCD234567"),
    ).resolves.toEqual({ status: "sent", providerMessageId: "email_123" });
    expect(send.mock.calls[0][1]).toEqual({
      idempotencyKey: "application-internal/GTN-ABCD234567",
    });
  });

  it("returns only a bounded failure code", async () => {
    const send = vi.fn().mockResolvedValue({
      data: null,
      error: { statusCode: 503, message: "provider response containing private details" },
    });
    const notifier = createResendNotifier(send);

    await expect(
      notifier.sendAcknowledgement(application, "application-ack/GTN-ABCD234567"),
    ).resolves.toEqual({ status: "failed", code: "provider-unavailable" });
  });
});
```

- [ ] **Step 2: Add React email bodies and Resend adapter**

Create `src/lib/application/resend-notifier.server.ts` around an injected Resend send function:

```ts
import "server-only";
import type { CreateEmailOptions, CreateEmailResponse } from "resend";
import { Resend } from "resend";
import { serverEnv } from "@/env/server";
import { ApplicantAcknowledgementEmail } from "@/emails/applicant-acknowledgement-email";
import { InternalApplicationEmail } from "@/emails/internal-application-email";
import type {
  ApplicationNotifier,
  ChannelDeliveryResult,
  NotificationApplication,
} from "./notifier.server";

type SendEmail = (
  payload: CreateEmailOptions,
  options: { idempotencyKey: string },
) => Promise<CreateEmailResponse>;

function boundedFailure(statusCode: number | undefined): ChannelDeliveryResult {
  return {
    status: "failed",
    code: statusCode !== undefined && statusCode < 500
      ? "provider-rejected"
      : "provider-unavailable",
  };
}

export function createResendNotifier(send: SendEmail): ApplicationNotifier {
  async function deliver(
    payload: CreateEmailOptions,
    idempotencyKey: string,
  ): Promise<ChannelDeliveryResult> {
    try {
      const { data, error } = await send(payload, { idempotencyKey });
      if (error || !data) return boundedFailure(error?.statusCode);
      return { status: "sent", providerMessageId: data.id };
    } catch {
      return boundedFailure(undefined);
    }
  }

  return {
    sendInternal(application, idempotencyKey) {
      return deliver({
        from: serverEnv.APPLICATION_FROM_EMAIL,
        to: serverEnv.APPLICATION_NOTIFICATION_EMAIL,
        subject: `Project application ${application.publicReference}`,
        react: InternalApplicationEmail({ application }),
      }, idempotencyKey);
    },
    sendAcknowledgement(application, idempotencyKey) {
      return deliver({
        from: serverEnv.APPLICATION_FROM_EMAIL,
        to: application.email,
        subject: `We received ${application.publicReference}`,
        react: ApplicantAcknowledgementEmail({
          applicantName: application.applicantName,
          publicReference: application.publicReference,
        }),
      }, idempotencyKey);
    },
  };
}

const resend = new Resend(serverEnv.RESEND_API_KEY);
export const resendApplicationNotifier = createResendNotifier(
  resend.emails.send.bind(resend.emails),
);
```

The internal email contains the reviewed application fields because it goes only to `APPLICATION_NOTIFICATION_EMAIL`. The acknowledgement says “received for review”, includes the public reference and next step, and contains no invented response deadline. Add render assertions for both templates to the adapter test.

- [ ] **Step 3: Verify and commit**

Run:

```bash
pnpm test -- src/lib/application/resend-notifier.test.ts
pnpm typecheck
git add src/lib/application src/emails
git commit -s -m "feat: add application delivery notifications" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: both success and partial delivery failures produce bounded results.

### Task 5: Compose persist-first submission, outbox recovery, and the Server Action

**Files:**
- Create: `src/lib/application/process-notifications.server.ts`
- Create: `src/lib/application/process-notifications.test.ts`
- Create: `src/lib/application/production-dependencies.server.ts`
- Create: `src/lib/application/submit-application.server.ts`
- Create: `src/lib/application/submit-application.test.ts`
- Create: `src/app/apply/actions.ts`
- Create: `src/app/apply/actions.test.ts`
- Create: `src/app/api/internal/application-notifications/route.ts`
- Create: `src/app/api/internal/application-notifications/route.test.ts`

**Interfaces:**
- Consumes: `ApplicationRepository`, `ApplicationNotifier`, `applicationTransportSchema`, `applicationSchema`, the normaliser, HMAC helpers, and `CRON_SECRET`.
- Produces: `processNotificationById(id, dependencies)`, `processDueNotifications(limit, dependencies)`, `submitApplication(input, dependencies)`, `submitApplicationAction(previousState, formData)`, and authenticated `GET /api/internal/application-notifications`.

- [ ] **Step 1: Write the orchestration and recovery tests**

Create `src/lib/application/submit-application.test.ts` with this outcome matrix and ordered assertion:

```ts
it("persists before it asks the outbox processor to deliver", async () => {
  const order: string[] = [];
  repository.insert.mockImplementation(async () => {
    order.push("persisted");
    return { kind: "inserted", application: storedPending };
  });
  processNotificationById.mockImplementation(async () => {
    order.push("notified");
    return storedSent;
  });

  await expect(submitApplication(validInput, dependencies)).resolves.toMatchObject({
    status: "stored",
    reference: storedPending.publicReference,
    notification: "sent",
  });
  expect(order).toEqual(["persisted", "notified"]);
});

it("returns the original reference and resumes a pending duplicate safely", async () => {
  repository.findByIdempotencyHash.mockResolvedValue(storedPending);
  processNotificationById.mockResolvedValue(storedPartial);

  await expect(submitApplication(validInput, dependencies)).resolves.toMatchObject({
    status: "stored",
    reference: storedPending.publicReference,
    notification: "delayed",
  });
  expect(repository.reserveAttempt).not.toHaveBeenCalled();
  expect(repository.insert).not.toHaveBeenCalled();
  expect(processNotificationById).toHaveBeenCalledWith(storedPending.id);
});

it("retries a public-reference collision without resolving another application", async () => {
  repository.insert
    .mockRejectedValueOnce(new PublicReferenceCollisionError())
    .mockResolvedValueOnce({ kind: "inserted", application: storedPending });
  createPublicReference
    .mockReturnValueOnce("GTN-AAAAAAAAAA")
    .mockReturnValueOnce("GTN-BBBBBBBBBB");

  await submitApplication(validInput, dependencies);
  expect(repository.insert.mock.calls[1][0].publicReference).toBe("GTN-BBBBBBBBBB");
});

it("never turns a stored row into a false save failure when delivery processing throws", async () => {
  repository.insert.mockResolvedValue({
    kind: "inserted",
    application: storedPending,
  });
  processNotificationById.mockRejectedValue(
    new Error("notification state persistence unavailable"),
  );

  await expect(submitApplication(validInput, dependencies)).resolves.toMatchObject({
    status: "stored",
    reference: storedPending.publicReference,
    notification: "delayed",
    message: "Your application was received for review.",
  });
});
```

The same file must cover invalid/rate-limited/insert-failure states, a sent duplicate that is not reprocessed, three exhausted reference collisions returning a bounded retryable error, and notification failure returning `stored/delayed`.

Create `src/lib/application/process-notifications.test.ts`:

```ts
it("persists one successful channel before attempting the other", async () => {
  const order: string[] = [];
  notifier.sendInternal.mockResolvedValue({ status: "sent", providerMessageId: "in_1" });
  notifier.sendAcknowledgement.mockResolvedValue({
    status: "failed",
    code: "provider-unavailable",
  });
  repository.markChannelSent.mockImplementation(async () => {
    order.push("internal-recorded");
  });
  notifier.sendAcknowledgement.mockImplementation(async () => {
    order.push("ack-attempted");
    return { status: "failed", code: "provider-unavailable" };
  });

  await processNotificationJob(pendingJob, dependencies);

  expect(order).toEqual(["internal-recorded", "ack-attempted"]);
  expect(notifier.sendInternal).toHaveBeenCalledWith(
    expect.any(Object),
    `application-internal/${pendingJob.publicReference}`,
  );
  expect(notifier.sendAcknowledgement).toHaveBeenCalledWith(
    expect.any(Object),
    `application-ack/${pendingJob.publicReference}`,
  );
});

it("does not resend a channel already recorded as sent", async () => {
  await processNotificationJob(
    { ...pendingJob, internalNotificationStatus: "sent" },
    dependencies,
  );
  expect(notifier.sendInternal).not.toHaveBeenCalled();
  expect(notifier.sendAcknowledgement).toHaveBeenCalledOnce();
});
```

- [ ] **Step 2: Implement the outbox processor**

Create `src/lib/application/process-notifications.server.ts`:

```ts
import "server-only";
import type { ApplicationNotifier, NotificationApplication } from "./notifier.server";
import type {
  ApplicationRepository,
  NotificationChannel,
  NotificationJob,
  StoredApplication,
} from "./repository.server";

export type NotificationDependencies = {
  repository: ApplicationRepository;
  notifier: ApplicationNotifier;
  now: () => Date;
};

function applicationForNotification(job: NotificationJob): NotificationApplication {
  return {
    publicReference: job.publicReference,
    applicantName: job.applicantName,
    email: job.email,
    audiencePath: job.audiencePath,
    organisationName: job.organisationName,
    websiteUrl: job.websiteUrl,
    opportunitySummary: job.opportunitySummary,
    intendedImpact: job.intendedImpact,
    outcomeTypes: job.outcomeTypes,
    currentStage: job.currentStage,
    budgetRange: job.budgetRange,
    desiredTiming: job.desiredTiming,
    referralSource: job.referralSource,
  };
}

function retryAt(now: Date, attempts: number): Date {
  const delayMinutes = Math.min(60, 2 ** Math.max(0, attempts - 1));
  return new Date(now.getTime() + delayMinutes * 60_000);
}

export async function processNotificationJob(
  job: NotificationJob,
  dependencies: NotificationDependencies,
): Promise<StoredApplication> {
  const { repository, notifier, now } = dependencies;
  const application = applicationForNotification(job);

  async function deliver(channel: NotificationChannel): Promise<void> {
    const alreadySent = channel === "internal"
      ? job.internalNotificationStatus === "sent"
      : job.applicantNotificationStatus === "sent";
    if (alreadySent) return;

    const key = channel === "internal"
      ? `application-internal/${job.publicReference}`
      : `application-ack/${job.publicReference}`;
    const result = channel === "internal"
      ? await notifier.sendInternal(application, key)
      : await notifier.sendAcknowledgement(application, key);

    if (result.status === "sent") {
      await repository.markChannelSent(
        job.id,
        channel,
        result.providerMessageId,
        now(),
      );
    } else {
      await repository.markChannelFailed(
        job.id,
        channel,
        result.code,
        retryAt(now(), job.notificationAttempts),
      );
    }
  }

  await deliver("internal");
  await deliver("applicant");
  return repository.refreshNotificationStatus(job.id);
}

export async function processNotificationById(
  id: string,
  dependencies: NotificationDependencies,
): Promise<StoredApplication | null> {
  const job = await dependencies.repository.claimNotificationById(id, dependencies.now());
  return job ? processNotificationJob(job, dependencies) : null;
}

export async function processDueNotifications(
  limit: number,
  dependencies: NotificationDependencies,
): Promise<{ claimed: number; sent: number; delayed: number }> {
  const jobs = await dependencies.repository.claimDueNotifications(
    dependencies.now(),
    limit,
  );
  const results = await Promise.all(
    jobs.map((job) => processNotificationJob(job, dependencies)),
  );
  return {
    claimed: results.length,
    sent: results.filter((result) => result.notificationStatus === "sent").length,
    delayed: results.filter((result) => result.notificationStatus !== "sent").length,
  };
}
```

`refreshNotificationStatus` must atomically derive `sent` when both channels are sent, `partial` when exactly one is sent, `failed` when neither is sent and at least one failed, otherwise `pending`. It sets `notified_at` only when both are sent.

- [ ] **Step 3: Implement the persist-first use case**

Create `src/lib/application/submit-application.server.ts`:

```ts
import "server-only";
import type { ApplicationInput } from "./schema";
import { toPublicNotificationState, type ApplicationActionState } from "./result";
import {
  PublicReferenceCollisionError,
  type ApplicationRepository,
  type NewApplication,
  type StoredApplication,
} from "./repository.server";

export type SubmitApplicationDependencies = {
  repository: ApplicationRepository;
  now: () => Date;
  createPublicReference: () => string;
  hashIdempotencyToken: (token: string) => string;
  deriveAbuseHash: () => Promise<string>;
  processNotificationById: (id: string) => Promise<StoredApplication | null>;
};

async function recoverNotification(
  stored: StoredApplication,
  dependencies: SubmitApplicationDependencies,
): Promise<StoredApplication> {
  if (stored.notificationStatus === "sent") return stored;
  try {
    return await dependencies.processNotificationById(stored.id) ?? stored;
  } catch {
    // Persistence is authoritative. A delivery or outbox-state failure must
    // remain a truthful stored/delayed response and be retried by the worker.
    return stored;
  }
}

export async function submitApplication(
  input: ApplicationInput,
  dependencies: SubmitApplicationDependencies,
): Promise<ApplicationActionState> {
  const idempotencyKeyHash = dependencies.hashIdempotencyToken(
    input.idempotencyToken,
  );
  const existing = await dependencies.repository.findByIdempotencyHash(
    idempotencyKeyHash,
  );
  if (existing) {
    const recovered = await recoverNotification(existing, dependencies);
    return {
      status: "stored",
      reference: existing.publicReference,
      notification: toPublicNotificationState(recovered.notificationStatus),
      message: "Your application was received for review.",
    };
  }

  const now = dependencies.now();
  const abuseKeyHash = await dependencies.deriveAbuseHash();
  const reservation = await dependencies.repository.reserveAttempt(
    abuseKeyHash,
    now,
    3,
  );
  if (!reservation.allowed) {
    return {
      status: "retryable-error",
      message: `Please try again in ${reservation.retryAfterSeconds} seconds.`,
      values: {},
    };
  }

  const { idempotencyToken: _token, privacyConsent: _consent, ...details } = input;
  let stored: StoredApplication | null = null;
  for (let attempt = 0; attempt < 3 && !stored; attempt += 1) {
    const record: NewApplication = {
      ...details,
      publicReference: dependencies.createPublicReference(),
      consentAt: now,
      idempotencyKeyHash,
      abuseKeyHash,
    };
    try {
      const result = await dependencies.repository.insert(record);
      stored = result.application;
    } catch (error) {
      if (!(error instanceof PublicReferenceCollisionError)) throw error;
    }
  }
  if (!stored) {
    return {
      status: "retryable-error",
      message: "We could not safely create a reference. Please try again.",
      values: {},
    };
  }

  const delivered = await recoverNotification(stored, dependencies);
  return {
    status: "stored",
    reference: stored.publicReference,
    notification: toPublicNotificationState(
      delivered.notificationStatus,
    ),
    message: "Your application was received for review.",
  };
}
```

Repository lookup, reservation, and insertion failures may become a bounded
save failure at the Server Action composition boundary. Once a row exists,
`recoverNotification()` owns every delivery and outbox-state exception and
returns the authoritative stored record as `stored/delayed`; the outer action
must never relabel that case as “could not save.” Plan 3 adds a bounded
operational event for this caught recovery failure. Never return provider,
database, hash, or stack details.

- [ ] **Step 4: Implement the bounded Server Action and honeypot order**

Create `src/app/apply/actions.ts`:

```ts
"use server";

import { applicationSchema, applicationTransportSchema } from "@/lib/application/schema";
import { normaliseApplicationFormData } from "@/lib/application/normalise-form-data";
import type { ApplicationActionState } from "@/lib/application/result";
import { submitApplication } from "@/lib/application/submit-application.server";
import { productionSubmitDependencies } from "@/lib/application/production-dependencies.server";
import type { ZodError } from "zod";

const excludedKeys = new Set(["idempotencyToken", "companyFax"]);
function safeValues(
  input: Record<string, string | string[]>,
): Record<string, string | string[]> {
  return Object.fromEntries(
    Object.entries(input).filter(([key]) => !excludedKeys.has(key)),
  );
}

function fieldErrors(error: ZodError): Record<string, string[]> {
  return error.issues.reduce<Record<string, string[]>>((result, issue) => {
    const field = String(issue.path[0] ?? "form");
    result[field] = [...(result[field] ?? []), issue.message];
    return result;
  }, {});
}

export async function submitApplicationAction(
  _previousState: ApplicationActionState,
  formData: FormData,
): Promise<ApplicationActionState> {
  const raw = normaliseApplicationFormData(formData);
  const transport = applicationTransportSchema.safeParse(raw);
  if (!transport.success) {
    return {
      status: "invalid",
      message: "Review the highlighted fields.",
      fieldErrors: fieldErrors(transport.error),
      values: safeValues(raw),
    };
  }

  if (transport.data.companyFax !== "") {
    return {
      status: "retryable-error",
      message: "We could not submit this application. Please try again.",
      values: safeValues(raw),
    };
  }

  const parsed = applicationSchema.safeParse(transport.data);
  if (!parsed.success) {
    return {
      status: "invalid",
      message: "Review the highlighted fields.",
      fieldErrors: fieldErrors(parsed.error),
      values: safeValues(raw),
    };
  }

  try {
    const state = await submitApplication(parsed.data, productionSubmitDependencies);
    return state.status === "retryable-error"
      ? { ...state, values: safeValues(raw) }
      : state;
  } catch {
    return {
      status: "retryable-error",
      message: "We could not save your application. Your answers are still here.",
      values: safeValues(raw),
    };
  }
}
```

Create `src/lib/application/production-dependencies.server.ts` as the only place
that combines
`createSupabaseApplicationRepository(supabaseAdmin)`, the Resend notifier,
cryptographic reference generator, trusted proxy metadata adapter, and clock.
Generate references as `GTN-` plus 10 uppercase Base32 characters. The
repository factory itself remains environment-free so the real local Supabase
integration suite can inject its own service-role client without importing
Resend or production environment state.

- [ ] **Step 5: Add the authenticated retry and operator route**

Create `src/app/api/internal/application-notifications/route.ts`:

```ts
import { timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/env/server";
import { processDueNotifications } from "@/lib/application/process-notifications.server";
import { productionNotificationDependencies } from "@/lib/application/production-dependencies.server";

function authorised(request: Request): boolean {
  const supplied = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const actual = serverEnv.CRON_SECRET;
  if (supplied.length !== actual.length) return false;
  return timingSafeEqual(Buffer.from(supplied), Buffer.from(actual));
}

export async function GET(request: Request): Promise<Response> {
  if (!authorised(request)) {
    return Response.json({ error: "unauthorised" }, { status: 401 });
  }
  const result = await processDueNotifications(25, productionNotificationDependencies);
  return Response.json(result, { status: 200 });
}
```

Create route tests proving missing/wrong secrets return 401 without invoking the processor and a valid secret returns only `{ claimed, sent, delayed }`. The launch plan schedules this route in `vercel.ts`; an operator can invoke the same route with the secret after reviewing failed rows.

- [ ] **Step 6: Verify and commit**

Run:

```bash
pnpm test -- src/lib/application/submit-application.test.ts src/lib/application/process-notifications.test.ts src/app/apply/actions.test.ts src/app/api/internal/application-notifications/route.test.ts
pnpm typecheck
pnpm lint
git add src/lib/application src/app/apply/actions.ts src/app/apply/actions.test.ts src/app/api/internal/application-notifications
git commit -s -m "feat: add persist-first application outbox" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: persistence precedes delivery, each channel is independently recoverable, duplicate pending submissions resume safely, public-reference collisions never resolve another record, and every public error remains bounded.

### Task 6: Add Shark form primitives and the adaptive application journey

**Files:**
- Create via Shark registry: `src/components/ui/{checkbox,field,input,native-select,status,steps,textarea,toast}.tsx`
- Create: `src/components/application/application-fields.tsx`
- Create: `src/components/application/application-progress.tsx`
- Create: `src/components/application/application-result.tsx`
- Create: `src/components/application/idempotency-token.ts`
- Create: `src/components/application/idempotency-token.test.ts`
- Create: `src/components/application/application-form.tsx`
- Create: `src/components/application/application-form.test.tsx`
- Create: `src/app/apply/page.tsx`
- Create: `src/app/apply/apply-page.test.tsx`
- Create: `src/app/apply/error.tsx`
- Create: `src/app/apply/error.test.tsx`

**Interfaces:**
- Consumes: Plan 1's `applicationHref`, `AudiencePath`, `useAudiencePreference`, `Button`, `SiteShell`, theme tokens, plus `submitApplicationAction`, `ApplicationActionState`, and application option arrays.
- Produces: `ApplicationForm({ initialAudience })`, accessible four-step field composition, stable browser idempotency token, `/apply?audience=founder|business`, and the branded `/apply` error boundary.

- [ ] **Step 1: Add the source-owned Shark components**

Run:

```bash
pnpm dlx shadcn@latest add \
  @shark/checkbox \
  @shark/field \
  @shark/input \
  @shark/native-select \
  @shark/status \
  @shark/steps \
  @shark/textarea \
  @shark/toast
```

Expected: source files are installed under `src/components/ui`; no stock colours replace the approved theme tokens.

- [ ] **Step 2: Write component tests**

Tests must prove:

- `?audience=founder` and `?audience=business` select the correct path produced by Plan 1's `applicationHref`;
- absent/invalid query input falls back to remembered preference, then to an explicit equal-choice screen;
- founder and business variants show tailored wording but submit one schema;
- Back and Next preserve values;
- Next does not advance past invalid required fields;
- all fields have visible labels and associated descriptions/errors;
- the error summary receives focus after invalid submission and links to invalid fields;
- pending disables duplicate submission but keeps field values visible;
- a retryable failure retains values and token;
- stored/sent and stored/delayed render distinct truthful messages;
- the public reference is announced once with `aria-live="polite"`;
- no success screen implies engagement acceptance.

Create a real interaction test instead of only encoding the list above:

```tsx
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ApplicationForm } from "./application-form";

it("requires a business organisation and focuses the linked summary", async () => {
  const user = userEvent.setup();
  render(<ApplicationForm initialAudience="business" />);

  await user.type(screen.getByLabelText("Your name"), "Ada Lovelace");
  await user.type(screen.getByLabelText("Email"), "ada@example.com");
  await user.click(screen.getByRole("button", { name: "Next" }));

  const summary = await screen.findByRole("alert", { name: "Review the highlighted fields" });
  expect(summary).toHaveFocus();
  const organisationLink = within(summary).getByRole("link", {
    name: "Enter the business or organisation name",
  });
  expect(organisationLink).toHaveAttribute("href", "#organisationName");
  expect(screen.getByLabelText("Business or organisation name")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
});

```

- [ ] **Step 3: Build a four-step controlled Shark journey**

Use these step names:

1. `Your path`
2. `The opportunity`
3. `Scope and timing`
4. `Review`

`ApplicationForm` is the only client state owner for the journey; Shark source components and `error.tsx` retain their required local `"use client"` directives. Use `useActionState(submitApplicationAction, { status: "idle" })`.

Create `src/components/application/idempotency-token.ts`:

```ts
import { useEffect, useState } from "react";

export function useIdempotencyToken(stored: boolean): string {
  const [token, setToken] = useState("");
  useEffect(() => {
    setToken(crypto.randomUUID());
  }, [stored]);
  return token;
}
```

Create `src/components/application/idempotency-token.test.ts`:

```tsx
import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useIdempotencyToken } from "./idempotency-token";

describe("useIdempotencyToken", () => {
  it("retains a token for retries and replaces it only after storage", async () => {
    const { result, rerender } = renderHook(
      ({ stored }) => useIdempotencyToken(stored),
      { initialProps: { stored: false } },
    );
    await waitFor(() => expect(result.current).toMatch(/^[0-9a-f-]{36}$/));
    const original = result.current;
    rerender({ stored: false });
    expect(result.current).toBe(original);
    rerender({ stored: true });
    await waitFor(() => expect(result.current).not.toBe(original));
  });
});
```

Render it as:

```tsx
const token = useIdempotencyToken(state.status === "stored");
<input
  data-testid="application-idempotency-token"
  name="idempotencyToken"
  readOnly
  type="hidden"
  value={token}
/>
```

Disable final submission until `token` is non-empty. A retryable or invalid state does not change the `stored` boolean, so it retains the token. A stored state replaces it once before the form is replaced by confirmation.

Use Shark `Field` context as documented: pass `invalid` and `required` to `Field`, place `FieldLabel`, control, description, then `FieldError`. Do not manually pair `id` and `htmlFor` where Shark supplies them.

The consent control must submit `value="accepted"` and its visible label must include a normal link to `/privacy`; acceptance of generic checkbox value `"on"` is forbidden by the schema test.

- [ ] **Step 4: Render the Server Component route**

`src/app/apply/page.tsx` parses only `audience=founder|business`, emits page metadata, passes the safe initial path into `ApplicationForm`, and keeps the full form below a concise explanation that submissions are reviewed selectively.

- [ ] **Step 5: Add branded route-level recovery**

Create `src/app/apply/error.tsx`:

```tsx
"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ApplyError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section aria-labelledby="apply-error-title">
      <p>Application interrupted</p>
      <h1 id="apply-error-title">Your idea is still worth returning to.</h1>
      <p>
        We could not load the application journey. Retry the route or return
        to the homepage. No submission is confirmed unless you receive a
        public reference.
      </p>
      <Button onClick={reset}>Try again</Button>
      <Button asChild variant="outline">
        <Link href="/">Return home</Link>
      </Button>
    </section>
  );
}
```

Create `src/app/apply/error.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ApplyError from "./error";

describe("ApplyError", () => {
  it("offers recovery without claiming a submission", async () => {
    const reset = vi.fn();
    const user = userEvent.setup();
    render(<ApplyError error={new Error("private detail")} reset={reset} />);
    expect(screen.queryByText("private detail")).not.toBeInTheDocument();
    expect(screen.getByText(/No submission is confirmed/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 6: Verify and commit**

Run:

```bash
pnpm test -- src/components/application/application-form.test.tsx src/components/application/idempotency-token.test.ts src/app/apply/apply-page.test.tsx src/app/apply/error.test.tsx
pnpm typecheck
pnpm lint
pnpm build
git add src/components/application src/components/ui src/app/apply
git commit -s -m "feat: add adaptive project application" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: adaptive, accessibility, state-preservation, and result tests pass; the production build succeeds.

### Task 7: Connect reviewed legal content and privacy-safe product analytics

**Files:**
- Modify: `src/content/legal.ts`
- Modify: `src/app/privacy/page.tsx`
- Modify: `src/app/terms/page.tsx`
- Modify: `src/app/accessibility/page.tsx`
- Create: `src/lib/analytics/application-events.ts`
- Create: `src/lib/analytics/application-events.test.ts`
- Modify: `src/components/application/application-form.tsx`

**Interfaces:**
- Consumes: `AudiencePath`, `OutcomeType`, the application form call sites, Plan 1's `LegalContent`/`hasApprovedLegalContent` contract, and legal facts/copy explicitly approved by Godstime.
- Produces: one strict `ApplicationEvent` allowlist for the launch telemetry adapter; `dispatchApplicationEvent(event)`; an approved `legalContent` instance; and reviewed supporting-route copy sourced from that one module.

- [ ] **Step 1: Add tests that prohibit application PII in analytics**

Allow only:

Create `src/lib/analytics/application-events.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { parseApplicationEvent } from "./application-events";

describe("application event allowlist", () => {
  it("accepts the exact reviewed event shapes", () => {
    expect(parseApplicationEvent({
      name: "application_outcome_selected",
      outcomeType: "software-products",
    })).toEqual({
      name: "application_outcome_selected",
      outcomeType: "software-products",
    });
  });

  it.each([
    ["email", "ada@example.com"],
    ["budget", "40k-plus"],
    ["summary", "private text"],
    ["reference", "GTN-PRIVATE123"],
    ["idempotencyToken", "private-token"],
  ])("rejects the extra key %s", (key, value) => {
    expect(() => parseApplicationEvent({
      name: "application_started",
      audiencePath: "founder",
      [key]: value,
    })).toThrow();
  });

  it("rejects an outcome outside the shared application contract", () => {
    expect(() => parseApplicationEvent({
      name: "application_outcome_selected",
      outcomeType: "software-product",
    })).toThrow();
  });
});
```

Create `src/lib/analytics/application-events.ts`:

```ts
import { z } from "zod";
import { AUDIENCE_PATHS } from "@/lib/audience";
import { outcomeTypes } from "@/lib/application/schema";

const applicationEventSchema = z.discriminatedUnion("name", [
  z.object({
    name: z.literal("application_started"),
    audiencePath: z.enum(AUDIENCE_PATHS),
  }).strict(),
  z.object({
    name: z.literal("application_validation_failed"),
    errorCount: z.number().int().min(1).max(100),
  }).strict(),
  z.object({
    name: z.literal("application_outcome_selected"),
    outcomeType: z.enum(outcomeTypes),
  }).strict(),
  z.object({
    name: z.literal("application_completed"),
    audiencePath: z.enum(AUDIENCE_PATHS),
    notification: z.enum(["sent", "delayed"]),
  }).strict(),
]);

export type ApplicationEvent = z.infer<typeof applicationEventSchema>;
export const APPLICATION_EVENT_NAME = "gt:application-event" as const;

export function parseApplicationEvent(value: unknown): ApplicationEvent {
  return applicationEventSchema.parse(value);
}

export function dispatchApplicationEvent(event: ApplicationEvent): void {
  window.dispatchEvent(new CustomEvent(
    APPLICATION_EVENT_NAME,
    { detail: parseApplicationEvent(event) },
  ));
}
```

The launch-hardening plan listens for `APPLICATION_EVENT_NAME`, imports `parseApplicationEvent`, and translates only the validated result to the selected analytics provider. It must not create another application-event union.

- [ ] **Step 2: Wire only approved, reviewed legal facts**

Do not start this step until Godstime supplies or approves the controller/contact, purpose, data categories, lawful basis, processor wording, retention period, rights procedure, and accessibility feedback route. This is an explicit external approval gate, not permission to invent copy.

Update the existing `legalContent` object from Plan 1, preserving its `LegalContent` interface. Replace every nullable field with the exact supplied fact, set `reviewStatus` to `"approved"`, and set `reviewedAt` to the actual ISO review date. Do not change `hasApprovedLegalContent()` to make incomplete data pass.

Review the three Plan 1 route files against the approved wording. Remove any draft sentence Godstime did not approve. Terms must continue to distinguish an application from a contract or quote. Accessibility must publish the approved feedback route. Privacy must publish the approved controller, lawful basis, processors, retention, and rights route. Add a focused `src/content/legal.test.ts` that proves `hasApprovedLegalContent()` is false for every missing field and true only for the complete reviewed object.

- [ ] **Step 3: Verify and commit**

Run:

```bash
pnpm test -- src/lib/analytics/application-events.test.ts src/content/legal.test.ts
pnpm typecheck
pnpm lint
git add src/content/legal.ts src/app/privacy src/app/terms src/app/accessibility src/lib/analytics src/components/application/application-form.tsx
git commit -s -m "feat: connect application privacy boundaries" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: event validation rejects extra sensitive keys; legal routes compile with reviewed content status.

### Task 8: Prove the end-to-end failure and recovery paths

**Files:**
- Create: `tests/e2e/application.spec.ts`
- Create: `tests/fixtures/application.ts`
- Create: `src/lib/application/test-adapters.server.ts`
- Modify: `src/lib/application/production-dependencies.server.ts`
- Create: `playwright.config.ts`
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`

**Interfaces:**
- Consumes: the application routes and contracts from Tasks 1-7 plus the `@playwright/test` dependency installed in Task 1.
- Produces: local-only `APPLICATION_E2E_ADAPTERS` modes, a project-owned Playwright configuration, synthetic form fixtures, and executable founder/business failure-and-recovery journeys.

- [ ] **Step 1: Add deterministic non-production adapters**

Create `src/lib/application/test-adapters.server.ts`:

```ts
import "server-only";

const enabled = process.env.APPLICATION_E2E_ADAPTERS === "1";
if (enabled && (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV)) {
  throw new Error("APPLICATION_E2E_ADAPTERS cannot run in a production build");
}

export type ApplicationE2EMode =
  | "success"
  | "persistence-failure"
  | "notification-failure"
  | "duplicate-idempotency";

export function e2eAdaptersEnabled(): boolean {
  return enabled;
}

export function parseE2EMode(value: string | undefined): ApplicationE2EMode {
  if (
    value === "persistence-failure" ||
    value === "notification-failure" ||
    value === "duplicate-idempotency"
  ) {
    return value;
  }
  return "success";
}
```

`production-dependencies.server.ts` may dynamically select deterministic in-memory adapters only when `e2eAdaptersEnabled()` is true. Read the mode from the test-only `gt-e2e-application-mode` cookie, never from submitted application fields. The in-memory repository records rows by idempotency hash, implements the same collision and outbox interfaces, and exposes no data route.

- [ ] **Step 2: Add Playwright journeys**

Create `playwright.config.ts`:

```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "pnpm dev",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: false,
    env: {
      ...process.env,
      APPLICATION_E2E_ADAPTERS: "1",
      NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3000",
      SUPABASE_URL: "http://127.0.0.1:54321",
      SUPABASE_SERVICE_ROLE_KEY: "e2e-service-role-key-that-is-not-production",
      APPLICATION_FINGERPRINT_SECRET: "e2e-fingerprint-secret-32-characters",
      RESEND_API_KEY: "re_e2e_not_a_real_key",
      APPLICATION_FROM_EMAIL: "applications@example.test",
      APPLICATION_NOTIFICATION_EMAIL: "review@example.test",
      CRON_SECRET: "e2e-cron-secret-at-least-32-characters",
    },
  },
});
```

Create `tests/e2e/application.spec.ts` with shared completion helpers and these critical recovery assertions:

```ts
import { expect, test } from "@playwright/test";
import { completeFounderApplication } from "../fixtures/application";

test("notification failure still confirms durable receipt", async ({ context, page }) => {
  await context.addCookies([{
    name: "gt-e2e-application-mode",
    value: "notification-failure",
    domain: "127.0.0.1",
    path: "/",
  }]);
  await page.goto("/apply?audience=founder");
  await completeFounderApplication(page);
  await page.getByRole("button", { name: "Submit application" }).click();

  await expect(page.getByRole("status")).toContainText("received for review");
  await expect(page.getByText(/^GTN-[A-Z2-7]{10}$/)).toBeVisible();
  await expect(page.getByText(/notification is delayed/i)).toBeVisible();
});

test("invalid submission focuses a linked summary", async ({ page }) => {
  await page.goto("/apply?audience=business");
  await page.getByRole("button", { name: "Next" }).click();
  const summary = page.getByRole("alert", { name: "Review the highlighted fields" });
  await expect(summary).toBeFocused();
  await expect(summary.getByRole("link", {
    name: "Enter the business or organisation name",
  })).toHaveAttribute("href", "#organisationName");
});

test("application browser events contain only allowlisted keys", async ({ page }) => {
  await page.addInitScript(() => {
    (window as Window & { capturedApplicationEvents?: unknown[] })
      .capturedApplicationEvents = [];
    window.addEventListener("gt:application-event", (event) => {
      (window as Window & { capturedApplicationEvents: unknown[] })
        .capturedApplicationEvents.push((event as CustomEvent).detail);
    });
  });
  await page.goto("/apply?audience=founder");
  await completeFounderApplication(page);
  const events = await page.evaluate(() =>
    (window as Window & { capturedApplicationEvents: Record<string, unknown>[] })
      .capturedApplicationEvents,
  );
  for (const event of events) {
    expect(Object.keys(event)).not.toEqual(
      expect.arrayContaining(["email", "name", "summary", "budget", "reference"]),
    );
  }
});
```

Complete the same file with founder/business preselection, keyboard-only completion, pending double-activation, persistence retry with retained answers, repeated-token single-row behaviour, both themes, reduced motion, and mobile horizontal-overflow assertions. Use only synthetic `example.test` applicant data.

- [ ] **Step 3: Run the integrated gate and commit**

Run:

```bash
pnpm exec playwright install chromium
pnpm pkg set scripts.test:e2e="playwright test tests/e2e"
pnpm test
pnpm test:e2e -- application.spec.ts
pnpm typecheck
pnpm lint
pnpm build
git add tests src/lib/application/test-adapters.server.ts playwright.config.ts package.json pnpm-lock.yaml
git commit -s -m "test: prove application recovery paths" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: all unit/component/E2E checks pass, Chromium is project-managed, and `APPLICATION_E2E_ADAPTERS=1 pnpm build` fails immediately while an ordinary production build succeeds.

### Task 9: Final application pipeline verification

**Files:**
- Review: every file listed in this plan
- Review: `docs/superpowers/specs/2026-07-23-gt-nventionz-website-design.md`
- Create: `tests/integration/application-pipeline.supabase.test.ts`
- Create: `docs/launch/application-pipeline-verification.md`

**Interfaces:**
- Consumes: every executable gate and external dependency named in Tasks 1-8,
  the environment-free production repository factory, a running local Supabase
  stack, and a deterministic injected notifier.
- Produces: real local Postgres persistence and recovery evidence, plus one
  commit-bound verification record with exact commands, observed outcomes,
  synthetic row references only, unresolved launch gates, reviewer, and date.

- [ ] **Step 1: Write the real local-Supabase integration contract**

Create `tests/integration/application-pipeline.supabase.test.ts`. Gate the suite
with `RUN_SUPABASE_INTEGRATION=1`; when enabled, require
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, create a typed client, and pass
it to `createSupabaseApplicationRepository()`. Do not import
`production-dependencies.server.ts`, `supabaseAdmin`, or the Resend singleton.
Inject a deterministic notifier with stable synthetic message IDs into the
real `submitApplication`, `processNotificationById`, and
`processDueNotifications` orchestration.

The suite must use only unique `example.test` fixtures and prove against actual
local Postgres rows that:

1. a pausable notifier observes the inserted row in `pending` state before
   either delivery is released, then the final state becomes `sent`;
2. one forced channel failure leaves the same row `partial` with a future retry,
   and a later due-worker pass changes it to `sent` without changing the message
   ID already persisted for the successful channel;
3. repeating one idempotency token returns one public reference and leaves
   exactly one row;
4. repository RPC claims and the atomic notification-status refresh operate
   through the production Supabase adapter, not an in-memory replacement.

Delete only rows created by the suite in `afterEach`. Assertions may select
UUIDs, synthetic public references, notification states, attempt counts, retry
timestamps, and synthetic provider IDs, but must never print applicant fields,
raw hashes, credentials, or database URLs. The route unit test remains the
proof that a correctly authenticated internal request invokes the due worker;
this integration suite is the proof that the invoked worker changes real
database state.

- [ ] **Step 2: Load the real local service role ephemerally and rerun every gate**

Run:

```bash
pnpm supabase start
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
pnpm test:e2e -- application.spec.ts
pnpm typecheck
pnpm lint
pnpm build
git diff --check
```

Expected: every command exits 0. `SUPABASE_SERVICE_ROLE_KEY` comes from the
running local stack for this shell only; the placeholder `.env.local` key is
never used for database evidence, the generated status file is never printed
or committed, and Resend is not called by the local integration suite.

- [ ] **Step 3: Run secret and PII boundary scans**

Run:

```bash
! rg -n '(sk_(live|test)_[A-Za-z0-9]{16,}|re_[A-Za-z0-9]{20,}|sb_secret_[A-Za-z0-9_-]{16,}|eyJ[A-Za-z0-9_-]{40,})' \
  src tests public docs package.json .env.example
! rg -n 'console\\.(log|info|debug).*?(formData|applicant|email|opportunity|budget)' \
  src tests
! rg -n 'process\\.env\\.(SUPABASE_SERVICE_ROLE_KEY|RESEND_API_KEY|APPLICATION_FINGERPRINT_SECRET|CRON_SECRET)' \
  src \
  -g '!src/env/server.ts' \
  -g '!src/test/setup.ts'
test -z "$(git ls-files '.env*' | rg -v '^\\.env\\.example$')"
git check-ignore .env.local
```

Expected: every negative search returns no match, only `.env.example` is
tracked, and the local environment file is ignored.

- [ ] **Step 4: Inspect the bounded database evidence**

Use the integration-suite output and verify:

1. the paused success case observed `pending` before `sent`;
2. the failure case observed `partial` and a scheduled retry before `sent`;
3. the successful channel's synthetic message ID stayed unchanged through
   recovery;
4. the repeated token produced one row and one reference;
5. pgTAP proved that `anon` and `authenticated` cannot read or mutate rows.

Run the bounded database inspection against the local project:

```bash
psql 'postgresql://postgres:postgres@127.0.0.1:54322/postgres' \
  -v ON_ERROR_STOP=1 \
  -c "select public_reference, notification_status, internal_notification_status, applicant_notification_status, notification_attempts from public.project_applications order by submitted_at desc limit 5;"
```

Expected: only synthetic `GTN-` references and notification state metadata are printed. No names, addresses, summaries, budgets, or raw hashes are selected into verification output.

The deterministic integration notifier, not the in-memory browser adapter,
creates and recovers these rows. The in-memory Playwright suite remains UI and
recovery-interaction proof only. The pgTAP gate is the authoritative proof that
`anon` and `authenticated` cannot read or mutate rows.

- [ ] **Step 5: Record external launch dependencies**

Keep launch blocked until Godstime provides or approves the privacy retention
period, controller/contact details, notification address, sender domain,
production Supabase project, production Resend configuration, production
`CRON_SECRET`, and an alert destination for rows that exhaust eight attempts.
Plan 3 owns verification that the configured Vercel cron reaches the worker.

- [ ] **Step 6: Write and commit the final application verification record**

Create `docs/launch/application-pipeline-verification.md`:

```markdown
# Application Pipeline Verification

**Verified commit:** Record the exact output of `git rev-parse HEAD`.
**Verified by:** Record the reviewer name.
**Verified on:** Record the ISO date.

## Automated gates

Record each command from Task 9 Step 2, its exit code, and the number of passing tests. Attach no credentials, applicant content, raw hashes, provider responses, or database URLs.

## Persistence and recovery evidence

Record only synthetic public references and the observed state transitions:

- `pending -> sent` for full delivery;
- `pending -> partial -> sent` for one-channel recovery;
- one row and one public reference for a repeated idempotency token;
- unchanged provider message ID for the channel already sent.

## Privacy and access evidence

Record the passing pgTAP assertion count, PII scan result, and confirmation that analytics accepted only the strict event allowlist.

## External launch gates

List each supplied production dependency as `verified` and each unsupplied dependency as `blocked`. A blocked item keeps production promotion red without weakening local engineering evidence.
```

```bash
git add tests/integration/application-pipeline.supabase.test.ts docs/launch/application-pipeline-verification.md
git commit -s -m "test: verify application pipeline against local Supabase" \
  -m "Commit-Message-Assisted-by: Claude (via Claude Code)"
```

Expected: the plan is fully checked, external dependencies are explicit, and no unchecked engineering work is hidden inside a legal or infrastructure dependency.
