# Temporary Next.js dependency overrides

Recorded: 2026-07-23

Next.js 16.2.11 declares PostCSS 8.4.31 and Sharp `^0.34.5`. Those declared
versions fall within published security-advisory ranges, so the root workspace
temporarily overrides only Next.js's copies:

| Dependency | Override | Reason |
| --- | --- | --- |
| `next>postcss` | `8.5.22` | PostCSS versions through 8.5.11 are affected by GHSA-6g55-p6wh-862q. |
| `next>sharp` | `0.35.3` | Sharp versions before 0.35.0 are affected by GHSA-f88m-g3jw-g9cj. |

The Sharp override intentionally crosses Next.js's declared pre-1.0 minor
range. It is not silent compatibility drift. The mitigation was accepted only
after all of the following passed on the overridden dependency tree:

- frozen production installation;
- the complete serial test suite and three consecutive parallel runs;
- TypeScript and ESLint;
- a production Next.js build;
- a direct Sharp SVG-to-PNG runtime transform;
- production browser checks for every currently rendered `next/image` asset;
- responsive and theme checks against the generated Tailwind CSS;
- `pnpm audit --prod --audit-level=high`.

The current application serves only SVG sources through `next/image`, so its
deployed routes do not invoke Next.js's raster image optimizer. Any future
raster image must add an end-to-end `/_next/image` optimization check before
release.

Remove each override as soon as the pinned stable Next.js release declares a
non-vulnerable compatible version. Re-run the gates above whenever either
override changes.

Advisories:

- https://github.com/advisories/GHSA-6g55-p6wh-862q
- https://github.com/advisories/GHSA-f88m-g3jw-g9cj
