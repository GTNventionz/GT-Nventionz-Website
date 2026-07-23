# Magic UI source provenance

GT Nventionz vendors and locally owns five Magic UI source components. They
were retrieved from the official registry on 2026-07-23 and pinned against
the upstream `main` revision
`8e5e9eb7c2a7e7ac1440f413b847d7ddb9c67e0a`.

Upstream project: [magicuidesign/magicui](https://github.com/magicuidesign/magicui)

The upstream project has no published releases. The Git revision above is the
source version for this import.

| Local source | Official registry source | Registry payload SHA-256 | Local adaptations |
| --- | --- | --- | --- |
| `src/components/magicui/animated-beam.tsx` | https://magicui.design/r/animated-beam.json | `4b68e61eb2cfa71bbf4bff6ea50665be6e04dd9168f40b86de13a406eb49fcef` | Native finite CSS/SVG pass, token colours, straight process geometry, decorative semantics, and deterministic observer cleanup. |
| `src/components/magicui/border-beam.tsx` | https://magicui.design/r/border-beam.json | `c45b9a0dc7ccae7b44b06e378faf6b19fb6ebdf747c6d746d15af01688e6d6f6` | Native finite CSS pass, token colours, restrained square boundary path, and decorative semantics. |
| `src/components/magicui/interactive-grid-pattern.tsx` | https://magicui.design/r/interactive-grid-pattern.json | `160c6432c904e4d1f4213781ff4b152b7a9658408853366f9e81514300239a9c` | Replaced the per-cell React array and Motion values with two SVG patterns, bounded alpha, direct passive rAF-coalesced pointer input, inactivity reset, and cleanup. |
| `src/components/magicui/text-animate.tsx` | https://magicui.design/r/text-animate.json | `83f627dc4aa3e1333cc2ebd054f6bebc3628d9c58827d3e47dee5d07c6f112c1` | Native finite CSS pass, additive aria-hidden overlay, and stable semantic text owned by the wrapper. |
| `src/components/magicui/text-reveal.tsx` | https://magicui.design/r/text-reveal.json | `5fbc83e19ee405d2b3fde4d5d6edd49593946754be2a6265e4c1cdbbea3e4ed1` | Passive scroll input with one coalesced native frame, direct decorative-word updates, no added scroll height or clipping, theme tokens, and a stable full-contrast base. |

No Magic UI runtime package is used. The source files import only local
components and React. The decorative source modules are loaded only after
their owning wrapper has resolved the required capability gates.

## Retained licence

MIT License

Copyright (c) Magic UI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
