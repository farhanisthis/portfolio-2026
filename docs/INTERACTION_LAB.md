# The Curiosity Field

Isolated review at `/interaction-lab/`. Phase 1, Phase 1B and the main portfolio remain available at their existing routes.

## Composition and behaviour

A central reading pocket carries the name, role and recruiter links. It is a negative space cut through a continuous, interactive field, with larger objects approaching the corners and smaller ones providing depth and spacing. The visual language is a family of pressed and turned studio objects. Rounded lips, inset edges and off-centre openings recur across warm porcelain, smoked amethyst, champagne metal and amber optical material.

| Moment | Information and motion | Rest and continuation |
| --- | --- | --- |
| Presence | The semantic identity and navigation are already in place. A rendered still of the authored field previews the resting composition before WebGL is ready. | The same content works as a quiet still with reduced motion or no WebGL. |
| Registration | The larger forms ease away from the sides of the reading pocket. The light pieces settle later and with smaller corrections. | The entire field can react to input as soon as WebGL appears. It settles without decorative idle spinning. |
| Interaction | The pointer pushes locally, and a drag can pull a form into a neighbour. Heavier forms carry more momentum. The central exclusion area keeps the typography legible. | Release velocity, gentle contact and angular inertia produce small secondary movements, then everything returns to its assigned rest. |
| First scroll | The same forms exchange depth and collect along a diagonal below the identity. This exposes a larger space above them and changes which faces catch the softbox. | The identity and navigation stay available. Native reverse scroll unwinds to the original field. This is the milestone boundary. |

## Production references

- Lusion places playful local interactions within a clear navigation structure and uses async loading and compression. Its Oryzo breakdown treats typography as part of the arrangement and lets the real-time scene carry detail within a restrained palette. This study uses a fast still-to-live handoff, a reading pocket and a narrowly scoped interaction. [Lusion portfolio team notes](https://www.commarts.com/project/36283/lusion) · [Oryzo design breakdown](https://blog.lusion.co/oryzo-bts-part-3-7-website-ux-ui-and-illustrations)
- Abeto planned Igloo in previs, then iterated on code and art directly in the browser. Its sequence uses a consistent material world, with reactive elements giving visitors a reason to explore each composition. This study brings materials, authored silhouettes and physical response into the same milestone. [Igloo Inc. production breakdown](https://www.awwwards.com/igloo-inc-case-study.html)

The geometry and editorial design are original. No reference assets are bundled.

## Live reference observations

- On Lusion's desktop home page, clusters of repeating rounded forms at different depths fill the frame. Cobalt and dark pieces carry sharp reflections while the header reads on its own pale plane. Pointer and scroll samples reinforced the value of arranging the navigation and reading area before adding surface detail. [Lusion live experience](https://lusion.co/)
- Igloo's opening snow and exposed ice put motion, lighting and navigation inside a single material world. A luminous seam acts as a focal point, and camera motion lets the same environment disclose another view. Curiosity Field uses a shallower depth change and physically groups the same objects under the name on the first scroll. The review covered the opening and sampled interaction. [Igloo live experience](https://igloo.inc/)

## Source and reproduction

Run `npm ci` and `npm run dev` from the portfolio directory using Node 24. Open `http://localhost:5173/interaction-lab/`. To verify the bundled route, run `npm run build` and `npm run preview`. The production build includes the root portfolio and the field as separate HTML entry points. The development-only `?inspect=1` query enables a scrubber, an entrance replay and diagnostics. Add `&gpu=1` for GPU timer queries when the adapter supports them.

The editable Blender file is `interaction-lab/curiosity-field.blend`. The six master forms are Aperture, Fold, Optic, Bridge, Pleat and Stud. Eight meshes or mesh groups appear on stage, with a repeated Pleat and Stud set at supporting scales. Each master uses closed geometry with positive signed volume. The source script rebuilds the editable file and its 516 KB browser GLB together using Blender 4.5.

```sh
blender --background --python-exit-code 1 --python interaction-lab/build_assets.py
```

Three.js applies the scene's studio materials to the exported meshes. A prefiltered studio softbox provides reflections, a single shadow map makes nearby forms relate to each other, and the single optical material uses screen-space transmission. The canvas uses a pixel budget, reduced transmission resolution, and skips draw calls once the scene settles. A 34 KB desktop still or 12 KB mobile still holds the same composition during startup or without motion.

A general rigid-body engine would be appropriate for free tumbling, stacking, or exact mesh-on-mesh contact. This scene needs eight forms with bounded displacement, a protected reading space and repeatable rest positions. A custom fixed-step spring and impulse solver keeps the mass, torque, restitution and visual overlap under direct control without another runtime dependency. It projects each mesh�s convex outer hull into the camera plane and separates footprints before drawing. The displacement and impulse are shared according to each piece�s mass. This keeps pieces visibly apart even at different depths, including during the entrance and scroll. The first native scroll interpolates the same objects' rest positions, orientations and depth and can be reversed at any point.

## Hardware check and known limits

Before the collision solver update, the local development route was profiled on Windows with a Core i9-13900H, Intel Iris Xe via hardware ANGLE/D3D11, and Chrome 158 at 1440 × 900 and device-pixel ratio 1. The final run used a fresh browser context, an 18.05 s sustained pointer sweep and drag sequence, and a 2.55 s forward scroll followed by reverse. The pointer run produced 35 collision contacts. Chrome's first contentful paint was 484 ms after navigation. The first draw submitted 1.39 s after the entry module started. The display kept its still composition during this wait.

| Phase | Frame callback p95 | CPU update and submit p95 | Callback intervals over 20 ms |
| --- | ---: | ---: | ---: |
| Cold startup through entrance | 17.2 ms | 2.9 ms | 1 / 83 |
| Sustained interaction and final release | 16.8 ms | 1.7 ms | 0 / 1,148 |
| First forward scroll | 16.8 ms | 0.9 ms | 0 / 176 |

Cold startup included a 783 ms frame-callback gap while preparing the live scene. The GPU timer query sampled 371 renderer draws across the run and read 6.14 ms median, 6.94 ms p95 and 165.29 ms maximum. CPU timing covers update and WebGL submission on sampled draws. Pointer event to calculated movement was 16.2 ms p95 across 402 samples. These timings come from browser instrumentation and exclude input-device and display latency. The video captures are real browser input at 25 encoded FPS, with a visible pointer marker added to the desktop interaction recording.

Browser checks covered the entrance, contact and return to rest, native forward and reverse scrolling, keyboard nudges, touch at 390 px and 320 px, reduced motion, unavailable WebGL and simulated context loss. A separate built-route check exercised the Work and Résumé links. Touch and narrow layouts were emulated in Chrome. Physical phones, Safari and low-end graphics remain unmeasured. The lens is a screen-space optical approximation. Drag is available with mouse input, and touch uses a tap impulse to keep native vertical scroll available. Contact follows the convex outer silhouettes. Open centers and concave cutouts cannot accept a smaller piece, and the solver does not simulate three-dimensional stacking.

The next decision is creative approval of the resting composition, tactile response and first scroll.
