# Original sculpture and dynamic optics

Three original Blender concepts are available in the [isolated browser review](http://localhost:5173/original-sculptures/). The benchmark and portfolio remain on their own routes. The pre-original checkpoint preserves the static study.

| Direction | Concept | Construction and visual role |
| --- | --- | --- |
| A · Architectural Flow | Spur | A forked shoulder feeds an elongated curved return. The two structured lofts meet in one relaxed voxel-remeshed junction. The long return leaves open space on one side. |
| B · Folded Continuum | Fold | A broad, thick surface rolls between two levels. The upper and lower shelves spread in different depth planes, creating a clear aperture in three-quarter view. |
| C · Modular Unity | Interlock | Three individually capped sections face into a shared opening. Their staggered depths and ends indicate how they could later rotate or reconnect. |

The artist-facing source defines sections with XYZ, width, depth and roll controls. Cross-sections are rounded rectangular profiles carried by a transported frame. They have capped ends, graded thickness and authored depths. The Blender projects contain the final meshes, three shape keys and a studio camera rig. The build exports GLBs with both position and normal morph targets. Each deformation control in the browser evaluates those targets continuously.

## What changed in the optical model

The static benchmark colours its visible rim with a gradient based on world position and a fixed normal/view term. It assumes an orthographic camera facing the front. The Blender study mixes a facing-dependent emission into its surface; the browser adds analytic strips. The benchmark's material and lighting are useful for a single shot. Rotating or stretching it can expose those assumptions.

The original concepts use a uniform tinted Three.js physical material with low roughness, coated specular, IOR, partial transmission, absorption and thin-film iridescence. Those material parameters belong to the asset. World-space illumination comes from six panels baked into a filtered HDR environment. A broad lavender source shapes the main surface. Magenta and cool strips mark side and rear edges, a warm lower source gives smaller accents and a narrow white strip describes the bevel. The studio remains fixed during object rotation. The shader samples the environment with the moving view and surface normal. There is no position-based colour ramp, additive rim emission or bloom. Clay uses a neutral studio and the identical geometry.

The browser's transmission uses screen-space rendering and a uniform thickness. It approximates internal optics, especially across deep occlusions. The Blender file's preview studio is for authoring; the browser materials and inspection captures are the visual reference for review.

## Verification

| Concept | Mesh parts | Triangles | p95 CPU submission |
| --- | ---: | ---: | ---: |
| Spur | 1 | 32,188 | 0.6 ms |
| Fold | 1 | 9,520 | 0.5 ms |
| Interlock | 3 | 14,160 | 0.5 ms |

The Blender neutral-pose audit found zero nonmanifold edges and zero overlapping triangle pairs without shared vertices. Interlock also passed the separate inter-part overlap check. Those checks are limited to the neutral pose. Chromium with SwiftShader at 1440 × 1000 captured 1,086 browser callbacks for each 18-second turntable. The p95 interval between callbacks was 16.8 ms for all three. CPU submission timing includes the pose update and renderer call. These figures do not establish physical GPU performance. Browser checks also covered camera orbit, independent object rotation, all three deformation targets, exact reset screenshots, keyboard selection and the 390 px layout.

## Future transformation feasibility

| Concept | Viable starting point | Limitation to solve |
| --- | --- | --- |
| Spur | A cage or authored poses can stretch the return and retain the asymmetric fork. | The welded fork needs careful correspondence and normal checks when a branch extends. Actual topology changes would need a local remesh or implicit surface. |
| Fold | Stable loft topology supports shape keys for opening, folding and flattening the two shelves into future reading spaces. The section controls remain editable. | Inner bend clearance and curvature constrain how tightly the shelves can fold. A later split would require a separate topology strategy. |
| Interlock | Existing components can travel independently with controlled spacing and preserve material continuity. | A seamless reconnect would need matching boundary sections and a short local blend or reconstructed surface. |

**Recommendation for review**

Fold offers the clearest relationship between a continuous surface and a future content plane. It keeps its opening legible on the turntable, and the original loft control rows can support more authored poses without retopologizing a branch junction. Spur has the stronger forked identity. Interlock is the most direct starting point for staging independent components. The recommendation concerns the next asset to review, pending visual approval.

## Reproduce

Run the checked-in builder with the local portable Blender. It writes the editable projects, browser GLBs and neutral mesh audit in the models directory.

```powershell
$blender = Join-Path $env:LOCALAPPDATA 'PortfolioTools/Blender/blender-4.5.16-windows-x64/blender.exe'
& $blender --background --factory-startup --python-exit-code 71 --python original-sculptures/build.py
```

Open the development route to turn the object or move the camera separately. Drag the render or use the orbit sliders. The bend and stretch controls affect the same authored surfaces. Reverse the slider to return through identical shape weights. Capture mode hides the controls while retaining the selected object and material.
