# Curiosity in Motion · Technology Playground

The approved Curiosity Field becomes a continuous landing-to-technology prototype. The existing interaction lab is the comparison baseline. The extension lives at `/curiosity-in-motion/`.

| Phase | What the movement reveals | Where the forms settle and what follows |
| --- | --- | --- |
| Identity | The approved landing keeps the name, role, and recruiter links in its reading pocket. Guides respond to pushes and drags. | The same forms start gathering under the identity as the visitor scrolls. |
| Gathering | The guides move into a shared diagonal and clear the lower field. | Their rotation and separation open channels for the technology forms. |
| Discovery | The technology bodies rise through those channels in depth. The studio shifts from warm violet toward cool teal. | Guides move to the periphery and stay visible. The newcomers spread toward their own homes. |
| Playground | Distinct technology shapes become directly manipulable. Their names appear on hover, focus or touch. | Each body has a stable reading position. Future chapters can reuse the same technology IDs and mesh references. |

The approved weight, contact and rest solver continues in the extension. Holding, release and rest have separate behavior. A bounded sweep maintains each pointer-down offset during a hold and resolves contact repeatedly. Release carries a short window of measured pointer velocity. Project-related transitions remain outside this milestone.

## Edit and reproduce

Run `npm ci` and `npm run dev` from the repository root. Open `http://localhost:5173/curiosity-in-motion/`. The comparison route is `/interaction-lab/`. The extension is a development-only route.

- [technologies.ts](../curiosity-in-motion/technologies.ts) contains the parametric solid meshes, initial materials, contact sizes, mass and spin response. Vite regenerates the runtime meshes on reload. The HTML, CSS, JavaScript, Node.js and Express surfaces use the existing [local logo assets](../public/icons/skills/). React, MongoDB and Git derive their marks from editable geometry. The original guides still use the lab's Blender source and GLB.
- [scene.ts](../interaction-lab/scene.ts) holds the desktop and narrow staging poses, timed grouping, cooling lights, object IDs and the live Three.js groups. Future authored poses can resolve a group by its name or its `userData.technology` value and move that instance with the scene. The IDs also identify the corresponding HTML controls.
- [physics.ts](../interaction-lab/physics.ts) uses projected convex contact footprints. Depth is visual. Contact treats openings and fine details as solid and resolves within the same interaction plane. The drag step is bounded and checks contact repeatedly along the sweep. The spring brings released bodies back to their authored homes.
- [Profile source](../src/profile.ts) provides the user-reported skill levels. The playground groups HTML, CSS and JavaScript under Intermediate and the remaining five under Beginner. Git inherits the level from the grouped Git and GitHub entry.

The route supports hover and focus labels, keyboard nudges, touch taps and drags, and native scrolling through blank space. Reduced motion, short viewports and a WebGL failure use the existing still landing and a semantic technology list. Append `?inspect=1&gpu=1` in development for diagnostics. Ordinary visitors see the still composition and semantic identity during startup.

## Browser measurements

Windows Chrome with the Intel Iris Xe adapter via ANGLE and D3D11, at a 1440 × 900 CSS-pixel viewport. The before and after drag moved the same off-center point on the ivory guide along the same input path. Average error between the grabbed position and the scripted target went from 70.4 to 0.8 CSS px for the fast drag and from 34.1 to 0.8 CSS px for the slow drag. These figures describe the sampled unobstructed guide movements. Contacts can deliberately displace the held form.

| Test | Callback interval p95 | Highest callback interval | CPU submission p95 |
| --- | ---: | ---: | ---: |
| Landing and drag | 17.1 ms | 17.7 ms | 2.3 ms |
| Forward transition | 17.0 ms | 17.6 ms | 3.3 ms |
| Playground and repeated contact | 16.9 ms | 33.3 ms | 4.3 ms |
| Reverse transition | 16.8 ms | 17.3 ms | 3.7 ms |

GPU timer queries around the main scene render returned 8.68 ms at p95 across 305 samples. That measurement excludes the separate background mix pass and browser composition. CPU timing includes animation and contact calculation through render submission. These measurements describe one local run on the test adapter.

Cold first contentful paint was 496 ms from navigation and the first WebGL draw was submitted 1,555 ms after the entry module started. The largest startup callback gap was 417 ms in this run. Creating the generated environment map remained the main identifiable synchronous cost at 411 ms. Asset loading and calculation are staged across paints and the renderer precompiles scene shaders. The shader preparation interval was 359 ms of elapsed time including the paint yield. The previously observed 783 ms gap came from the earlier lab review and is a historical observation.

Chrome DevTools recordings at 1100 × 720 yielded 59.8 capture frames/s forward, 59.9 reverse, 59.5 before and 59.6 after for the fast drag, and 59.7 for sustained interaction. The MP4s use 60 FPS output and preserve the capture cadence with repeated frames when needed. Desktop screenshots cover every 10% of the scroll range. Mobile checkpoints use emulated 390 and 320 px widths. Chrome touch simulation verified dragging an object and scrolling from blank space. The direct link, reload, reversal after an abrupt scroll jump, resize, keyboard activation, reduced motion and context-loss fallback also passed.
