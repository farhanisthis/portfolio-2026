# Peel master sculpture review

## Scope and audit

The owner rejected the previous sculpture's surface quality and requested an isolated master-asset approval gate. The portfolio and the reference-driven prototype are available at their existing routes. The prototype's final state is recoverable at `checkpoint/pre-master-sculpture` (`4834c08`). This review does not authorize morph targets, choreography or integration.

The previous prototype interpolates three independently swept centerlines and section profiles. It transports each cross-section along the centerline, which reduces frame flips. It does not join adjacent surfaces with a shared neighborhood or constrain distant rings against collision. During a morph, interpolation can tighten a centerline faster than its radius shrinks. The earlier screenshots show creases and visible overlap at the introduction and approach. The original optical shader also derives part of its tint from world position instead of the studio lights.

## Reference analysis

I sampled the 12.43-second original clip at four frames per second and inspected the full sequence and transition frames. These are visual observations. The recording does not establish the tools, geometry, lighting setup, material model or scroll implementation used to create it.

| Clip interval | Visible evidence | Principle for Peel |
| --- | --- | --- |
| 0–1.2 s | One asymmetrical upright silhouette has a thick upper lobe, short rounded arms, a slimmer turn and a weighted lower tip. Its concave breaks remain smooth. The brightest edge is narrow, while much of the center is dark and glossy. | Set the main silhouette and the thick-to-thin relationship in the control lattice. Keep a quiet core and a narrow reflected edge. |
| 1.2–2 s | As the upper form rises, the gap grows between a droplet and its parent. The smaller form maintains a rounded silhouette while the surrounding copy shifts. | Read the gap and the shape in isolation before considering how a future transition would distribute volume. |
| 2–4.1 s | An asymmetric volume has a dark core, an uneven lobe and small distinct highlights. Two smaller warm forms leave open space around it. | Give the aperture usable negative space and apply small, directional studio highlights. |
| 4.1–5 s | Rounded fragments are followed by a stable horizontal capsule. A narrow brighter edge sharpens at the ends. The text remains clear of the object. | Keep clean, deliberate section profiles even when the surface is broad. Avoid placing the future reading space over the main reflection. |
| 7–7.6 s | The capsule compresses and becomes a circle, a capsule and a rounded square. Their visible spacing and small shape contrasts make the group legible. | Preserve optical continuity while giving future parts distinct silhouettes. |
| 9.5–10.3 s | The small rectangular form expands into the larger display. The resolved boundary is thin, the interior dark, and the exact edges readable. | Evaluate a future presentation surface with its actual screenshot and native proportions. |
| 12–12.43 s | The loop back shows the closing panel and the opening form overlapping. | Treat the recorded loop as a presentation edit. The portfolio's eventual continuity remains a separate requirement. |

The primary form is mostly seen from a frontal perspective. The finer visual detail comes from highlight bands, shadow on turning surfaces and contrast at concave edges. The clip does not show the full rear of the sculpture. The master review provides views that expose areas the reference camera does not show.

## Construction decision

Peel is a single closed asymmetrical body. Its deep upper shoulder recedes, the narrower inside return opens a diagonal aperture, and the broader lower shoulder carries visual weight. Twelve offline-authored periodic cubic controls define the centerline, roll and both section radii. The asymmetric convex sections make the inside lip tighter than the outside crown. The GLB keeps one indexed, connected surface with no duplicate seam vertices. The review renderer loads that mesh without runtime deformation.

- **Subdivision or authored NURBS in Blender** would provide direct editing and a strong offline workflow. Blender was unavailable on PATH and in the standard local install locations. For manual editing, install Blender, import `sculpture-review/peel.glb` via File → Import → glTF 2.0, and use the Python lattice as the reproducible source. No Blender install is required to review the mesh.
- **Geometry Nodes and GPU deformation** are useful for future preview and controlled redistribution. They are secondary to selecting the sculptural form.
- **Smooth signed-distance blending and remeshing** are candidates for future fusion and separation. They would need surface extraction and vertex correspondence checks before moving between authored poses.
- **Topology-compatible morph targets** can preserve this mesh's correspondence where the topology stays fixed. Real part separation would need an additional technique. That choice remains behind the approval gate.
- **Custom optical shaders and hybrid particles** remain options for the eventual entrance. For the master, Three.js physically based transmission and thin-film iridescence let the studio and the same baked normals determine the result.

The optical render uses a filtered studio environment, dielectric IOR of 1.48, screen-space transmission, thin-film iridescence and ACES tone mapping. Neutral clay, a sampled quad lattice and view-space normals expose the geometry. Browser transmission approximates internal optics. The mesh checks establish closed manifold topology and consistent normals. Visual review and the turntables are still needed to judge the shape and continuity.

## Reproduction

Run `python sculpture-review/bake.py` with NumPy to regenerate the model. With the development server running, open `http://localhost:5173/sculpture-review/`.
