# Reference-driven portfolio prototype

## Reference observations

The supplied clip runs 12.43 seconds at 1600 × 1200. Frames sampled through the whole sequence show a dark interface inside a separate presentation surround. The surround is part of the recording composition.

| Time | Visible evidence |
| --- | --- |
| 0–1.3 s | A tall, asymmetric, rounded volume floats to the right of a large white headline. Violet and pink dominate one side, with amber concentrated near the lower tip. |
| 1.3–4.3 s | The tall volume passes upward. A detached rounded drop enters the open area, broadens into a lobed volume and sheds two smaller drops. Highlights change across the body as its orientation and position change. |
| 4.3–7.3 s | A long rounded capsule settles against a faint grid. A cool highlight runs toward the warm tip. Small marks around the capsule give it the scale of an interface object. |
| 7.3–9.8 s | A circle, capsule and rounded square settle in a compact horizontal group. The title stays separate from the small forms. |
| 9.8–12.4 s | A large rounded rectangular surface resolves, with a dark translucent center, a cool upper-left corner and a warm lower-right corner. The surrounding black keeps the object and white heading distinct. |

The recording establishes color, apparent translucency, motion and composition. It does not establish the original rendering method, scroll mapping, light setup or whether forms share mesh topology.

## Original direction

Use charcoal negative space, large white editorial type and one material with restrained blue, violet, magenta and amber highlights. Give the geometry a stronger role between holds by anchoring the chronology, exposing the actual project capture and organizing real technology names.

| Chapter | Information and motion | Reading hold and continuation |
| --- | --- | --- |
| Entrance and introduction | Separate particle streams collect into Farhan Ali's name and a sculptural volume. The sampled glyphs resolve into HTML at the same time as the sculpture. | The asymmetric volume sits outside the introduction's reading area. Its branches stretch into rails and turn toward the first milestone. |
| Developer journey | A branch changes from a rounded volume into a capsule and travels beneath the 2021 and 2023 entries, opening their text at the top edge of the rail. | Each entry holds over its own anchor. The later three verified dates belong to the full chapter after prototype approval. |
| Problem-solving | The chronology bends and the same surfaces separate into three parts to expose the cause, breakdown and solution. | Each step gets a separate reading space. The outer pieces flatten and align around the opening project. |
| Project exhibition | The chronology's rail turns into the ClipMe boundary. An inner edge sweeps past the existing capture and drives its HTML mask. | The capture holds at its native aspect ratio with the repository link above it. Other verified projects are reserved for the full pass. |
| Skills | The boundary peels away and resolves into three groups. Icons travel from the moving geometry into their labeled positions. | The Intermediate, Beginner and Explored groups hold with their existing names. A subsequent full pass would draw the pieces back together. |
| Closing | The three organizers draw back together and open around the closing statement and résumé, LinkedIn and GitHub actions. | The actions remain accessible at the center, with the structure parked outside their reading area. |

## Technical decision

Prototype route `/prototype/`. The original portfolio checkpoint is `checkpoint/pre-reference-redesign` at `f9b75ba`. The route has its own HTML entry and uses a single Three.js scene. Indexed swept meshes can move continuously from a spatial spline into flat, legible boundaries at low cost. An SDF or implicit field could form more convincing merging necks but adds fill cost and makes precise interface alignment harder. The slice uses three persistent surfaces. Each keeps its vertex correspondence through every chapter. A transported frame keeps the cross-sections oriented through bends. Apparent separation and fusion come from the relative surface positions and changing profiles. They are geometric approximations instead of topological unions.

The shader uses procedural transmission and directional reflection for optical depth. It does not sample scene color or run a full optical simulation. The same native scroll coordinate controls the geometry, camera passes, the HTML masks and the technology trajectories. A full page reload resets to the particle entrance. Narrow viewports, reduced motion and WebGL failure use the semantic document layout. The supplied video serves as a local reference and is excluded from the project assets.
