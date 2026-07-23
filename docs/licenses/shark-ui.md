# Shark UI source provenance

GT Nventionz vendors six MIT-licensed Shark UI source components. They were
retrieved from the official registry on 2026-07-23 and pinned against the
upstream `main` revision
`de39e6c4b35fe969e60f3d33b3787e18067f6bcd`.

Upstream project: [sharkui-inc/shark-ui](https://github.com/sharkui-inc/shark-ui)

Official registry template: `https://shark.vini.one/r/{name}.json`

The upstream project has no published releases. The Git revision above is the
source version for this import.

| Local source | Official registry source | Registry payload SHA-256 | Local adaptations |
| --- | --- | --- | --- |
| `src/components/ui/button.tsx` | https://shark.vini.one/r/button.json | `da250c7204318a8791d46485c5db84a468c0f36bb3d72993ed635236f7ac19d7` | Local import path, preserved registry loading and disabled states, and strengthened the token-backed 3px focus ring from reduced opacity to full opacity for required contrast. |
| `src/components/ui/spinner.tsx` | https://shark.vini.one/r/spinner.json | `097c9c04d7a12c9d230799af55e9062a8ddb9fc074270b1766294a1005d66f96` | None. The local source remains byte-identical to the registry file content. |
| `src/components/ui/dialog.tsx` | https://shark.vini.one/r/dialog.json | `fa8108478a737bdc0886c8bc51a4e415c34df2413037820a81ddc068d90d95d2` | Local import paths and renamed the internal `_useDialog` helper to `useInternalDialog` for the React Hooks lint contract. |
| `src/components/ui/scroll-area.tsx` | https://shark.vini.one/r/scroll-area.json | `92f25d9196517151cf482a5b43035e5d8e69af680bf9e50eb34c72ad459affd6` | None. The local source remains byte-identical to the registry file content. |
| `src/components/ui/sheet.tsx` | https://shark.vini.one/r/sheet.json | `199e09c6ac8bd8d9408c639332fe0f84a23642a1cf06b88ea3cf5797b052dc7a` | Local import paths, a 44 by 44 CSS-pixel close target, and open-state-gated portal content so the closed Sheet unmounts cleanly. |
| `src/components/ui/skip-nav.tsx` | https://shark.vini.one/r/skip-nav.json | `a14e6e7f33ab5df48762eb83b40f1c9141036bc9b3a6722d22ba8bcb89072927` | Converted the unnecessary client boundary to native server-rendered React while preserving the public API, `asChild` behaviour, target semantics, and focus treatment. |

Registry dependencies are retained locally:

- Button depends on Spinner.
- Dialog depends on Button and Scroll Area.
- Sheet depends on Button and Dialog.

No Shark UI runtime package is used. The vendored sources import only local
components and their declared React, Ark UI, Base UI, Lucide, and styling
dependencies.

## Retained licence

Official licence source:
https://github.com/sharkui-inc/shark-ui/blob/de39e6c4b35fe969e60f3d33b3787e18067f6bcd/LICENSE.md

Official licence SHA-256:
`943ff21ca162b8e9d85427a5efb3a3be6d3e9f6e149c7154b588edd168049b6b`

MIT License

Copyright (c) 2026 Vinicius Vicentini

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
