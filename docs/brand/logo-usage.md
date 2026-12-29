# GT Nventionz logo usage

- Canonical geometry: `public/brand/gt-nventionz-logo-source.svg`
- Rule: the bulb is gold `#FFD21A` on every ground; pick the file made for that ground

| Place | File in `public/brand` |
|---|---|
| White and light grounds: light website header, invoices, letters | `gt-nventionz-logo-gold-on-light.svg` |
| Black and dark grounds, and over pictures: dark header, the homepage header over its pictures, dark slides | `gt-nventionz-logo-gold-on-dark.svg` |
| Mid-tone or busy grounds where neither reads well | `gt-nventionz-logo-gold-on-black-panel.svg` (brings its own black panel) |
| Black-and-white print, stamps, engraving | `gt-nventionz-logo-all-black.svg` (the GT is a real cut-out) |
| Browser tab | the gold tab icon (`src/app/icon.svg`) |

| Part | On light | On dark | All black |
|---|---|---|---|
| Bulb and base stripes | `#FFD21A` | `#FFD21A` | `#0A0A0A` |
| Lines between the base stripes | `#0A0A0A` | the ground shows | the paper shows |
| GT | `#0A0A0A` | `#0A0A0A` | cut out |
| Skyline and NVENTIONZ | `#0A0A0A` | `#FFFFFF` | `#0A0A0A` |

- Only the panel file has a ground of its own. All four keep the original viewBox, `0 0 1587 1170`
- The bulb's top and sides are soft on white; in black-and-white print use the all-black file
- Older one-colour files, kept: `gt-nventionz-logo-light.svg` (black on a white ground) and `gt-nventionz-logo-white.svg` (white)
- Minimum rendered height: 56 CSS pixels; the panel file at least 80 CSS pixels, as its margin is built in
- Clear space: keep at least 25% of the rendered logo height free on every side
- Preserve the 132:101 aspect ratio; do not crop, stretch, rotate, outline, or redraw the mark
- The supplied PNG is reference-only and must not be used in production
- Favicon exception: the tab icon (`src/app/icon.svg`, `favicon.ico`) is the outline of the logo's bulb, solid, without the GT, with the base simplified for small sizes, gold `#FFD21A` on `#0A0A0A`; the home-screen icon (`apple-icon.png`) is the full bulb, also gold
