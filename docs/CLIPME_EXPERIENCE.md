# Curiosity in Motion · ClipMe

Phase 2 is reproducible at `checkpoint/curiosity-phase-2`. Phase 3 extends only the isolated Curiosity in Motion route. The explicitly approved device and clipboard representations apply to this prototype. They are the source, destination and payload in the project demonstration.

| Movement | Information revealed and connection to the story | Geometry, HTML and settled purpose | Continuation |
| --- | --- | --- | --- |
| Gather and discover | The landing objects open space for the tools Farhan uses and is learning. | The identity holds while the guides clear a reading space for the playground title. The tools keep their labels and direct manipulation. | The technology list offers direct access to ClipMe relationships. |
| Select | React, Node.js and Express are part of ClipMe. | Their existing bodies move first and settle below the devices. Express and Node.js support the middle of the composition while React reaches the interface side. Unrelated objects recede in depth. | The same guides turn into entry, bridge and arrival supports. |
| Connect | ClipMe moves clipboard content between devices. | Two device housings rise into the guides. Source and destination labels use the same screen positions. The original aperture, fold and link outline the route and the studs become connection points. | A small clipboard emerges from the source and follows the connection. |
| Transfer and reveal | A clipboard reaches another device and the audited ClipMe interface appears. | The clipboard follows an arcing line. The face of the destination uncovers the authentic UI when the clipboard arrives. An adjacent heading names the project and the interface at rest displays the landing screenshot. | The source and a keyboard-accessible action can repeat the local illustration. |
| Read and explore | The recruiter can verify the source and read the problem, implementation and contribution. | Devices remain centered above stable text, links and an optional overview. The still experience includes the same content with the original screenshot. | Native reverse scroll returns each asset to its playground position. |

The project interface is an audited screenshot, and the transfer is an illustration. The portfolio does not access the visitor's clipboard or make transfer requests.

## Reproduce and edit

Run `npm ci` and `npm run dev`, then open the [local prototype](http://localhost:5173/curiosity-in-motion/) or the [direct Work link](http://localhost:5173/curiosity-in-motion/#clipme). Work and Résumé remain in the stage navigation. The technology index links React, Node.js and Express to their individual roles in ClipMe. The source device and the Replay transfer button replay the same world-space path. The reduced-motion and WebGL fallback use the normal page flow with the same description, screenshot and source link.

- [Timeline](../curiosity-in-motion/timeline.ts) maps the same scroll input to the playground and project, and records the three verified relationships.
- [Device scene](../curiosity-in-motion/clipme-scene.ts) regenerates the editable devices, clipboard, curved transfer and synchronized screen reveal. The original Blender guides and the eight technology instances stay in the same Three.js scene.
- [Project audit](PROJECT_AUDIT.md) cites the actual repository and landing screenshot. The UI texture is requested during technology discovery so it can be prepared ahead of the devices.
- [Node.js branding](https://nodejs.org/en/about/branding) supplies the official white stacked mark on the updated Node.js object. The project model and logo treatment live in versioned source.

The default scene keeps the generated studio environment. The comparison mode `?inspect=1&gpu=1&studio=baked` loads the stored five-mip, six-face half-float environment. It reduced the preparation interval on the test adapter and produced visibly sharper local reflections. It remains a profiling option while visual parity is unresolved.

To regenerate the baked sample, run this in the browser console on the local server. Save the downloaded file as `curiosity-in-motion/studio-cubemap.json`.

```js
const { bakeStudio } = await import('/interaction-lab/studio.ts')
const bytes = new Uint8Array(await bakeStudio())
const chunks = []
for (let offset = 0; offset < bytes.length; offset += 16384) {
  chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 16384)))
}
const pack = JSON.stringify({ encoding: 'gzip', data: btoa(chunks.join('')) })
const download = document.createElement('a')
download.href = URL.createObjectURL(new Blob([pack], { type: 'application/json' }))
download.download = 'studio-cubemap.json'
download.click()
```

## Measurements and checks

Measured in Windows Chrome at 1440 × 900 on Intel Iris Xe through ANGLE and Direct3D 11. CPU timing covers animation and contact work through render submission. GPU timer queries cover the main scene, excluding the backdrop mix and browser composition.

| Activity | Callback p95 | Largest callback | CPU submission p95 |
| --- | ---: | ---: | ---: |
| Landing drag | 16.8 ms | 16.9 ms | 2.6 ms |
| Landing to technology playground | 16.8 ms | 16.9 ms | 4.5 ms |
| Playground drag and collisions | 16.8 ms | 50.1 ms | 4.9 ms |
| Skills to ClipMe | 16.8 ms | 49.9 ms | 4.1 ms |
| Replay | 16.8 ms | 16.9 ms | 2.3 ms |
| Full reverse scroll | 16.8 ms | 16.9 ms | 5.0 ms |

The GPU p95 was 8.9 ms across 357 samples. The matched unobstructed fast drag measured 0.6 CSS px mean error. The playground run recorded 57 contact events. These are local test results on one GPU.

In separate clean browser contexts, the generated environment took 419 ms and the baked load took 78 ms. The largest cold callback gap was 434 ms in the default and 235 ms in the baked run. Shader preparation took 433 ms and 429 ms of elapsed time respectively, including the paint yield. The opening content paint was 536 ms for the default run, with the scene first submitted 1,553 ms after the module began. The matched 1440 × 900 images differed by a mean of 3.11 RGB levels per channel at the landing and 1.58 at the playground, with larger differences in reflective areas. This is why the generated lighting remains the default.

Verified the native sequence, reversal and return to rest, repeated collisions, direct Work link and reload, technology association selection, keyboard replay, mobile touch replay and overview, resize, reduced-motion and WebGL context-loss fallback. The 320 and 390 px mobile checks were emulated. The transfer remains a local illustration. No public ClipMe runtime is claimed.

The 1200 × 750 browser recordings use 60 FPS MP4 encoding. DevTools delivered 59.7 forward, 59.3 slow assembly, 55.0 reverse and 60.0 replay frames per second over intervals under 100 ms. Averages across entire clips, including unchanged holds and gaps, were 48.5, 50.8, 50.0 and 19.5 respectively. The encoder repeats frames to preserve the original recorded timing.
