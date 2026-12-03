# Living Water laboratory

Living Water supersedes the liquid-glass sculpture. The six independent studies remain at the development-only `/water-lab` route. The owner subsequently approved integrating Living Water into the portfolio. Both routes use the same optics and retain independent choreography.

## Technique selection

| Approach | Strength | Trade-off |
|---|---|---|
| GPU particles and authored trajectories | Many secondary droplets can travel along controllable paths. Sampling at a known time gives the same pose in either direction. | Particles need a shared surface or a separate reconstruction step to coalesce. |
| Position Based Fluids | Density constraints maintain nearly incompressible flow and handle free-form impacts. | A full solver needs neighbor search and iterative projection. Reversibility calls for recorded checkpoints or a cache. |
| Smoothed particle hydrodynamics | Models pressure, viscosity and surface tension. | Stable timesteps and neighbor searches add cost. The particles still need a surface reconstruction for clear optical detail. |
| Screen-space fluid rendering | Depth and thickness buffers can merge many splats, with smoothed depth used to reconstruct normals. | Each camera costs render passes. Rear layers and silhouette gaps are difficult to recover from front depth. |
| Extracted implicit surface | A smooth distance union creates a continuous skin at droplet contact and supports inspection from several views. | A dense grid wastes work on thin sheets. The lab limits it to the compact impact region. |
| Procedural sheets and streams | Thin crests, moving ridges and a clear wake can be positioned independently of camera and scrub direction. | Their breakup and energy transfer are authored approximations. |
| Cached simulations | A baked simulation can preserve realistic splash detail and support reverse playback. | Large caches, view-dependent compression and slower creative iteration are likely. |

The lab uses analytic droplet trajectories, procedurally swept films, and a local signed-distance union when the two main drops touch. The material approximates transmission by refracting the studio background and adds view-dependent Fresnel reflections using an IOR of 1.333. Droplet and film thickness drive the refraction distance. This single-view approximation cannot refract a second water surface or recover off-screen objects. There is no numerical conservation solver.

The technical references are [Position Based Fluids](https://matthias-research.github.io/pages/publications/pbf_sig_preprint.pdf), [Particle-Based Fluid Simulation for Interactive Applications](https://cgl.ethz.ch/Downloads/Publications/Papers/2003/Mue03b/Mue03b.pdf), and [Screen Space Fluid Rendering with Curvature Flow](https://wstahw.win.tue.nl/edu/2IV06/andrei/particle_rendering/provided/p91-van_der_laan.pdf). The spreading sheets and secondary droplets draw on [high-speed observations of droplet impact](https://doi.org/10.1103/PhysRevE.109.045107).

Ricky Kwok’s collision photography informed the oblique viewing angle and backlit edges. Markus Reugels’ liquid-art footage informed the order from contact to curved film to breakup. Both references informed the art direction. The actual forms are generated in the lab. [Collision](https://rickykwok.com/series/collision/) · [Water Drops in Perfection](https://www.youtube.com/watch?v=EvQRIidX_8c)

## Motion review

| Study | What the motion demonstrates | Rest and continuation |
|---|---|---|
| W1 · Droplets | A range of droplet sizes and oscillations around surface tension. | Stops remain inspectable in both camera angles. |
| W2 · Convergence | Droplets reach a short neck and coalesce through one reconstructed surface. | Merged liquid rounds out when relative velocity drops. Reversing reopens the neck. |
| W3 · Spreading | One concentrated flow spreads into a curved film and the rim sheds secondary drops. | A thin sheet holds long enough to check its thickness and edge. |
| W4 · Flow | Crests and droplets travel along a curved three-dimensional path. | Narrow streams carry motion through a stable composition. |
| W5 · Collision and breakup | Inward motion produces a brief shared volume, an expanding film and a small spray. | A smaller volume and secondary drops settle after the impact. |
| W6 · Controlled settlement | Two streams come into alignment and slow around an open reading area. | Restrained ripples remain visible during playback. Pausing or scrubbing gives a fixed inspection pose. |

## Browser verification

Headless Chromium at 1280 × 800 with SwiftShader matched 36 forward and reverse screenshot pairs across the six studies. The 390 × 844 emulated touch viewport fit the controls without horizontal overflow. Reduced-motion playback jumped to a reading pose. Simulated WebGL loss left the study labels and descriptions usable.

One oblique, ivory close-up run sampled 65 browser animation callbacks per study after playback started. Mean callback interval and p95 were 16.7 ms and 16.8 ms across the six runs. The submission timing includes CPU-side mesh updates and the renderer call. The triangle count is a single observation during the sample window, so it varies with the pose.

| Study | Mean submit | p95 submit | Triangles in sampled pose |
|---|---:|---:|---:|
| W1 | 0.6 ms | 0.7 ms | 29,794 |
| W2 | 7.6 ms | 8.1 ms | 6,354 |
| W3 | 6.0 ms | 6.3 ms | 46,930 |
| W4 | 5.8 ms | 6.0 ms | 37,354 |
| W5 | 6.3 ms | 6.6 ms | 46,930 |
| W6 | 5.8 ms | 6.1 ms | 38,418 |

GPU time, sustained physical-device performance and Safari remain unmeasured. The thin films have a view-dependent approximation of refraction. The two-drop merger changes topology in a real shared surface. Sheet breakup and the spray transfer are hand-authored.

## Combined flow

The combined study uses one scroll coordinate. Suspended droplets gather into the reconstructed neck. The merged volume feeds an expanding sheet, the sheet narrows into two moving streams, and the streams meet in another merger. An oblique splash then recedes into the open settlement. This sequence connects the six behaviours inside the lab for review.

Open `/water-lab?study=all` for the full sequence. Chromium matched all 11 forward and reverse screenshot pairs at 10% intervals and completed playback in both directions.

## Cinematic refinement

The second pass keeps the same field, sheet and trajectory architecture. Visible refraction and separate dark and ivory lighting give droplets volume. The sheet’s thickness and rim follow local ripples, and a swept core carries the primary stream. The combined motion follows an asymmetric depth path into collision and opens outward at settlement. The lab entrance gathers points into the actual name and into samples of the water surface before handing off to solid water and HTML.

The normal-motion lab entrance lasts 4.8 seconds. Reduced motion goes directly to the settled name and water. Play, scrolling and study selection can interrupt it. The portfolio entrance also lasts 4.8 seconds and replays at scroll zero on reload. See [the chapter choreography](CONTINUOUS_CHOREOGRAPHY.md#living-water-portfolio-integration).

At 1440 × 900, Chromium with SwiftShader matched all 21 forward and reverse screenshots sampled at 5% increments. I also inspected dark and ivory close-ups from both angles and sampled frames from the recorded entrance, first merge, impact and reverse return. The 390 px layout, reduced motion and simulated context loss passed. The production build excludes the lab.

Over 150 browser animation callbacks during Combined Flow playback, the mean callback interval was 20.55 ms, p95 was 33.4 ms, and p95 CPU-side renderer submission was 23.7 ms. The target geometry peaked at 55,162 submitted triangles on that run. SwiftShader does not establish hardware GPU time or sustained physical-device performance. Facing the studio head-on can still flatten the contrast of the ivory film. Mutual refraction and splash breakup remain approximations.
