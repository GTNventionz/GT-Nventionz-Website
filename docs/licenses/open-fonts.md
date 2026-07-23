# Open font provenance

## Decision

Godstime approved replacing the originally proposed Fontshare families on
2026-07-23 because Fontshare's current FFL did not clearly authorize
self-hosted webfont serving. The approved open-source pairing preserves the
intended roles: Bricolage Grotesque for expressive editorial display type and
Instrument Sans for precise, highly legible body and interface text.

Both production fonts are Latin variable WOFF2 files served locally. The
retrieved source files were optimized with fontTools 4.63.0 `varLib.instancer`:
unused width ranges were pinned to their default, and weight ranges were
restricted to the weights the interface renders. No glyphs were removed. The
application makes no browser-time request to Google Fonts or any other font
provider.

## Bricolage Grotesque

- Role: display and headings
- Upstream variable ranges: optical size 12–96, width 75%–100%, weight 200–800
- Local variable ranges: optical size 12–96 and weight 500–600; width is pinned
  to 100%
- Google Fonts CSS source:
  `https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,200..800&display=swap`
- WOFF2 source:
  `https://fonts.gstatic.com/s/bricolagegrotesque/v9/3y996as8bTXq_nANBjzKo3IeZx8z6up5L-iNGfyOPPs.woff2`
- Google Fonts family metadata:
  `https://raw.githubusercontent.com/google/fonts/main/ofl/bricolagegrotesque/METADATA.pb`
- Licence:
  `https://raw.githubusercontent.com/google/fonts/main/ofl/bricolagegrotesque/OFL.txt`
- Retrieved: 2026-07-23
- Local file: `public/fonts/bricolage-grotesque-latin-variable.woff2`
- Retrieved source SHA-256:
  `9fee080fcc2d2e0ea8c7ce2a58abaa8ba1f40c6e603643327cd5eb6f07db06a8`
- Local optimized SHA-256:
  `4875ba95159b7505ee6fe627c30275cfcb0215f0008038ca6b343acb30e844e6`

## Instrument Sans

- Role: body and interface
- Upstream variable ranges: width 75%–100%, weight 400–700
- Local variable range: weight 400–500; width is pinned to 100%
- Google Fonts CSS source:
  `https://fonts.googleapis.com/css2?family=Instrument+Sans:wdth,wght@75..100,400..700&display=swap`
- WOFF2 source:
  `https://fonts.gstatic.com/s/instrumentsans/v4/pxicypc9vsFDm051Uf6KVwgkfoSbT2lBgGygpg.woff2`
- Google Fonts family metadata:
  `https://raw.githubusercontent.com/google/fonts/main/ofl/instrumentsans/METADATA.pb`
- Licence:
  `https://raw.githubusercontent.com/google/fonts/main/ofl/instrumentsans/OFL.txt`
- Retrieved: 2026-07-23
- Local file: `public/fonts/instrument-sans-latin-variable.woff2`
- Retrieved source SHA-256:
  `19f8ec3200550a11859c7e52d7378354bf71bc6dd0441fdde79b9a660513f5e4`
- Local optimized SHA-256:
  `418bedee5b284c5dbf3f82b1d941ec62cbe10e374e127c20c9a53e5139a78ca1`

The verbatim family licence texts are committed alongside this record as
`bricolage-grotesque-OFL.txt` and `instrument-sans-OFL.txt`.
