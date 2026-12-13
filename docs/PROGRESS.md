# Progress
Initial state: documentation prepared; no application code, repository creation, local server, asset acquisition, source audit or testing completed by this kit.
Current milestone: continuous sculpture review on develop. Final art and production validation are pending.
Update after each milestone: implemented work, changed files, preview URL/process status, tests and evidence, performance, blockers, commit/push status, next review.

## 2 December 2026 — Foundation and motion prototype

- Created private `farhanisthis/portfolio-2026`. The supplied specifications were committed before scaffolding. `main` contains the foundation, and `develop` is the review branch.
- Implemented the semantic chapters in `src/App.tsx`, procedural geometry and lighting in `src/Sculpture.tsx`, and a single reversible GSAP track in `src/motion.ts`. `src/styles.css` includes static sculptures for small screens, reduced motion, and WebGL failure. The development-only inspector reports scene, scroll, camera, yaw, FPS and pixel ratio.
- Windows environment used Node.js 24.21.0, npm 12.2.0, Git 2.55.0.windows.5, and GitHub CLI 2.103.3. Dependencies include Vite 8.4.1, TypeScript 6.0.3, React 19.2.9, Three.js 0.187.0, React Three Fiber 9.8.2, Drei 10.7.9, and GSAP 3.15.1. Blender was absent from PATH and the standard install location checked. The sculpture uses procedural geometry.
- Installed with `npm install` and committed the lockfile. Repeat installs use `npm ci`. Verified the detached `npm run dev` server on localhost port 5173 and confirmed an HTTP 200 response. Ran `npm run typecheck`, `npm run build`, and a local production preview. Inspector strings were absent from the generated production assets.
- Inspected the Chromium preview at 1440 × 900. Verified the depth pose, dark vertical assembly, light separated pose, native forward and reverse scroll, and chapter navigation. Returning to the top restored the arrival scene and light theme. Keyboard Tab reached the skip link, and Enter focused the introduction. A fresh production link to `#approach` landed below the sticky header.
- Inspected the 390 × 844 mobile-width layout during browser resize, with no horizontal overflow. Tested reduced motion in Chromium emulation and triggered context loss with `WEBGL_lose_context` on the local production page. Both conditions displayed the static fallback. Physical mobile touch, slow-network behavior, other browser engines, and comprehensive accessibility checks remain unverified.
- Chromium logged a `THREE.Clock` deprecation from React Three Fiber. Vite reports a roughly 980 kB minified lazy WebGL chunk (265 kB gzip). The inspector gives a live sample. No final FPS or Core Web Vitals targets were validated.
- Reviewed six project repositories read-only. See [the audit](PROJECT_AUDIT.md) for source evidence and verification limits. No project assets are used in the motion prototype.
- Review gate. Please review the three motion studies, the light/dark transition, and the static layout before approving phase 2.

## 2 December 2026 — Story-driven motion revision

- Replaced the rings with a procedural retro computer. Scrolling boots a labeled Python example, assembles the computer as the display changes to the 2021–2024 timeline, opens the computer to expose its circuit board while the display gives Farhan’s three problem-solving steps, and reassembles the machine.
- Verified the display states, open and reassembled poses, reverse playback, chapter link focus, and keyboard skip navigation in the Chromium preview. Inspected the narrow live layout at 718px and the static layout at 390px with no horizontal overflow. Emulated reduced motion and forced a WebGL context loss, both of which restored the static workstation.
- Type checking and the production build passed. Vite still reports its size warning for the lazy WebGL chunk. The prototype remains on `develop` for visual approval.

## 2 December 2026 — Integrated geometry prototype

- Superseded the literal workstation with six reusable folded surfaces. Top and bottom geometry separate to expose the name and introduction. The surfaces re-hinge into a rail and three timeline landings. Dates follow their projected positions during travel, and the moving ledges set the clipping edge for each HTML description.
- Updated the agent instructions, vision, design system, storyboard, animation specification and acceptance criteria. The animation review table records the information, rationale, attachment, reading hold and continuation for the two movements.
- Inspected the live Chromium preview at 1280 × 720, checked the narrow animated layout at 718 × 678 and the static layout at 390 × 844. Observed the opening, settled identity and learning path. Page Down and Page Up advanced and restored scroll normally. At 38%, 64% and 80%, the captured gallery images and HTML clipping values matched in both directions.
- Verified the keyboard journey link focuses the destination heading, direct opening of the journey anchor reaches its reading stop, and reduced motion or forced WebGL loss shows the text in ordinary document flow. No horizontal overflow in the checked sizes. Comprehensive assistive technology, physical mobile and cross-browser tests remain pending.
- Type checking and build passed. The inspector is absent from the production assets. Vite continues to warn about the size of the lazy WebGL chunk, and React Three Fiber emits its existing `THREE.Clock` deprecation. Stale workstation hot-update errors made the previous Vite process unresponsive during the replacement. Restarted Vite on the same localhost URL and verified the current preview.
- Stopped at the integrated prototype for visual approval before further chapters.

## 2 December 2026 — Lighter geometric framing

- Narrowed and softened the folds, opened more of the first view, and reduced the weight of the timeline rails. The same panels still physically reveal the introduction and carry the dates into place.
- In Chromium, visually inspected the opening, settled introduction and timeline at 1280 × 720. Captured gallery images and state matched at 38% and 80% scroll in both directions. The 390px static layout retained all three milestones without horizontal overflow. Build and type checks passed.

## 2 December 2026 — Full-viewport sculptural studies

- Replaced the framed stage with a full-viewport perspective scene. A is a continuous titanium ribbon, B is a set of six deforming bronze layers, and C is a pair of computationally pleated ceramic membranes. All three recompute surface vertices and normals with scroll. The foreground canvas physically occludes the shared introductory typography. Existing journey copy remains the destination.
- The lower-right development selector switches studies and starts each at its initial pose. The default is A. No later chapters were added. See the [animation review table](ANIMATION_SPEC.md#full-viewport-material-and-motion-studies) for the reveal rationale and reference links.
- In Chromium, inspected the opening and reading holds of all three at 1280 × 720. Captures matched in both directions at 30%, 55% and 88% progress for every study. Checked a narrow 718px hold, the 390px static layout, keyboard access to the existing journey, emulated reduced motion, and forced WebGL loss. A React Three Fiber clock deprecation remains. There are no performance benchmark results.
- Typecheck and production build passed. The selector is excluded from the production assets. Vite reports its size warning for the lazy WebGL chunk. The existing localhost preview remains on port 5173, waiting for visual approval.

## 2 December 2026 — Continuous introduction-to-journey transformation

- Replaced the previous static handoff with one persistent canvas and scroll coordinate. Forty-eight connected curved fins open the introduction and deform into three gold-marked bends. The same projected spine coordinates position the 2021, 2023 and 2024 descriptions, and the final structure stays on screen.
- At 1280 × 720 in Chromium, captured and inspected the six requested checkpoints. Browser-rendered frames matched pixel for pixel at 0%, 20%, 40%, 60%, 80% and 100% in both directions. Recorded both passes with 101 actual browser frames and exported a local animated WebP. Fixed text intersections in both reading holds before capturing.
- Verified native keyboard traversal from the introduction link to the journey link and focus on the destination heading. Verified the direct journey URL, 718px animated view, 390px fallback without horizontal overflow, reduced motion and forced context loss. Typecheck and build passed. Vite still reports the lazy WebGL chunk size warning.
- Left the preview running on port 5173 and stopped at the visual approval gate.

## 2 December 2026 — Convergence entrance and continuous review

- Implemented a single GPU point cloud that resolves into sampled HTML lettering and the same 48 fins. The renderer waits for generated geometry, the reflection environment, required fonts, shader preparation and an actual rendered frame before exposing the entrance. The 1.8-second time is choreography after readiness. A watchdog only provides a failure exit.
- Kept the intro and journey in the same canvas. Refined fin thickness and curvature, opened the three local milestone bays, increased the mid-journey camera push and warmed the stage continuously as the path unfolds.
- Recorded the cache-disabled hard refresh and full forward/reverse movement in Chromium. Reviewed 0% through 100% at 10% intervals. Matching settled frames were identical in both directions. Cached reload preserved the desktop 74% position. The phone-width static reload restored within 3 CSS pixels.
- Verified direct chapter links, 390px mobile-width fallback, emulated reduced motion, blocked scene download and forced WebGL context loss. Under a 5 Mbps down/145 ms latency profile with a 4× CPU throttle, the production preview reached the introduction in about 5.2 s in one observed run. Verified a 2350 × 1485 WebGL drawing buffer without context loss. No physically slower GPU or mobile device was benchmarked.
- Build and type checks passed. The existing Vite size warning remains. The implementation is scoped to the introduction and learning path, with further chapters pending visual approval.

## 2 December 2026 — Zero-scroll introduction and spatial passage

- Preserved the particle entrance and connected fin system. The entrance now finishes at 0% native scroll. The perspective camera moves through the original aperture plane while the centered introduction recedes. The path unfolds farther into depth, with a continuous shift to ivory and three individually opened milestone bays.
- Recorded a single cache-disabled browser session from the automatic entrance through the complete forward and reverse scroll. The 1280 × 720 MP4 is 15.47 seconds long and decodes successfully. Browser captures matched in both directions at the settled starting and ending states and five intermediate positions.
- Verified the restored 69.5% desktop position, keyboard focus on the journey heading, both narrow reading holds, 390px static layout, and reduced-motion fallback. The live browser was left at the settled 0% introduction. Typecheck and build passed. The existing Vite size warning remains. No later chapters were started.

## Continuous ribbon art-direction review

- Checkpointed the preceding implementation and replaced the repeated fins and rails with two variable-width surfaces. The layers frame the introduction, turn through the existing camera passage and locally open three reading recesses in the ivory journey.
- Recorded a separate cache-disabled cold navigation from a blank dark page and the complete entrance-to-journey sequence with reverse scrolling. The first frame review exposed a brief gap as the particle lettering handed off to React. The corrected capture preserves the lettering through that handoff. Verified the raw frames and decoded both exported recordings.
- Compared 21 desktop states at 10% intervals across both directions. Scroll offsets, visible state and projected content bounds matched at repeated positions. Captured review screenshots at 0%, 20%, 40%, 60%, 80% and 100%. Also checked the 718 px animated layout, 390 px semantic layout, cached reload, direct chapter navigation, keyboard focus, reduced motion, WebGL context loss, and a mid-journey reload without a hash.
- Combined network and CPU throttling exceeded the browser test deadline. The page reached its readable animated state after lifting the throttle. Physical mobile devices and independent GPU throttling were not tested. The Vite build retains its large WebGL chunk warning.
- Later chapters remain at the visual approval gate.

## Full portfolio foundation and journey extension

- The user provisionally approved the technical baseline at abcca0e. The browser showed the added 2025 and 2026 milestones and the approach facets at their direct anchors. Page Up and Page Down moved between the compositions. Preview remained on port 5173. Typecheck and production build passed.
- Increased the initial density and contrast of the GPU particles without changing the timing, sampled destinations, or readiness fallback. Review the cold entrance again during the unified pass.

## Project exhibition

- Added an articulated exhibition panel and six keyboard-selectable project entries. Source observations and reported personal context remain distinct. Captured the local ClipMe frontend at its audited revision and the public landing views of AttendEase and Spotify Clone.
- Chromium displayed the work anchor and the selected AttendEase screenshot. Arrow Down selected the next project and moved visible focus with the selected tab. No public portfolio deployment was made.

## Skills, next chapter and résumé

- Grouped self-assessed skills into three visible learning levels. Added the first-role and longer-term aspirations from the approved narrative, direct LinkedIn and GitHub links, and a printable résumé draft. The LinkedIn URL is linked from the owner’s public GitHub social account and also appears in ClipMe source. Email remains pending confirmation.
- Inspected browser renders of all chapter reading states and the résumé. On the production build, checked reversible scroll coordinates, keyboard project selection, destination heading focus, résumé screen and print controls, 390 px touch emulation, reduced motion and unavailable WebGL. No uncaught errors were observed by the browser test.

## Unified review build

- Connected the later chapter forms through common edge alignments, surfaces and the same reversible native-scroll phase. Kept the opening typography and dark-to-ivory transition. Increased the clearance in the journey passage and softened highlights on the path. Kept the project index visible while reviewing a long exhibit and put source links above the screenshots.
- Added a lightweight preview of the same seeded scatter before the GPU is ready. The GPU still drives the formation into the sampled glyphs and sculpture. The cache-disabled software-rendered capture showed scattered points before the final introduction, but sparse screencast frames did not verify a smooth handoff on this setup.
- Compared desktop forward and reverse states at 20% intervals, inspected the settled screenshots and five neighboring chapter handoffs, and verified a hashless reload below the project exhibition restored exactly in the Chromium check. Build and type checks passed.
- The 4× CPU and 5 Mbps / 145 ms software-rendered cold run was slow and a repeat timed out. The large lazy WebGL bundle warning persists. Final GPU, physical mobile and cross-browser measurements remain pending before public deployment.
- The artistic issues requested by the user remain tracked in TASKS.md. The private preview contains a complete review build and the résumé is still marked as a draft.

## Continuous desktop sculpture review

- Preserved the prior review build with checkpoint/pre-continuous-choreography before writing the chapter-by-chapter choreography. Extended the existing React Three Fiber scene with six fixed segments per layer and one scroll coordinate. The same mesh pieces expose all five learning milestones, disassemble and rejoin for the approach, unfold for all six projects, organize the skill groups and open around contact.
- Inspected desktop renders for the early and late journey, knot, separated and reconnecting states, six projects, skill network and contact. Also inspected the 718 px layouts for the later journey, work, skills and contact. A 390 px touch viewport retained the complete chronology and project selection without horizontal overflow in the HTML fallback.
- Matched 14 sampled forward and reverse states with one persistent canvas. Verified keyboard project selection, direct work and contact navigation, keyboard destination focus, restoration after both hashless and anchored reloads, reduced motion and simulated WebGL loss. Typecheck and build passed. Vite continues to warn about the lazy WebGL bundle size. Physical devices and cross-browser production readiness remain open.
- Captured a cache-disabled Chromium session from a dark page before navigation, through contact and back to the introduction, then decoded the exported MP4. The localhost HMR server remained available. Final visual approval and public deployment remain pending.

## Unified art review

- Refined the entrance, terrain-like reading bays, spatial knot, exhibition and branching skill network. The final pullback reveals a rising open canopy around the existing contact actions. ClipMe uses an enlarged authentic capture and SmartCollege uses source-backed typography.
- Replaced the scene's broad environment loader with a locally generated Three.js reflection map and removed the unused Drei dependency. The lazy WebGL chunk fell from 994.17 kB minified and 270.26 kB gzip to about 939.47 kB and 251.48 kB. Vite's warning remains active. In a cache-disabled local production run, Chromium reached the animated reading state in 3.5 seconds with default settings and in 9.7 seconds with 4× CPU and a 5 Mbps, 145 ms network profile. These are individual observations.
- Chromium matched 14 forward and reverse checkpoints and passed direct navigation, keyboard selection, reload restoration, reduced motion and simulated WebGL loss. Inspected 1280 px and 718 px renders. The 390 px emulated viewport uses the semantic fallback. Firefox 159 and Edge 158 exercised animated work, keyboard selection and contact. Physical devices and Safari were unavailable.
- Captured the complete cache-disabled entrance, forward sequence through contact, and reverse return. Final artistic approval and public deployment remain pending.

## Creative Motion Lab validation

- Preserved 045174b as checkpoint/pre-motion-lab. The lab is an independent Vite dev entry, with four procedural studies, five deterministic reading holds, an adjustable camera and two lighting environments. The portfolio source and public assets are unchanged. Build and type checking passed and production emits the same portfolio JS asset hashes. The build excludes the lab.
- Inspected all 20 settled scenes in Chromium and the 390 px emulated project view. Exercised replay, scrubbing, keyboard orbit, reset, both lighting modes, query-string study selection, and the WebGL-unavailable fallback. Edge 158 and Firefox 159 returned all four studies to pixel-identical starting views after scrubbing. No console errors were observed in those two browser checks.
- Each study averaged 16.7 ms between requestAnimationFrame callbacks in a 32-sample scrub in this headless Chromium setup. This measures the observed browser callback cadence. It does not establish GPU frame time or physical-device performance. Safari and physical devices were unavailable.
- Recorded all four studies in separate Chromium captures. The experiments remain isolated pending explicit selection and approval.

## Study E · Living Geometry

- Built the fifth study in the same dev-only lab. One solid backbone connects the opening, learning path, problem-solving recesses and ClipMe display. The other surfaces release and deposit their corresponding particles. The identity points sample the loaded font and resolve into HTML.
- Ran three visual review rounds in the existing Chrome ChatGPT conversation. The revisions made the opening asymmetric, built a connected five-date chronology, cleared the late milestone copy in both desktop and narrow layouts, and put the sculpture beneath the ClipMe capture. The third critique found no remaining blocker in the supplied stills. The owner retains approval of the motion and integration.
- Chromium matched 21 forward and reverse frames in each lighting theme. Verified phase selection, keyboard camera orbit and reset, 390 px rendering, reduced motion and a simulated WebGL failure. Recorded the complete ivory sequence and the dark sequence with a reverse scrub. The local A/B/E measurements are in CREATIVE_MOTION_LAB.md. Safari and physical devices remain pending.
- The production build passes and emits the same portfolio asset hashes as 47ca21c. The existing lazy WebGL bundle warning remains. Study E is available for local visual review.

## 3 December 2026 · Flow after the learning path

- The portfolio's two surfaces keep one ordered centerline and cross-section through the later chapters. The path settles under the three problem-solving steps, flattens beneath project evidence, forks around the skill groups and rises around the contact area. The dark and ivory rooms retain the same satin material. Study E carries its post-chronology particles along a sampled solid backbone.
- Chromium returned to matching chapter, project and canvas state at 21 forward and reverse stops including every 20% scroll position. Nineteen full-page screenshot pairs matched pixel for pixel. The two remaining pairs differed within the Netflix evidence lettering. The sculpture matched outside that area. Inspected the 718 px animated reading areas and checked keyboard project selection, reload restoration, the 390 px touch layout, reduced motion and simulated WebGL loss.
- Study E matched all seven post-chronology forward and reverse screenshot pairs at both 1280 px and 390 px. Type checking and the production build passed. The existing WebGL bundle size warning persists.

## Project frame, skills icons and finale

- Project evidence and the projected 3D frame share a scroll value. The frame opens around the existing screenshots and around source excerpts for projects without a capture. The closing sculpture now surrounds the contact copy with an open center and a distinct résumé action.
- All 22 skill entries have icons and visible names. Chromium decoded the logo assets, observed icons travelling during the transition and verified that all 22 settle into their groups. Checked forward and reverse scroll, project keyboard selection, restored scroll, the 718 px animated layout, the 390 px touch fallback, reduced motion and simulated context loss. The production build passed with the existing lazy WebGL size warning.

## Project frame refinement

- The 3D frame uses a uniform pixel-size edge and rounded corners in the camera plane. The visible opening and the image mask share the same scroll value. Each project screenshot keeps its native aspect ratio. Source excerpts sit inside the same frame when a project has no image.
- Inspected Chromium renders of the settled frame and intermediate scroll positions, checked forward and reverse navigation and project selection, and inspected the 718 px animated exhibit. The production build passed.

## Living Water laboratory

- Built six independent studies at `/water-lab` with dark and ivory lighting, front and oblique cameras, close-up inspection, native scroll, reverse playback and slow-motion controls.
- Inspected the six browser-rendered studies, their impact and spreading poses, and the narrow touch layout. Chromium matched 36 forward and reverse screenshot pairs and passed reduced-motion and context-loss checks. The production build passed. Timing, research and the remaining limitations are in [Living Water](LIVING_WATER.md).

## Cinematic water material review

- Refined the lab’s dark and ivory studios, the liquid optics, the splash rim and the stream’s volumetric core. Combined Flow now travels relative to the camera. Added a 4.8-second lab-only particle entrance with an HTML handoff.
- Captured all 21 scroll positions, both close-up angles in both studios, and frames around merging and breakup. The full forward and reverse record and the slow macro record both decode. Chromium passed deterministic playback, interrupted entrance, narrow layout, reduced motion and simulated context loss. See [measured limits](LIVING_WATER.md#cinematic-refinement).

## Living Water portfolio review

- Integrated the water medium into all six chapters on `develop`. The introduction samples the actual glyphs and opening water surfaces. The current aligns with the milestone and approach reading areas, sweeps open real project evidence, carries 22 skill icons and settles around the contact links.
- Chromium with software WebGL matched the forward and reverse screenshots at all 11 ten-percent checkpoints. Checked all six project stops and keyboard selection, the 718 px animated layout, the 390 px document layout, reduced motion, missing WebGL and context loss. Checked fresh chapter links, reload from mid-scroll with and without cache, the skip control, and entrance readiness with a delayed scene module and 3× CPU throttling.
- The production build and type check passed. Vite still reports a large lazy WebGL chunk. The local review artifacts include full-resolution screenshots and the recorded cold entrance with a complete forward and reverse pass. Physical-device GPU performance and Safari remain unverified.

## Reference-driven portfolio prototype

- Extracted frames across the supplied clip and annotated the visible materials, spatial compositions and transformations in [the reference analysis and storyboard](REFERENCE_REDESIGN.md).
- Built the separate `/prototype/` route from particle entrance through the opening journey, three approach steps, ClipMe, the 22 technology labels and contact. The existing portfolio is recoverable at `checkpoint/pre-reference-redesign`.
- Chromium matched 21 forward/reverse screenshots pixel for pixel. Keyboard navigation, fresh chapter links, hard reload to 0%, skip, reduced motion, mobile layout and simulated context loss passed. The production build passed and excluded the prototype route.
- In a 240-frame software-rendered Chromium run at 1440 × 900, p95 browser callback interval was 16.8 ms and p95 CPU update plus renderer submission was 9.8 ms. These values characterize this test, with hardware GPU timing, Safari and physical devices still unverified.

## Peel master sculpture review

- Audited the previous geometry and sampled the original motion reference at four frames per second. Built one baked mesh from an authored periodic cubic lattice. The mesh has 14,336 vertices and 28,672 triangles. The baker verified positive signed volume, two incident faces per edge and agreement between face and vertex normals.
- Captured 27 full-resolution views covering both studio setups, front, rear, side, three-quarter and two close-ups. The diagnostic sets include neutral clay, a sampled quad lattice and view-space normals. The clay and optical 360° recordings both decoded. Verified keyboard controls and the 390 px review layout in Chromium. The build excluded the review route.
- Neither the scrolling prototype nor the existing portfolio imports the master. Geometry, material and inspection evidence are pending owner approval. See [the master review notes](MASTER_SCULPTURE.md).

## Blender master candidates

- Baked and reviewed Mantle, Crest and Tandem in Blender 4.5.16 LTS and Chromium. Each master has 16,000 triangles, one connected component and zero nonmanifold edges. Every release study changes from one to two components. Reverse scrubbing matched all 27 paired browser screenshots.
- Archived clay, optical and diagnostic inspection views, material comparisons and side-by-side reference frames. Chromium with SwiftShader at 1440 × 1000 reported p95 browser callbacks of 16.8–16.9 ms and p95 CPU submission of 0.8–0.9 ms during the test. These measurements do not establish physical GPU performance. Keyboard candidate selection and the 390 px review layout passed.
- Peel and the portfolio are preserved. Candidate selection is pending. See [the candidate review notes](SCULPTURE_CANDIDATES.md).

## Static reference fidelity benchmark

- Reconstructed the supplied 0.75-second opening pose with a Bézier contour, rounded extrusion and deeper upper side wall in Blender. Captured the neutral clay and Cycles optical renders and the actual Three.js render from matched 1200 × 750 framing.
- Verified all four browser material settings, keyboard interaction and the 390 px review layout in Chromium. The production build excludes the benchmark route. The thresholded mask overlap was 0.8323; halo and highlight pixels affect that measurement.
- Saved the editable Blender project, the build and comparison scripts, the browser benchmark and a written original sculpture proposal. The benchmark still differs from the supplied shot in its optical halo, highlight bands and floor reflection. See [the fidelity review](REFERENCE_FIDELITY.md).

## Original sculpture and dynamic material review

- Built Spur, Fold and Interlock as complete structured volumes in Blender and exported editable projects, stable shape keys and morphed normals. The neutral meshes passed the nonmanifold and BVH overlap checks.
- Added the isolated Three.js route with fixed studio reflections, separate camera and object controls, continuous deformation sliders, a turntable, clay, wireframe and normals. Captured optical, clay, diagnostic and motion comparisons.
- Browser checks confirmed 360° coverage, orbit, bend, stretch, compression, exact reset screenshots, keyboard selection and the 390 px layout. At 1440 × 1000 the SwiftShader test measured a p95 browser callback interval of 16.8 ms and p95 CPU submission of 0.5–0.6 ms. The production build excludes the review route.
- Fold is the recommended review candidate. Visual approval remains with the owner. [Construction, lighting and feasibility notes](ORIGINAL_SCULPTURES.md)

## Curiosity in Motion · Technology Playground

- Extended the approved landing through gathering, emergence and a cool settled technology field at `/curiosity-in-motion/`. The original interaction lab remains available for comparison.
- Built eight reproducible technology solids with persistent IDs, shape-derived contact footprints, hover and focus labels, and touch and keyboard interaction. Improved direct dragging and checked the return to rest after reverse scrolling.
- Passed the build, type check and Chromium forward, reverse, fallback and 320/390 px layout checks. Recorded the matched before-and-after drag and the full extension for local review. See [choreography, editing and measurements](TECHNOLOGY_PLAYGROUND.md).
- The owner approved Phase 2 as a working foundation. The exact revision is tagged `checkpoint/curiosity-phase-2`.

## Curiosity in Motion · ClipMe

- Extended the same scene from the Technology Playground into the first featured project. The original guides frame the source and support the connection, three existing technology bodies travel into the exhibit, and the arriving clipboard uncovers the audited screenshot.
- Added direct Work access, a technology index with verified associations, an optional project overview and replay from the source device or an accessible button. The original study routes remain available.
- The owner approved Phase 3 as a creative and functional foundation. The exact state is preserved at `checkpoint/curiosity-phase-3`.

## Curiosity in Motion · SmartCollege

- Extended the persistent ClipMe scene into a connected academic information exhibit. Added a shared Work navigator, four selectable branches, a full-size link to the authentic sign-in capture and a technical overview.
- Audited the public source at a pinned revision. Verified the local sign-in render and documented the sample notification data and unverified signed-in workflows. See [the project audit](PROJECT_AUDIT.md#smartcollege-exhibition) and [the choreography and asset notes](SMARTCOLLEGE_EXPERIENCE.md).
- Passed type checking and the production build. Chrome verified both Work destinations, the forward and reverse sequence, original dragging and replay, branch interaction, and the two emulated mobile layouts. Startup and occasional long frames remain open for the final optimization pass. Phase 4 is ready for owner review.

## Recruiter-first correction

- Revised Curiosity in Motion around Farhan’s professional identity, evidence-backed capabilities and independent frontend practice. Both featured case studies disclose original ideas and AI-assisted development. The conclusion provides education, availability, résumé and verified profile links. See the [scene audit](RECRUITER_FIRST.md).
- Ran the actual SmartCollege client, server and a fresh local MongoDB with synthetic academic records. Captured the signed-in dashboard and verified feature evidence through the existing interface components. The notification data and temporary protected audit routes are disclosed in the [project audit](PROJECT_AUDIT.md#full-stack-local-follow-up).
- Verified desktop and narrow mobile layouts, native forward and reverse scroll, keyboard and touch controls, screenshot destinations and accessible fallbacks. The prior state is recoverable at `checkpoint/pre-recruiter-correction`.

## Editorial motion review

- Created six local studies and a motion-off comparison on the existing portfolio route. Chapter alignment and project interactions were exercised in Chrome at 1440 × 900 using keyboard navigation, a rapid wheel burst and embedded workspace scrolling. Checks at 1366 × 650, 768 × 1024 and 390 × 844 covered layout and reduced motion.
- Verified live ClipMe text in both directions, a real sample-file receipt and the same frames, room and file after returning. Jumping the browser clock to the synthetic attendance date from the original recording reproduced the unavailable screens with zero iframe navigations. At real time, the return did not reproduce the issue.
- Verified all four SmartCollege workspaces using the isolated gateway, with role responses intentionally delayed in review. The role control stayed on the confirmed workspace until its replacement was ready. The container stayed the same size, the neutral status covered the navigation, and the workspace survived leaving and returning. Each role still navigates the existing iframe under the current integration contract.
- Verified skip, returning without replay and explicit replay in the separate opening study. The homepage entrance and public deployment were left out of this approval pass.

## Homepage editorial integration

- Enabled the six editorial studies on the main route. The original cinematic entrance plays on the first visit, can be skipped, and can be replayed with `/?replay=1`. The development motion-off comparison remains available.
- Deferred exhibit sizing writes out of ResizeObserver callbacks to keep browser layout observation separate from device and workspace updates.
- Chrome verified the full homepage journey at 1440 × 900. All chapters aligned forward and in reverse. ClipMe transferred text in both directions and a sample file. All four SmartCollege roles opened through the local gateway, and both exhibits retained their state when revisited. The production build and type check passed.
- Published the project implementation summaries directly in the local homepage exhibit. The stack labels follow actual application code, including ClipMe's WebSockets and in-memory storage and SmartCollege's Socket.IO and MongoDB. The homepage ClipMe exhibit now uses text placeholders when its live screens are unavailable.
- Replaced the homepage's Spotify and Netflix entries with Scribble Clone and AttendEase. Verified a two-player Scribble round locally and captured its guessing view. Reused the existing AttendEase capture and checked that its published landing page responded.
