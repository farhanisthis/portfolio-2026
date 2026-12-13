# Asset manifest
| Asset | Strategy | Status |
|---|---|---|
| Sculptures, modular geometry, portals | Procedural Three.js | Planned |
| Studio lighting/HDRI | Procedural or licensed Poly Haven asset | Not acquired |
| Retro computer | Procedural first; Blender/GLB if needed | Planned |
| Laptop/phone | Simplified procedural or licensed model | Planned |
| Project screenshots | Capture real running apps or user supplies | Pending |
| Fonts/icons | Licensed libraries | Pending |
| Résumé PDF | User-approved content | Pending |
For every external asset record path, source URL, creator, license, attribution, file size, optimization and usage. Verify license before committing. No bulk downloads. Blender optional; inspect availability. Do not fabricate app screenshots.

## Prototype assets — 2 December 2026

| Asset | Source and creator | License | Path, size and use |
|---|---|---|---|
| Seven-ring sculpture, core and studio lights | Procedurally generated in the project | Project source | `src/Sculpture.tsx`. Extruded rings share geometry and materials. The 128px reflection environment is generated once per mount. No model or texture download. |
| Static sculpture | Drawn in project CSS | Project source | `src/styles.css`. Used on narrow or short viewports, for reduced motion, and when WebGL is unavailable. |
| Manrope Variable | [Manrope Project Authors](https://github.com/sharanda/manrope) via Fontsource | SIL OFL 1.1 | `@fontsource-variable/manrope`, Latin WOFF2 24,836 bytes. Used for the main typography. |
| JetBrains Mono Variable | [JetBrains Mono Project Authors](https://github.com/JetBrains/JetBrainsMono) via Fontsource | SIL OFL 1.1 | `@fontsource-variable/jetbrains-mono`, Latin WOFF2 40,404 bytes. Used for study labels and the inspector. |

Vite fingerprints the self-hosted WOFF2 subset assets. Font notices ship in `public/licenses/`. The prototype has no external image, model, project screenshot, or résumé assets.

## Revised prototype assets — 2 December 2026

The retro computer supersedes the seven-ring sculpture. `src/Workstation.tsx` builds the monitor, circuit board, and keyboard in Three.js and draws the display, traces and keys with local canvas textures. The screen messages come from `src/terminal.ts` and the static version uses the same messages. The hardware is a procedural illustration and the Python snippet is a generic example. No assets were downloaded.

## Integrated prototype — 2 December 2026

The six faceted panels in `src/FoldSurface.tsx` supersede the workstation. The path positions in `src/folds.ts` drive both the WebGL meshes and the HTML clipping. Manrope and JetBrains Mono remain self-hosted. No model, image or texture assets were downloaded.

The latest studies replace these panels with original indexed procedural meshes from `src/studyGeometry.ts`. Their beveled or rounded profiles and changing normals are computed in WebGL scene code. Reflections use an in-app studio environment generated from light panels. Reference imagery was used for direction only and is not included in the project.

The continuous prototype supersedes those three studies. `src/finGeometry.ts` generates 48 curved fins and two connected spines with persistent topology. `src/Sculpture.tsx` supplies procedural studio lighting and camera projection. No external asset is bundled. The six validation captures and an animated WebP recording are local review artifacts.

The entrance samples glyph pixels from the existing DOM typography and barycentric points from the existing mesh buffers. It adds no external art assets. The updated local review artifacts include the entrance, a continuous forward/reverse recording, and 11 browser screenshots taken every 10% of scroll.

## Historical ribbon geometry

`src/ribbonGeometry.ts` generates two indexed ribbon surfaces. The entrance samples their live triangles and the rendered HTML glyph layout. Lighting and reflection maps are generated locally. The recordings and screenshot sheets are local review artifacts.

## Living Water

`src/water/current.ts` generates the indexed primary current, two secondary flows and instanced droplets. The portfolio and lab share `src/water/optics.ts` for their procedural studio lighting and transmission. The portfolio samples its own mesh triangles and DOM glyphs for the entrance. Existing project captures and icon assets are reused.

## Project exhibition evidence

The three WebP files in public/projects are cropped browser captures of ClipMe, AttendEase and Spotify Clone. See PROJECT_AUDIT.md for origin and verification limits.

The current homepage uses the existing AttendEase capture and `public/projects/scribble-clone.webp`. The latter shows the guessing view of an actual two-player round captured from a local copy of [Scribble Clone](https://github.com/farhanisthis/scribble-clone/tree/103108d) with synthetic player names. The host drew on the canvas and the second browser received the strokes over Socket.IO.
# Technology icons

The skills lists use local SVG marks from [Devicon 2.18.0](https://github.com/devicons/devicon/tree/v2.18.0). The accompanying MIT license is stored in `public/icons/skills/LICENSE-devicon.txt`. The portfolio uses its own simple symbols for SQL, REST APIs, JWT, deployment and hosting, WebSockets and data science. HTML text provides each skill name.
