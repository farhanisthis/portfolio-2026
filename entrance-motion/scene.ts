import './motion.css'
import { chapters, duration, phaseIndex, defaults, hingeSimulation, fallDelay, fallDuration, periodFlight, loadProgress, clamp, mix, smooth } from './physics'
import type { Point, Physics } from './physics'
import { frameImpact } from './frame-impact'
import type { Study } from './frame-impact'
import { cableTrack } from './escape'
import { wordmarkPath } from './wordmark-path'
import { glyphCutout, tittleBounds } from './tittle'
import { drawTrackGuides } from './orbit-guides'
import { createGlyphMesh } from './glyph-mesh'
import { measureGlyphSpacing, sampleGlyphInk, transformedInk } from './ink-geometry'

export async function loadEntranceFont() {
  const heading = document.querySelector<HTMLElement>('#name')!
  const fontStyle = getComputedStyle(heading)
  const font = fontStyle.fontWeight + ' ' + fontStyle.fontSize + ' ' + fontStyle.fontFamily
  await document.fonts.load(font, heading.textContent!)
  await document.fonts.ready
}

export function createEntranceScene() {
  const black = document.querySelector<HTMLElement>('#black')!
  const svg = document.querySelector<SVGSVGElement>('#rails')!
  const paths = [...svg.querySelectorAll('path')]
  const caret = document.querySelector<HTMLElement>('#caret')!
  const tittle = document.querySelector<HTMLElement>('#i-tittle')!
  const fallingPeriod = document.querySelector<HTMLElement>('#falling-period')!
  const surface = document.querySelector<HTMLCanvasElement>('#surface')!
  const elastic = document.querySelector<HTMLCanvasElement>('#elastic')!
  const mesh = elastic.getContext('2d')!
  const guides = document.querySelector<HTMLCanvasElement>('#orbit-guides')
  const guideContext = guides?.getContext('2d')
  const source = document.createElement('canvas')
  const raster = source.getContext('2d')!
  const glyphMesh = createGlyphMesh()
  const title = document.querySelector<HTMLElement>('#name')!
  const dot = title.querySelector<HTMLElement>('span')!
  dot.classList.add('preview-period')
  const name = document.createElement('span')
  name.className = 'preview-name'
  name.textContent = title.firstChild!.textContent
  title.firstChild!.replaceWith(name)
  const targets = [...document.querySelectorAll<HTMLElement>(
    '.mast-row, .intro-text > p, .text-links, .workspace-photo, #work > .section-heading, #clipme, #smartcollege',
  )]
  const measureRange = (node: Node, end: number) => {
    const range = document.createRange()
    range.setStart(node, 0)
    range.setEnd(node, end)
    return range.getBoundingClientRect()
  }
  type Studies = { frame: Study; wordmark: Study }
  function prepare(settings: Physics, studies: Studies) {
    const view = { x: innerWidth, y: innerHeight }
    const center = { x: view.x / 2, y: view.y / 2 }
    const dpr = Math.min(2, devicePixelRatio || 1)
    svg.setAttribute('viewBox', '0 0 ' + view.x + ' ' + view.y)
    elastic.width = Math.round(view.x * dpr)
    elastic.height = Math.round(view.y * dpr)
    if (guides) { guides.width = elastic.width; guides.height = elastic.height }
    const box = title.getBoundingClientRect()
    const text = name.textContent!
    const node = name.firstChild!
    const style = getComputedStyle(title)
    const fontSize = parseFloat(style.fontSize)
    const face = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
    const setupFont = () => {
      raster.font = face
      raster.fontKerning = 'normal'
      if ('letterSpacing' in raster) raster.letterSpacing = style.letterSpacing
    }
    const marker = document.createElement('span')
    marker.style.cssText = 'display:inline-block;width:0;height:0'
    title.append(marker)
    const baseline = marker.getBoundingClientRect().bottom
    marker.remove()
    const nameWidth = measureRange(node, text.length).width
    setupFont()
    const glyphs = raster.measureText(text)
    const ascent = glyphs.actualBoundingBoxAscent
    const descent = glyphs.actualBoundingBoxDescent
    const inkWidth = glyphs.actualBoundingBoxRight + glyphs.actualBoundingBoxLeft
    const destination = {
      x: box.left + (glyphs.actualBoundingBoxRight - glyphs.actualBoundingBoxLeft) / 2,
      y: baseline + (descent - ascent) / 2,
    }
    const dotBox = dot.getBoundingClientRect()
    const dotShape = raster.measureText('.')
    const periodSize = { x: dotShape.actualBoundingBoxRight + dotShape.actualBoundingBoxLeft,
      y: dotShape.actualBoundingBoxDescent + dotShape.actualBoundingBoxAscent }
    const dotCenter = {
      x: dotBox.left + (dotShape.actualBoundingBoxRight - dotShape.actualBoundingBoxLeft) / 2,
      y: baseline + (dotShape.actualBoundingBoxDescent - dotShape.actualBoundingBoxAscent) / 2,
    }
    const nameSpan = Math.max(inkWidth, dotBox.right - box.left)
    const glyphHeight = ascent + descent
    const horizontalPadding = Math.max(40, Math.min(104, view.x * .08))
    const verticalPadding = Math.max(32, Math.min(90, view.y * .105, view.x * .12))
    // Keep the opened side rods in the viewport so the lower cable can begin and continue travelling left.
    const availableWidth = view.x * mix(.86, .938, smooth((view.x - 420) / 180))
    const openScale = (availableWidth - horizontalPadding - 2 * verticalPadding) / (nameSpan + 2 * glyphHeight)
    const startScale = Math.min(1.24, view.x * .72 / nameSpan, view.y * .23 / glyphHeight, openScale)
    const half = {
      x: (nameSpan * startScale + horizontalPadding) / 2,
      y: (glyphHeight * startScale + verticalPadding) / 2,
    }
    const padding = 4
    const textureWidth = inkWidth + 2 * padding
    const textureHeight = ascent + descent + 2 * padding
    const textureDensity = 2
    source.width = Math.ceil(textureWidth * textureDensity)
    source.height = Math.ceil(textureHeight * textureDensity)
    raster.setTransform(textureDensity, 0, 0, textureDensity, 0, 0)
    setupFont()
    raster.fillStyle = '#fff'
    raster.fillText(text, padding + glyphs.actualBoundingBoxLeft, padding + ascent)
    glyphMesh?.update(source, view.x, view.y, dpr)
    const glyphRaster = raster.getImageData(0, 0, source.width, source.height)
    const dotInk = tittleBounds(glyphRaster, textureDensity, fontSize)
    const tittleBox = {
      ...dotInk,
      left: box.left - padding - glyphs.actualBoundingBoxLeft + dotInk.left,
      top: baseline - padding - ascent + dotInk.top,
    }
    const tittleCenter = { x: tittleBox.left + tittleBox.width / 2, y: tittleBox.top + tittleBox.height / 2 }
    const cutout = glyphCutout(name.getBoundingClientRect(), tittleBox)
    const tittleContact = {
      x: tittleCenter.x + Math.min(tittleBox.width * .24, (dotCenter.x - tittleCenter.x) * .3),
      y: tittleBox.top - (dotShape.actualBoundingBoxAscent + dotShape.actualBoundingBoxDescent) / 2,
    }
    const stops = [...text].map((_, index) => measureRange(node, index + 1).right - box.left)
    const textStart = name.getBoundingClientRect().left - box.left
    const glyphAnchors = [...text].map((glyph, index) => {
      const left = index === 0 ? textStart : stops[index - 1]
      return { glyph, u: clamp(((left + stops[index]) / 2 + padding + glyphs.actualBoundingBoxLeft) / textureWidth) }
    })
    const glyphInk = guides ? sampleGlyphInk(glyphRaster, glyphAnchors) : []
    const hinge = hingeSimulation(settings)
    const frame = frameImpact(center, half, studies.frame)
    const cables = [cableTrack(view, half, true, settings.tension), cableTrack(view, half, false, settings.tension)]
    const wordmark = wordmarkPath(view, center, destination, textureWidth, startScale, settings.drag, textureHeight)
    const contact = { x: dotCenter.x, y: baseline + dotShape.actualBoundingBoxDescent }
    const wave = createImpact(contact, view, settings.impact)
    const revealTargets = targets.map(node => {
      const rect = node.getBoundingClientRect()
      return { node, arrival: wave.distance(rect.left + rect.width * .42, rect.top + Math.min(38, rect.height * .45)) }
    })
    svg.setAttribute('stroke-width', '3.4')
    return { view, center, dpr, box, fontSize, nameWidth, destination, dotCenter, periodSize, tittleBox, tittleCenter, tittleContact, cutout, half, startScale,
      textureWidth, textureHeight, stops, glyphAnchors, glyphInk, hinge, frame, cables, wordmark, wave, revealTargets }
  }
  function createImpact(origin: Point, view: Point, fluidity: number) {
    const context = surface.getContext('2d')!
    const ratio = Math.min(.48, 490 / view.x, 430 / view.y)
    const w = surface.width = Math.ceil(view.x * ratio)
    const h = surface.height = Math.ceil(view.y * ratio)
    // A shaped front in polar space preserves a single seed at the period.
    const distance = (x: number, y: number) => {
      const dx = x - origin.x
      const dy = y - origin.y
      const radius = Math.hypot(dx, dy)
      const angle = Math.atan2(dy, dx)
      const lobes = .08 * Math.cos(angle * 3 + .75) + .048 * Math.sin(angle * 5 - radius * .008)
        + .024 * Math.cos(angle * 8 + radius * .012)
      return radius * (1 + fluidity * lobes * smooth(radius / 290))
    }
    const field = new Float32Array(w * h)
    let maximum = 0
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const d = distance((x + .5) * view.x / w, (y + .5) * view.y / h)
        field[y * w + x] = d
        maximum = Math.max(maximum, d)
      }
    }
    const pixels = context.createImageData(w, h)
    const bytes = new Uint32Array(pixels.data.buffer)
    return {
      distance, maximum,
      draw(front: number) {
        for (let i = 0; i < field.length; i++) {
          const delta = field[i] - front
          const alpha = clamp((delta + 3) / 7)
          const rim = Math.floor(42 * Math.max(0, 1 - Math.abs(delta - 1) / 4))
          bytes[i] = (Math.round(alpha * 255) << 24) | (rim << 16) | (rim << 8) | rim
        }
        context.putImageData(pixels, 0, 0)
      },
    }
  }
  const xy = (p: Point) => p.x.toFixed(2) + ' ' + p.y.toFixed(2)
  const line = (index: number, a: Point, b: Point) => paths[index].setAttribute('d', 'M' + xy(a) + ' L' + xy(b))
  function curve(index: number, nodes: Point[]) {
    let shape = 'M' + xy(nodes[0])
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i]
      const b = nodes[i + 1]
      const previous = nodes[i - 1] ?? a
      const next = nodes[i + 2] ?? b
      shape += ' C' + xy({ x: a.x + (b.x - previous.x) / 6, y: a.y + (b.y - previous.y) / 6 })
        + ' ' + xy({ x: b.x - (next.x - a.x) / 6, y: b.y - (next.y - a.y) / 6 }) + ' ' + xy(b)
    }
    paths[index].setAttribute('d', shape)
  }
  function rod(index: number, pivot: Point, outward: Point, length: number, angle: number) {
    const d = Math.hypot(outward.x, outward.y)
    const x = outward.x / d
    const y = outward.y / d
    const side = index === 2 ? -1 : 1
    line(index, pivot, {
      x: pivot.x + length * (x * Math.sin(angle) + side * y * Math.cos(angle)),
      y: pivot.y + length * (y * Math.sin(angle) - side * x * Math.cos(angle)),
    })
  }
  let settings = { ...defaults }
  let studies: Studies = { frame: 'C', wordmark: 'C' }
  let debugMode = false
  let inspectFrame = false
  let lastInspection: { minimum: number; intersections: number; minRadius: number } | undefined
  let model = prepare(settings, studies)
  let time = 0
  const periodStart = chapters.find(chapter => chapter.id === 'period')!.start
  function paintElastic(t: number, rails: Point[][]) {
    const { wordmark, textureWidth: w, textureHeight: h, dpr, view } = model
    const band = Math.min(1.8, w / 142)
    mesh.setTransform(dpr, 0, 0, dpr, 0, 0)
    mesh.clearRect(0, 0, view.x, view.y)
    const count = Math.ceil(w / band)
    // The linked vertices share edges. The inside of a tight bend compresses before the strokes can fold over.
    const columns = Array.from({length: count + 1}, (_, i) => {
      const u = i / count
      const sample = wordmark.at(t, u)
      const from = wordmark.at(t, u - .010)
      const to = wordmark.at(t, u + .010)
      const ax = sample.x - from.x, ay = sample.y - from.y
      const bx = to.x - sample.x, by = to.y - sample.y
      const dx = to.x - from.x, dy = to.y - from.y
      const length = Math.max(.001, Math.hypot(dx, dy))
      const stretch = length / (.020 * w)
      const strength = studies.wordmark === 'A' ? .07 : studies.wordmark === 'B' ? .21 : .13
      const height = h / 2 * sample.normalScale * Math.max(.91, Math.min(1.09, (sample.normalScale / stretch) ** (strength * settings.elasticity)))
      const curve = Math.atan2(ax * by - ay * bx, ax * bx + ay * by)
      const radius = length * .5 / Math.max(.00001, Math.abs(curve))
      const inside = Math.min(height, radius * .72)
      const upper = curve < 0 ? inside : height
      const lower = curve > 0 ? inside : height
      const nx = -dy / length, ny = dx / length
      return { u, radius, upper: { x: sample.x - nx * upper, y: sample.y - ny * upper },
        lower: { x: sample.x + nx * lower, y: sample.y + ny * lower } }
    })
    if (glyphMesh) mesh.drawImage(glyphMesh.draw(columns), 0, 0, view.x, view.y)
    else {
      const width = w / count
      for (let i = 0; i < count; i++) {
        const a = columns[i], b = columns[i + 1]
        const dx = (b.upper.x - a.upper.x) / width, dy = (b.upper.y - a.upper.y) / width
        mesh.setTransform(dpr * dx, dpr * dy, dpr * (a.lower.x - a.upper.x) / h, dpr * (a.lower.y - a.upper.y) / h, dpr * a.upper.x, dpr * a.upper.y)
        mesh.drawImage(source, i * width * 2, 0, width * 2, source.height, 0, 0, width, h)
      }
    }
    if (debugMode || inspectFrame) {
      const ink = transformedInk(model.glyphInk, columns)
      const spacing = measureGlyphSpacing(ink)
      lastInspection = { ...spacing, minRadius: Math.min(...columns.map(c => c.radius)) }
      if (debugMode && guideContext) drawTrackGuides(guideContext, view, dpr, wordmark, model.glyphAnchors, t, rails, columns, ink, lastInspection)
    }
  }
  function draw(seconds: number, loading?: number) {
    time = Math.min(duration, Math.max(0, seconds))
    const phase = chapters[phaseIndex(time)]
    const elapsed = time - phase.start
    const u = clamp(elapsed / phase.duration)
    const { center, half, box, destination, startScale, stops, hinge, frame, cables, wave, revealTargets, dotCenter } = model
    const x0 = center.x - half.x
    const x1 = center.x + half.x
    const impact = phase.id === 'impact' && time < duration
    const complete = time >= duration
    const moving = phase.id === 'escape'
    const nameVisible = ['typing', 'hold', 'hinges', 'period', 'impact'].includes(phase.id)
    const centered = ['typing', 'hold', 'hinges'].includes(phase.id)
    const angle = phase.id === 'hinges' ? hinge(elapsed) : 0
    const periodVisible = phase.id === 'period' || phase.id === 'impact'
    black.hidden = impact || complete
    surface.hidden = !impact
    elastic.hidden = !moving
    if (guides) guides.hidden = !moving || !debugMode
    caret.hidden = phase.id !== 'typing' || u > .99
    title.toggleAttribute('data-preview-title', !complete && nameVisible)
    title.toggleAttribute('data-impact-title', impact)
    title.style.transformOrigin = (destination.x - box.left) + 'px ' + (destination.y - box.top) + 'px'
    title.style.transform = centered
      ? 'translate(' + (center.x - destination.x) + 'px,' + (center.y - destination.y) + 'px) scale(' + startScale + ')' : ''
    title.style.clipPath = ''
    name.style.visibility = ''
    const periodInFlight = periodVisible && !complete && (!impact || u < .78)
    dot.style.visibility = periodVisible && !periodInFlight ? '' : 'hidden'
    fallingPeriod.hidden = !periodInFlight
    for (const path of paths) path.removeAttribute('d')
    if (phase.id === 'loading') {
      line(0, { x: x0, y: center.y }, { x: mix(x0 + 4, x1, (loading ?? loadProgress(elapsed))), y: center.y })
    }
    if (phase.id === 'enclosure') {
      const { edges, compressed } = frame(elapsed)
      if (compressed) curve(0, edges[0])
      else edges.forEach((edge, index) => curve(index, edge))
    }
    if (['typing', 'hold', 'hinges'].includes(phase.id)) {
      const top = center.y - half.y
      const floor = center.y + half.y
      line(0, { x: x0, y: top }, { x: x1, y: top })
      line(1, { x: x0, y: floor }, { x: x1, y: floor })
      rod(2, { x: x0, y: floor }, { x: -1, y: 0 }, half.y * 2, angle)
      rod(3, { x: x1, y: floor }, { x: 1, y: 0 }, half.y * 2, angle)
    }
    if (phase.id === 'typing') {
      const beats = [.06, .15, .24, .33, .42, .51, .58, .69, .81, .91]
      const count = beats.filter(beat => u >= beat).length
      const width = stops[count - 1] ?? 0
      name.style.visibility = count === 0 ? 'hidden' : ''
      title.style.clipPath = count === 0 ? '' : 'inset(-15px ' + (box.width - width - .65) + 'px -15px -15px)'
      caret.hidden = count >= stops.length
      caret.style.height = (model.fontSize * .69 * startScale) + 'px'
      caret.style.transform = 'translate(' + (center.x + (box.left + width - destination.x) * startScale + 2)
        + 'px,' + (center.y - model.fontSize * .34 * startScale) + 'px)'
    }
    if (moving) {
      const rails = cables.map(sample => sample(elapsed))
      rails.forEach((rail, index) => curve(index, rail))
      paintElastic(elapsed, rails)
    }
    const front = impact ? mix(5, wave.maximum + 22, .13 * u + .87 * u ** 2.18) : -5
    const replaceTittle = periodVisible && !complete
    tittle.hidden = !replaceTittle
    name.style.clipPath = replaceTittle ? model.cutout : ''
    if (replaceTittle) {
      const fall = time - periodStart - fallDelay
      const { x, y, tittleHit, rotation } = periodFlight(fall, -26, model.tittleContact, dotCenter, model.periodSize, settings.rebound)
      fallingPeriod.style.cssText = 'width:' + model.periodSize.x + 'px;height:' + model.periodSize.y + 'px;transform:translate(' +
        x + 'px,' + y + 'px) translate(-50%,-50%) rotate(' + rotation + 'rad)'
      const shape = tittleHit ? smooth((fall - fallDuration) / .062) : 0
      const pulse = tittleHit ? (1 - smooth((fall - fallDuration) / .082)) * shape : 0
      const { tittleBox: bounds, tittleCenter: point } = model
      const roundSize = Math.min(bounds.width, bounds.height)
      const squareSize = Math.sqrt(bounds.width * bounds.height)
      const native = impact ? smooth((u - .67) / .33) : 0
      const width = mix(mix(roundSize, squareSize, shape), bounds.width, native) * (1 + .11 * pulse)
      const height = mix(mix(roundSize, squareSize, shape), bounds.height, native) * (1 - .14 * pulse)
      const ink = impact ? smooth((front - wave.distance(point.x, point.y) + 2) / 9) : 0
      tittle.style.cssText = 'left:' + (point.x - width / 2) + 'px;top:' + (point.y - height / 2 + pulse) +
        'px;width:' + width + 'px;height:' + height + 'px;border-radius:' + (1 - shape) * 50 +
        '%;background:color-mix(in srgb, white, var(--ink) ' + ink * 100 + '%)'
    }
    if (impact) {
      wave.draw(front)
      let leading = 0
      let trailing = model.nameWidth
      for (let i = 0; i < 10; i++) {
        const x = (leading + trailing) / 2
        if (wave.distance(box.left + x, destination.y) > front) leading = x
        else trailing = x
      }
      title.style.setProperty('--ink-edge', leading + 'px')
    }
    for (const { node, arrival } of revealTargets) {
      const settle = smooth((front - arrival + 10) / 55)
      node.style.translate = impact ? '0 ' + (1 - settle) * 7 + 'px' : ''
      node.style.scale = impact && node.matches('img') ? String(mix(.985, 1, settle)) : ''
      node.style.opacity = impact ? String(mix(.86, 1, settle)) : ''
    }
  }
  function retune(next: Physics, variants = studies) {
    studies = variants
    settings = next
    // Measure the natural, untransformed composition before rebuilding fixed-step caches.
    title.style.transform = ''
    title.style.clipPath = ''
    name.style.clipPath = ''
    for (const node of targets) {
      node.style.translate = ''
      node.style.scale = ''
    }
    model = prepare(settings, studies)
    draw(time)
  }
  return {
    draw, retune,
    resize() { retune(settings) },
    showOrbit(visible: boolean) { debugMode = visible; draw(time) },
    inspect(seconds: number) {
      inspectFrame = true
      lastInspection = undefined
      try { draw(seconds); return lastInspection }
      finally { inspectFrame = false }
    },
    dispose() {
      draw(duration)
      elastic.width = elastic.height = 1
      surface.width = surface.height = 1
      glyphMesh?.dispose()
    },
  }
}
