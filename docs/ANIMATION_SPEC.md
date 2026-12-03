# Animation specification
Use a master normalized scroll timeline, mapping chapter intervals to camera position/target, object transforms, materials, lighting and HTML reveal states. Proposed intervals: arrival 0–15%, beginnings 15–32%, mindset 32–47%, work 47–75%, learning 75–88%, future 88–100%; adjust after testing. Each interval needs entry, transformation, readable hold and exit. Use deterministic reversible keyframes, interpolation and bounded damping; avoid accumulating transforms and competing animation owners. Keep scroll native; no wheel hijacking. Resize and refresh timeline safely; navigation should reach chapter anchors.
## Integrated prototype motion review (superseded)

| Movement | Information revealed | Narrative reason | Geometry and HTML | Rest and interaction | Continuation |
|---|---|---|---|---|---|
| Open the identity aperture | Farhan Ali, developer introduction and next link | The first opening makes room for the person whose story follows | The same projected upper and lower edges move the meshes and clip semantic typography | Separated folds frame a high-contrast title and readable introduction with a journey link | The two sets of folds converge into aligned path members |
| Re-hinge into a timeline | Python in 2021, BCA in 2023 and web development in 2024 | The first learning steps are useful in chronological order | The six panels become landing surfaces and rail segments. Each date travels with its landing and the leading edge uncovers the corresponding HTML description | Three stationary landings organize dated text, with direct navigation back to the introduction and to source work | The retained rail and facets are available for a next composition after approval |

Use one deterministic scroll coordinate and the same pixel projection for meshes and masks. Avoid a disconnected opacity animation for text. Add holds before leaving readable compositions. Do not bind wheel or touch input. On small screens, reduced motion and WebGL failure, show the settled reading order. The development inspector reports current scroll, fold, path and render information.

## Full-viewport material and motion studies (superseded)

The following studies supersede the flat panels for visual review. The same introduction and existing learning path are used for all three. Opaque surfaces render in front of the HTML in a transparent WebGL canvas. Geometry silhouettes produce the only visual occlusion.

| Study | Information revealed | Narrative reason | Geometry and HTML | Rest and interaction | Continuation |
|---|---|---|---|---|---|
| A · Ribbon | Name, role and journey link | A continuous path opens a space for the narrator | A twisted figure-eight straightens into a spatial loop. Its opaque crossing clears the HTML title | The loop frames a readable center and exposes the journey link | The loop elongates toward depth and lowers as the learning path enters |
| B · Strata | The same introduction | Separate layers make the center progressively legible | Nested wavy shells dilate at different rates and their rims uncover the lettering | The still layers hold an open center for reading and navigation | The layers compress unevenly into a descending profile toward the existing path |
| C · Origami | The same introduction | A closed folded surface becomes a reading space | Two pleated membranes change fold amplitude and bend away from each other | The open canopy and base leave the title and link clear | The pleats extend forward into an open passage while the next section scrolls into view |

The development selector exposes alternatives for review. No new chapters are authorized. Use [Lusion’s Max Mara case study](https://v2.lusion.co/work/maxmara-bearing-gifts/) for environment and lighting economy, [Active Theory’s XR reflections study](https://xr.activetheory.net/) for selective highlights, and [Chiro Visuals’ Codrops procedural studies](https://tympanus.net/codrops/2026/08/11/exploring-procedural-geometry-with-three-js-and-webgpu/) for the relationship between surface deformation and material response. The procedural designs are original.

## Continuous fin structure (superseded)

This direction supersedes the three separate studies. The inspiration is the repetition and changing orientation of [Jennifer Townley’s Asinas](https://www.jennifertownley.com/node/13) and the continuous spatial organization in [BUREAU MACH’s Open Feedback](https://www.bureaumach.com/open-feedback). Geometry is original.

| Movement | Information | Narrative reason | Geometry and HTML | Reading hold and continuation |
|---|---|---|---|---|
| Expand the compact helix | Name, role and first opportunity | The structure opens a space for the person whose path follows | The same 48 fins and their two spines widen around the projected introduction. Their opaque surfaces naturally clear the title | The whole introduction and journey link hold inside the opening before the right and left ends extend |
| Uncoil into three bends | 2021 Python, 2023 BCA and 2024 web development | Three steps along a continuous spatial path express chronology | The same fin indices deform to an open path. Gold fins locate the milestones. Their exact 3D spine endpoints are projected to position the semantic HTML | The camera settles with all three milestones readable. The path remains visible, and its open end is available for a later chapter after approval |

Review and capture 0%, 20%, 40%, 60%, 80% and 100% in both directions.

## Particle convergence and refined reading bays (earlier geometry)

| Movement | Information | Narrative reason | Geometry and HTML | Reading hold and continuation |
|---|---|---|---|---|
| Converge and open | Name, role, first opportunity and journey link | Each point forms part of the person’s introduction or the structure carrying it | Seeded points travel to sampled glyphs or sampled triangles on the existing fins and spines. The solid aperture and text resolve over the corresponding points | The camera stops at the existing introduction reading coordinate. Native scroll takes over at that pose. Links, skip, and scroll can bypass the entrance |
| Advance through the path | Python, BCA and the move into web development | A modest advance brings the visitor toward each learning step | Neighboring fins pivot away around each dated gold fin, creating progressively opened reading bays. The years and text remain projected from matching 3D positions | Camera motion eases into the full path and leaves all three bays in view |

No visible loading interface or simulated progress. The entrance begins on genuine readiness and lasts about 1.8 seconds. The same renderer draws scatter, convergence and the scroll-controlled work. Direct chapter links and restored nonzero positions skip the entrance.

## Zero-position introduction and passage

The automatic formation ends on the introduction at 0% native scroll. The compact sculpture is an entrance pose, independent of the scroll track.

| Movement | Information | Narrative reason | Geometry and HTML | Reading hold and continuation |
|---|---|---|---|---|
| Form the open introduction | Name, role and journey link | Identity precedes exploration | The existing particle targets resolve into the open ribbon aperture and centered type before scroll begins | The complete introduction holds at native scroll zero |
| Open and traverse the passage | The threshold between introduction and journey | The visitor moves into the structure that carries the story | As the asymmetric ribbon layers turn toward depth, the viewpoint crosses their original plane. The introduction stays centered and recedes in contrast as the camera leaves its reading plane | Camera motion resolves into a warm ivory space where the opening path anchors the heading |
| Open the reading bays | 2021, 2023 and 2024 | Chronology follows the continuous path | The ribbon profiles widen and lift around each milestone to create a projected reading recess | The final view holds all milestones and remains reversible, pending approval |

## Continuous ribbon surfaces

| Movement | Information | Narrative reason | Geometry and HTML | Reading hold and continuation |
|---|---|---|---|---|
| Converge into the sculpture | Name and introduction | A formed identity opens the portfolio | Sampled lettering and rounded satin surfaces resolve together on the existing canvas at zero scroll | Broad layers frame a readable opening. The link leads to the journey |
| Turn and locally unfold | Three dated learning milestones | Each bend represents a distinct point on one path | Continuous profiles vary in width and lift into rounded shoulders around three projected reading recesses | The ivory journey holds the year, title and story together in each recess. Future forms may differ while retaining continuous movement |

This ribbon specification supersedes the fin and rail directions above. The earlier prototype scope ended at the journey. Assess the particle entrance in a separate cold-navigation recording that starts before the page initializes.

## Active portfolio sequence

[Living Water choreography](CONTINUOUS_CHOREOGRAPHY.md#living-water-portfolio-integration) supersedes the ribbon poses and timings above. After internal readiness, a 4.8-second particle entrance resolves sampled glyphs and water into HTML and the initial current. Every actual reload starts from scroll zero. A fresh chapter link skips to its chapter. The same current deforms across all six chapters. Project evidence follows the leading edge of the water, and each technology icon follows the current to its semantic group.

## Full portfolio chapter handoffs

| Movement | Information revealed | Narrative reason | Geometry and HTML | Rest and continuation |
|---|---|---|---|---|
| Extend the chronological axis | 2025 exploration and 2026 graduation and AI-assisted learning | The first three milestones connect to current interests | A shared line brings the later dates into the same reading order | Its endpoint feeds the facets of the approach chapter |
| Separate three facets | Find the cause, break down the problem, solve each piece | The physical separation mirrors the method | Each facet is a surface of its own semantic step | The facets settle in order and flatten toward the project exhibition |
| Unfold an exhibition screen | Project evidence, contribution and systems used | A recruiter can examine a project at a time | The selected HTML project and image occupy one articulated surface | The index stays actionable and the panel edges carry forward into the skills grid |
| Connect skill groups | Current confidence and ongoing exploration | Connections organize what to use and what to learn | The grid and lines frame labeled groups and their skill lists | Its open right edge continues into the final form |
| Expand an open structure | First role, future goals, résumé and contact | An incomplete perimeter expresses continuing growth | The last form borders the actual links and next steps | The final composition remains readable with a direct return link |

## Unified prototype refinement

The journey camera leaves more of the opening visible as it approaches the chronological path. The view still crosses the identity plane and arrives at the same reading hold. Matted surface finishes carry into the faceted approach surfaces and the edges of the exhibition. The exhibition orientation and persistent selector keep source evidence accessible while visitors examine images. The skills lattice opens into an incomplete frame around the final actions. Its right side stays open to express the next step. Use the same viewport-derived phase in both scroll directions.

Before WebGL readiness, paint a sparse subset of the same deterministic scatter in the dark stage. These points preview the current formation and are replaced at the first correctly positioned GPU frame. Geometry and lettering still wait for real readiness. Deep links and the semantic fallback bypass the preview.

## Current master timeline

[Continuous choreography](CONTINUOUS_CHOREOGRAPHY.md) is the current motion contract. The scrolling scene uses authored viewport-distance beats for the journey, five chronological reveals, knot separation and reunion, six project holds, the skill network and final aperture. Each pose is calculated from the same scroll value in both directions. The existing entrance still runs on readiness before scroll takes over.
