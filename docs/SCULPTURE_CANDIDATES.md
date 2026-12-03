# Blender master candidates

The [isolated browser review](http://localhost:5173/sculpture-candidates/) contains three sculptural forms. Peel remains available on its original route and at `checkpoint/pre-blender-candidates`. This pass ends at candidate selection.

## Design and reference

| Candidate | Visible principle from the supplied clip | Response |
| --- | --- | --- |
| A · Mantle | The opening sculpture carries most of its weight high, with smaller rounded departures and a weighted lower end. | A tall shoulder rolls forward over two uneven lower returns. A shorter upper extension gives the silhouette a dominant direction. |
| B · Crest | Rounded edges stay coherent as a form extends laterally. Concave turns register through contrast along the edge. | A low, extended form spans two tapered ends. A carved negative field shapes the central pocket. The crest folds toward camera while the left return recedes in depth. |
| C · Tandem | A smaller drop has its own weight near the parent form. The separation is legible because there is space around the departing volume. | A dense upper volume leans into a second volume across a narrow diagonal. The neck and tip suggest where a release would happen. |

The reference comparison sheets use three timestamps from the original local video. They identify a silhouette, a curved return and a parent/droplet relationship. The recording does not disclose how the original surfaces or topology changes were made.

## Construction

A checksum-verified Blender 4.5.16 LTS portable Windows distribution was run in background mode. The [build script](../sculpture-candidates/build_blender.py) is the editable source. It sculpts each volume with an independently placed, scaled and oriented Blender metaball field. The models are converted to connected surfaces, relaxed, triangulated and decimated. Crest also uses a negative field and Blender voxel remeshing on its high-resolution master. Its carved surface is harder to preserve with a swept centerline. Subdivision is an alternative for stable topology but does not by itself join or separate volumes. Geometry Nodes could expose the controls to artists later. This review uses scripted fields and baked meshes so the important inputs are reproducible.

Blender shape keys retain stable vertex correspondence during stretch, compression, volume transfer and local bud growth. The release stage is a separate 28-sample reconstruction of the same candidate's implicit field. The final positive field term travels outward and changes the connected mesh into a body and one detached component. The browser displays the nearest sample and chooses that same sample on reverse, where the two components fuse. The remeshed stage therefore contains a genuine topology change but can show a slight step and a seam in timing at the switch from the high-resolution shape keys. This is a feasibility study. Production motion would need denser samples, vertex correspondence or a real-time surface before a close-up release could be approved.

The static GLBs each include four shape keys and morph normals. Packed release positions use 1/8192 model-unit precision, and normals are stored at 8-bit precision. The browser renders the same geometry in optical glass, liquid metal, pearl, neutral clay, wireframe and normal modes. The optical setup uses a directional environment with cool and warm softboxes, thin-film iridescence and physically based material parameters. Transmission is a browser approximation. Clay uses neutral illumination to expose form and joins.

## Reproduction

From the repository root, run the following with the portable Blender executable. The optional keys `a`, `b` and `c` restrict the build. The output directory contains the GLBs, release samples and geometry audit.

```powershell
$blender = Join-Path $env:LOCALAPPDATA 'PortfolioTools/Blender/blender-4.5.16-windows-x64/blender.exe'
& $blender --background --factory-startup --python-exit-code 71 --python sculpture-candidates/build_blender.py
```

[Blender portable releases](https://download.blender.org/release/Blender4.5/) · [Blender export operators](https://docs.blender.org/api/main/bpy.ops.export_scene.html)
