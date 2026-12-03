# Reference fidelity benchmark

The owner declined the three Blender master candidates and requested one static benchmark before another original sculpture is built. The reconstruction is on the development-only [benchmark route](http://localhost:5173/reference-benchmark/). Earlier work remains recoverable at the pre-fidelity benchmark checkpoint. The local video frame at 0.75 seconds is the comparison source. Its interface and branding are excluded from the study route.

## Construction and camera

The opening silhouette has a dark, relatively flat front face, rounded cross-arms with controlled width, a curved concave step under the right arm and a heavier lower tip. An extruded side surface is visible toward the upper right. The Blender build uses hand-authored cubic Bézier landmarks, progressive support rings at both bevels and a deeper upper side wall. Three.js loads the same geometry and uses the same approximate orthographic framing.

The comparison crops the supplied frame to its 1200 × 750 interior viewport. The brightness and saturation mask can include halo pixels and reject some near-white highlights. Its overlap statistic is a framing aid.

## Material and lighting

Cycles uses a dark absorbing base with a reflective coat, roughness of 0.205, IOR of 1.49 and limited transmission. Violet, magenta, amber and white area sources describe the extrusion. A facing term supports the rim. The editable Blender project contains the model, camera, optical material and studio.

The browser shader separates the dark base, coloured rims and narrow reflection bands on the same mesh. The full frame includes a soft floor-colour proxy. This is an approximation of the shot's optics. The browser shader does not compute physical transmission or floor reflection, and the modeled front does not establish the original object's rear shape.

The supplied shot retains softer haloing, brighter lavender along parts of the shoulder, and a more detailed floor reflection. The white reflection bands differ in placement and width along the upper cap and inner return.

## Original portfolio sculpture proposal

A broad sloped shelf leads into an elongated return. Two unequal off-axis branches give the outline a forward direction and leave a rectangular opening for future content. The narrow branch stays visibly thinner than the shelf. A continuous rounded bevel carries through the junctions. Violet and cool white would define the raised shoulder, with amber concentrated near the lower return. The outline would use sloping setbacks and different proportions from the benchmark's upright cross. The proposal remains written until the benchmark receives visual approval.

## Reproduction

Run the local portable Blender with the arguments below from the repository root. The build writes the editable project, the browser GLB and two transparent Cycles stills.

```powershell
$blender = Join-Path $env:LOCALAPPDATA 'PortfolioTools/Blender/blender-4.5.16-windows-x64/blender.exe'
& $blender --background --factory-startup --python-exit-code 71 --python reference-benchmark/build.py
```

Capture each browser mode at 1200 × 750 with the capture and mode query parameters. Use optical, clay, base and rim. Save each as browser-<mode>.png. Place the supplied frame in the same directory as reference-original.png, then run the comparison script with that directory as its argument. The script requires NumPy and Pillow.
