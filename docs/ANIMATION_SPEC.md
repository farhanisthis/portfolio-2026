# Animation specification
Use a master normalized scroll timeline, mapping chapter intervals to camera position/target, object transforms, materials, lighting and HTML reveal states. Proposed intervals: arrival 0–15%, beginnings 15–32%, mindset 32–47%, work 47–75%, learning 75–88%, future 88–100%; adjust after testing. Each interval needs entry, transformation, readable hold and exit. Use deterministic reversible keyframes, interpolation and bounded damping; avoid accumulating transforms and competing animation owners. Keep scroll native; no wheel hijacking. Resize and refresh timeline safely; navigation should reach chapter anchors.
## Integrated prototype motion review

| Movement | Information revealed | Narrative reason | Geometry and HTML | Rest and interaction | Continuation |
|---|---|---|---|---|---|
| Open the identity aperture | Farhan Ali, developer introduction and next link | The first opening makes room for the person whose story follows | The same projected upper and lower edges move the meshes and clip semantic typography | Separated folds frame a high-contrast title and readable introduction with a journey link | The two sets of folds converge into aligned path members |
| Re-hinge into a timeline | Python in 2021, BCA in 2023 and web development in 2024 | The first learning steps are useful in chronological order | The six panels become landing surfaces and rail segments. Each date travels with its landing and the leading edge uncovers the corresponding HTML description | Three stationary landings organize dated text, with direct navigation back to the introduction and to source work | The retained rail and facets are available for a next composition after approval |

Use one deterministic scroll coordinate and the same pixel projection for meshes and masks. Avoid a disconnected opacity animation for text. Add holds before leaving readable compositions. Do not bind wheel or touch input. On small screens, reduced motion and WebGL failure, show the settled reading order. The development inspector reports current scroll, fold, path and render information.

## Full-viewport material and motion studies

The following studies supersede the flat panels for visual review. The same introduction and existing learning path are used for all three. Opaque surfaces render in front of the HTML in a transparent WebGL canvas. Geometry silhouettes produce the only visual occlusion.

| Study | Information revealed | Narrative reason | Geometry and HTML | Rest and interaction | Continuation |
|---|---|---|---|---|---|
| A · Ribbon | Name, role and journey link | A continuous path opens a space for the narrator | A twisted figure-eight straightens into a spatial loop. Its opaque crossing clears the HTML title | The loop frames a readable center and exposes the journey link | The loop elongates toward depth and lowers as the learning path enters |
| B · Strata | The same introduction | Separate layers make the center progressively legible | Nested wavy shells dilate at different rates and their rims uncover the lettering | The still layers hold an open center for reading and navigation | The layers compress unevenly into a descending profile toward the existing path |
| C · Origami | The same introduction | A closed folded surface becomes a reading space | Two pleated membranes change fold amplitude and bend away from each other | The open canopy and base leave the title and link clear | The pleats extend forward into an open passage while the next section scrolls into view |

The development selector exposes alternatives for review. No new chapters are authorized. Use [Lusion’s Max Mara case study](https://v2.lusion.co/work/maxmara-bearing-gifts/) for environment and lighting economy, [Active Theory’s XR reflections study](https://xr.activetheory.net/) for selective highlights, and [Chiro Visuals’ Codrops procedural studies](https://tympanus.net/codrops/2026/08/11/exploring-procedural-geometry-with-three-js-and-webgpu/) for the relationship between surface deformation and material response. The procedural designs are original.
