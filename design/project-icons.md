# Project Icons — kud.io Theme Specification

This document defines the unified flat-SVG icon grammar used across the `kud.io` catalogue (`/projects` and the launcher) so new projects can be generated in the exact same style.

## Two-layer rule: catalogue vs real logo

1. **Apps & products (`public/apps/<slug>.png`)** keep their own distinct app icon everywhere (on `/projects`, in the launcher, on dedicated pages, and in stores).
2. **Developer tools, libraries, CLIs, MCPs, VS Code & Raycast extensions — catalogue surfaces (`/projects` and the site launcher)** use `kud.io`'s unified flat-SVG marks (`public/icons/<slug>.svg` + `SHARED_ICONS` in `lib/icons.ts`, resolved via `getIcons()`), so the tools catalogue reads as one calm, cohesive workshop collection.
3. **Developer tools, libraries, CLIs, MCPs, VS Code & Raycast extensions — dedicated surfaces (`/projects/<slug>`, `/projects/<slug>/docs`, OpenGraph share cards, GitHub repositories, and extension stores)** keep each project's **real logo** (`assets/icon.*` / `images/icon.png` / Raycast store icon synced into `content/projects/icons.json`, resolved via `getRealIcons()`). Only projects with no repo logo of their own fall back to the catalogue SVG.

## Visual grammar ("Tutti / Atelier")

Modelled on `tutti`'s restrained silhouette and `kud.io`'s midnight blueprint palette:

| Token | Value | Role |
| --- | --- | --- |
| Canvas | `viewBox="0 0 512 512"` | Square 1:1 SVG, full-bleed ground (clipped into the site's squircle) |
| Ground (`BG`) | `#141522` | Full-bleed `<rect width="512" height="512" fill="#141522"/>` — required first element so `svgHasTile()` detects full-bleed tiling |
| Primary mark (`FG`) | `#f2ede4` | Warm bone/cream geometric silhouette |
| Accent (`ACC`) | `#e09a63` | Single restrained copper/amber highlight (one focal dot, bar, or shape per icon) |
| Cutouts | `#141522` | Negative-space punches matching `BG` |

## Geometry & craft rules

- **100 % flat 2D vector:** no gradients, no drop shadows, no 3D bevels, no textures, no filters.
- **2 to 5 primitives:** circles, rounded rectangles (`rx="28"`–`68"`), clean arcs, or simple paths with `stroke-linecap="round"` and `stroke-linejoin="round"`.
- **Safe margin (~22 %):** keep artwork inside roughly `112..400` on the `512×512` grid so marks breathe inside 48 px list tiles and 64 px detail tiles.
- **Stroke weight:** `22`–`38` px in the `512` coordinate space so strokes stay crisp down to 20–48 px.
- **Iconic, never literal clipart:** represent the tool's core gesture or silhouette (a parabolic hop arc for `foxhop`, a clean drop for `shui`, stacked pills + dot for `jira`, a toggle pill for `harness-fme`, a maple silhouette + copper stem for `november`), never busy illustrations or text labels.
- **Lightweight:** target 300–600 bytes per minified single-line SVG.

## Adding an icon for a new project

1. If the project belongs to an existing family (e.g. `foo-cli`, `mcp-foo`), map its slug to the family's `/icons/foo.svg` in `SHARED_ICONS` (`lib/icons.ts`).
2. Otherwise, create `public/icons/<slug>.svg` starting with:
   ```xml
   <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#141522"/>...</svg>
   ```
3. Run `node --test lib/icons.test.ts` to confirm every `SHARED_ICONS` entry and every local icon in `public/icons/` resolves as a valid full-bleed tiled SVG.
4. Keep the project's own real logo untouched in its GitHub repository (`assets/icon.*`) or `public/apps/<slug>.png` for dedicated pages.
