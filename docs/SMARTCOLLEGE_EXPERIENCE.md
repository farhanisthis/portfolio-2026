# Curiosity in Motion · The Connected World

The recruiter-first follow-up replaces the sign-in image in the exhibit with an authenticated dashboard and selectable feature captures. See [local verification and limits](PROJECT_AUDIT.md#full-stack-local-follow-up) and [the recruiter review](RECRUITER_FIRST.md). The Phase 4 notes below describe the earlier checkpoint.

Phase 4 extends the development-only Curiosity in Motion route through SmartCollege. ClipMe remains a complete stop. The review feedback on its typography, screenshot prominence and transfer bridge is reserved for the unified art pass.

| Beat | Narrative and information | Physical reveal, hold and continuation |
| --- | --- | --- |
| Departure | ClipMe has shown how information moves between devices. SmartCollege addresses the different problem of finding related information. | The devices tip back into depth. The original bridge pieces leave their supports and move through the open space. The shared technology objects follow into the next composition. |
| Dispersal | Timetable, attendance, subjects and notifications are separate academic concerns. | A cut, folded sheet gives each category its own position and a semantic HTML name. The angled sheets hold their own lanes as the atmosphere turns forest teal. |
| Organization | SmartCollege groups the academic concerns in one application. | The original guides turn into joints along four connecting paths. Each folded sheet moves into a corresponding branch, which connects to the central reading space. The branches remain legible in reverse. |
| Reveal and exploration | Each category leads to a concise account of its repository evidence. | The central opening is uncovered by the same scroll coordinate that seats the branches. Visitors can select a branch by keyboard, touch or pointer, inspect the supporting evidence at full size, and expand the technical overview. |

The exhibit is a conceptual model of information architecture. Individual source and runtime claims are documented in the project audit.

## Reproduce and edit

Start Vite with `npm run dev` and open the [local preview](http://localhost:5173/curiosity-in-motion/). The Work navigator links directly to [ClipMe](http://localhost:5173/curiosity-in-motion/#clipme) and [SmartCollege](http://localhost:5173/curiosity-in-motion/#smartcollege). Phase 3 is reproducible at `checkpoint/curiosity-phase-3`.

- [Folded branches and paths](../curiosity-in-motion/college-scene.ts) contains the procedural geometry and motion. [Shared layout](../curiosity-in-motion/college-layout.ts) defines the narrow and wide positions, the selected-branch text and the evidence links. The persistent [field renderer](../interaction-lab/scene.ts) gives the previous guide and technology objects their SmartCollege positions.
- [Project evidence](PROJECT_AUDIT.md#smartcollege-exhibition) describes the pinned revision and local capture. The sign-in preview preserves the original dimensions and links to the full file. Branch controls link to the relevant feature source as the signed-in dashboard remains unverified.
- The plain document retains both project sections, evidence links and the SmartCollege branch selection when motion is reduced or WebGL is unavailable.

To reproduce the sign-in capture, check out the audited SmartCollege revision in a temporary directory. From its `client` folder run `npm ci --ignore-scripts`. Set `VITE_API_URL` to `http://127.0.0.1:5189` and run `npm run dev -- --host 127.0.0.1 --port 5189 --strictPort`. Capture `/login` at 780 × 620 with other origins blocked. The public login renders without credentials.

## Performance and validation notes

This pass keeps the generated studio lighting. The new branch scene and its shaders load as the visitor approaches ClipMe, giving them preparation time before SmartCollege begins. The contact solver skips its diagnostic overlap sweep in the intermediate drag substeps and skips contact resolution after the interactive bodies have disengaged. The final overlap pass during interaction and the direct-drag contact response are retained.

The 1200 × 750 browser captures use a 60 FPS MP4 timeline. Chrome delivered 59.6–59.8 frames/s over intervals under 100 ms in the three scroll recordings. Whole-clip averages were 47.7 frames/s for the full sequence, 40.2 for the project handoff and 54.0 in reverse. The branch-control clip captured 19 frames across 5.65 seconds, mostly when something changed on screen. The encoder repeats frames for the reading holds.

Measured in Chrome on Windows at 1440 × 900 using Intel Iris Xe and ANGLE/D3D11.

| Browser exercise | Callback interval p95 | Largest callback gap | CPU update and submission p95 |
| --- | ---: | ---: | ---: |
| Landing drag | 16.8 ms | 16.8 ms | 3.8 ms |
| Landing into playground | 16.8 ms | 33.3 ms | 5.8 ms |
| Repeated playground collisions | 16.8 ms | 66.7 ms | 5.4 ms |
| Playground through ClipMe | 16.7 ms | 83.2 ms | 5.2 ms |
| ClipMe through SmartCollege | 16.8 ms | 16.8 ms | 2.9 ms |
| Branch selection | 16.7 ms | 50.1 ms | 2.7 ms |
| Full reverse scroll | 16.8 ms | 16.9 ms | 4.7 ms |

The main scene GPU timer measured 7.15 ms at p95 over 439 samples, excluding the backdrop pass and browser composition. The matched unobstructed fast drag averaged 0.62 CSS px of tracking error. One cold run measured 680 ms to first contentful paint, a 483 ms callback gap and 2.26 seconds from module start to first WebGL submission. That run spent 473 ms generating the environment and 633 ms across the shader preparation stage including its paint yield.

The measured peaks during collisions and the earlier ClipMe transition remain above the Phase 3 observations. The solver work was reduced, while the browser test did not isolate the cause of each slow callback. The SmartCollege sequence and reverse scroll passed. Keyboard branch selection, ClipMe replay, Work deep links, reload, resize, reduced motion, WebGL context loss and emulated touch at 320 and 390 px were also checked. Physical devices and other browser engines remain untested.
