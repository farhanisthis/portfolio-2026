# Creative Motion Lab

The review at 045174b provisionally approves the functional portfolio and withholds final artistic approval. The lab uses a separate Vite development entry. The portfolio route, assets, content, and production entry stay in place. A study can only leave the lab after explicit selection and approval.

## Comparable sequence

All four studies use the same real typography and evidence. The sequence holds at five scrub points. The identity reveals Farhan Ali and his approved introduction. The three stations organize his problem-solving steps. The exhibition reveals the audited ClipMe screenshot and its source link. The final arrangement holds the exhibit in a readable position. Camera inspection, theme switching, and direct phase buttons make the studies comparable.

| Study | Composition and movement | Meaningful reveal | Reading hold and handoff |
|---|---|---|---|
| A · Parametric folding | Swept, nested sheets bend around one continuous diagonal crease. They spread around a clear center, then gather in three banks. | The first folds uncover Farhan Ali. Each bank builds a space for one problem-solving step. The same sheets form an asymmetric canopy and foot at the ClipMe station. | The canopy clears the capture and stays at its edges. The camera stops at the exhibition. |
| B · Particle intelligence | GPU points leave a double helicoid to form sampled glyphs with intentional depth. The same points separate into three ordered fields. | Each field carries one step. Points converge again into a perimeter around the authentic screenshot. | The display perimeter thins around the edges. HTML, the image, and the source link hold. |
| C · Mathematical surfaces | Two implicit gyroid cells separate to let the camera pass between curved saddles. The surface rotates to expose three chambers. | The opening reveals the identity. Three visible cells provide positions for the steps. The cells then turn away from the central image plane. | The camera emerges into a larger architectural opening with the screenshot on view. |
| D · Computational origami | Connected triangular facets articulate around shared crease axes. Three clusters separate before the folds reconnect into an asymmetric wall and sill. | The creases clear the name, then each cluster exposes one step. The wall panels hinge away to expose the screenshot. | The triangular faces flare along the image margins and reveal the source links. |

## References

- Pierluigi D’Acunto’s structural folding research informed A’s relationship between folds, spanning surfaces and usable voids. [ETH Zurich](https://www.research-collection.ethz.ch/entities/publication/d157f236-d226-4a89-ac39-314a7ed1268c)
- Three.js ShaderMaterial informed B’s target attributes and GPU interpolation. Glyphs are sampled from the locally installed portfolio font. [Three.js documentation](https://threejs.org/docs/pages/ShaderMaterial)
- Alan Schoen’s original work on periodic minimal surfaces informed C’s connected passages. The lab meshes a bounded trigonometric approximation and makes no claim of exact minimal curvature. [Schoen’s notes](https://schoengeometry.com/e-tpms.html) · [NASA technical note](https://ntrs.nasa.gov/archive/nasa/casi.ntrs.nasa.gov/19700020472.pdf)
- Amanda Ghassaei’s crease-based Origami Simulator informed D’s shared hinges. The lab uses authored folding angles and does not simulate paper physics. [Origami Simulator](https://github.com/amandaghassaei/OrigamiSimulator)
- Active Theory’s environment-driven portfolio informed the use of camera passages between distinct visual arrangements. [Webby Awards interview with Active Theory](https://www.webbyawards.com/crafted-with-code/active-theory/)

The lab uses original procedural geometry and the existing repository’s audited ClipMe capture. Reference sites supply design principles. Their visuals, assets, and code are absent from the lab.

## Study E · Living Geometry

The fifth study starts from the curved layering of A and the corresponding GPU targets of B. C contributes the idea of negative spaces as usable passages. The earlier studies and the portfolio remain available at their existing routes. Commit `47ca21c` is the baseline. Review Study E at `/lab?study=E`.

| Beat | Information and reason for movement | Geometry and HTML at rest | Continuation |
|---|---|---|---|
| Formation | Quietly scattered material finds the identity. Glyphs and surfaces give the particles specific destinations before the first reading hold. | Shaped points resolve into the actual name and introduction. Rounded lobes converge outside the text bounds to hold an open reading space. | The outer layers release along their sweep while a small part of the assembly carries forward in solid form. |
| Transformation | Material advances along a backbone in chronological order. The camera tracks into the turn. | One continuous spine traces two levels on wide screens and follows five stacked descriptions on narrow screens. Local deposition opens each milestone without covering its copy. | The spine lowers into a wave. Particles travel along it as the three recesses form. |
| Organization | The chronological backbone relaxes into a continuous wave with three reading recesses, giving each step a place along one problem-solving process. | Understand, Break down and Solve sit above local dips in the same surface. | The wave flattens into the exhibit sill. Travelling particles follow the moving solid backbone. |
| Exhibition | Material gathers into a sill as the ClipMe capture opens. | The sculpture stays underneath the audited image. ClipMe keeps its source aspect ratio, caption and source action. | The sill's outer surfaces release and flow toward the open end. |
| Resolution | The open shape carries the already revealed work forward into an unfinished form. | The exposed outer sweep extends past the exhibit while the capture remains readable. The user can inspect the camera or replay any beat. | Deterministic scrubbing returns through the same material paths. |

Desktop and narrow screens use the same phase model with stage-specific placement for legible reading holds. Camera position, formation, clipping and lighting derive from timeline position. The lab controls expose the experiment for review. The opening itself contains no loading UI.

The main surface and its nested layers leave the identity opening to the right. The same six parameter domains form each scene. Five sheets exchange material with GPU points, and the solid backbone keeps its vertex correspondence while changing shape. The point shader and solid cut use the same release and deposition thresholds. The first phase also samples the current HTML typography using the loaded font and the identity camera. Autoplay includes reading pauses and runs about 27 seconds. Reduced-motion playback uses direct reading stops. The HTML phase controls remain available if WebGL is unavailable.

The browser ChatGPT critique used actual lab renders of the settled poses and selected transitions. The first round focused the opening, linked the chronology, and quieted the ClipMe exhibit. The second round identified late milestone legibility as the remaining composition problem. The recordings accompany the stills for reviewing motion.

### Local performance comparison

These baseline measurements used commit `cdf586b`'s geometry in Chromium at 1280 × 900 with SwiftShader and 151 warmed scrub samples per study. Input work is synchronous time spent dispatching the scrub event, updating the scene and submitting the render. The frame interval measures browser callback cadence.

| Study | Mean frame interval | Mean sync input | p95 sync input | Settled organization |
|---|---:|---:|---:|---|
| A | 16.66 ms | 3.46 ms | 4.60 ms | 5,400 triangles |
| B | 16.67 ms | 1.37 ms | 2.00 ms | 10,500 points |
| E | 16.67 ms | 2.59 ms | 4.00 ms | 20,736 triangles |

E submitted 3,456 triangles and 10,300 points at the sampled midpoint between the journey and organization. This comparison covers one local software-rendered configuration. Safari and physical-device performance remain unmeasured.
