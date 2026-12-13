# Portfolio 2026
An immersive, scroll-driven personal portfolio for Farhan Ali, seeking his first developer role. The foundation and all six chapters are reviewable on the private develop branch.

## Start
Extract into a new empty project folder, open it in Codex, and submit CODEX_START_PROMPT.md. Preserve these files. Proposed remote: github.com/farhanisthis/portfolio-2026 (private initially; confirm availability). Existing PORTFOLIO repository is off limits.
After scaffolding, expected commands: `npm install`, `npm run dev`, `npm run build`. Codex must document actual commands and versions. Local preview target: http://localhost:5173. Keep a dedicated terminal running; HMR updates most changes.
See docs/ for specifications and milestone gates.

For the current material review, open the [Living Water laboratory](http://localhost:5173/water-lab) on the development server. Select a study, scroll or scrub through its motion, and switch the lighting and camera angles. See the [water study notes](docs/LIVING_WATER.md).

## Run the portfolio

Use Node.js 24.21.0 and npm 12.2.0 to match the tested setup.

```sh
npm ci
npm run dev
npm run typecheck
npm run build
```

The development server prints [http://localhost:5173/](http://localhost:5173/) and uses HMR. The review build lives on `develop`. The entry sequence converges into the name and the opening current at 0% scroll. Scroll forward to follow Living Water through the learning path, approach, projects, skills and contact. Reverse scrolling retraces the same composition states. A fresh chapter link opens its destination directly. Reloading starts at 0% and replays the entrance when motion is enabled. The final chapter links to the printable résumé draft. See [the progress log](docs/PROGRESS.md) for checks and limitations.

## Development-only lab

The [main portfolio](http://localhost:5176/) plays the cinematic entrance on the first visit. Click or tap anywhere during the entrance, or press Escape or Tab, to skip it. Use [Replay entrance](http://localhost:5176/?replay=1) to watch it again.

Open [Entrance motion review](http://localhost:5176/entrance-motion/) to inspect the revised entrance with phase playback, timeline scrubbing, frame stepping and physics controls. See the [entrance review notes](docs/PORTFOLIO_REDESIGN.md#physics-entrance-review).

Open [Curiosity in Motion](http://localhost:5173/curiosity-in-motion/) to follow the recruiter-first review. The Work menu offers direct access to capabilities, ClipMe, SmartCollege and independently built frontend work. The [SmartCollege exhibit](http://localhost:5173/curiosity-in-motion/#smartcollege) shows the actual application running with synthetic records. See [the recruiter experience audit](docs/RECRUITER_FIRST.md).

Open the [original sculpture motion review](http://localhost:5173/original-sculptures/) to compare Spur, Fold and Interlock under fixed studio lights. See the [geometry, optics and feasibility notes](docs/ORIGINAL_SCULPTURES.md).

Open the [static reference-fidelity benchmark](http://localhost:5173/reference-benchmark/) to compare the dark base, coloured rims, optical studio and neutral clay on the same contour. See [the benchmark notes](docs/REFERENCE_FIDELITY.md).

Open the [Blender master candidates](http://localhost:5173/sculpture-candidates/) to inspect Mantle, Crest and Tandem and scrub their isolated deformation studies. See the [candidate construction notes](docs/SCULPTURE_CANDIDATES.md).

Open the [Peel master sculpture review](http://localhost:5173/sculpture-review/) to inspect the same mesh in clay, optical, wireframe and normal modes. The [audit and asset notes](docs/MASTER_SCULPTURE.md) document its construction and approval gate.

The [reference-driven portfolio prototype](http://localhost:5173/prototype/) is a separate review route. See the [reference analysis and storyboard](docs/REFERENCE_REDESIGN.md).

Open [Creative Motion Lab](http://localhost:5173/lab) with the Vite dev server running. The four studies use the same identity, three problem-solving steps, and audited ClipMe screenshot for comparison. Use the playback controls or choose a phase to compare the reading holds. See [the choreography and references](docs/CREATIVE_MOTION_LAB.md).
