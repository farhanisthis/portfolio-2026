import './motion.css'
import { chapters, duration, phaseIndex, defaults, hingeSimulation, fallDelay, fallDuration, periodFlight, loadProgress, loadingHalfWidth, cursorReturnDuration, latchHold, clamp, mix, smooth } from './physics'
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
    '.mast-row, .intro-text > p, .text-links, .workspace-media, #work > .section-heading, #clipme, #smartcollege',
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
    const width = textureWidth * startScale
    const height = textureHeight * startScale
    const x = center.x - width / 2
    const blurBand = Math.max(12, height * .25)
    const nameReveal = { x, width, height, blurBand, end: x + width + blurBand }
    const textureDensity = 2
    source.width = Math.ceil(textureWidth * textureDensity)
    source.height = Math.ceil(textureHeight * textureDensity)
    raster.setTransform(textureDensity, 0, 0, textureDensity, 0, 0)
    setupFont()
    raster.fillStyle = '#fff'
    raster.fillText(text, padding + glyphs.actualBoundingBoxLeft, padding + ascent)
    const dotInk = tittleBounds(raster.getImageData(0, 0, source.width, source.height), textureDensity, fontSize)
    const dotRadius = Math.min(dotInk.width, dotInk.height) / 2
    raster.clearRect(dotInk.left - .6, dotInk.top - .6, dotInk.width + 1.2, dotInk.height + 1.2)
    raster.beginPath()
    raster.arc(dotInk.left + dotInk.width / 2, dotInk.top + dotInk.height / 2, dotRadius, 0, 2 * Math.PI)
    raster.fill()
    glyphMesh?.update(source, view.x, view.y, dpr)
    const tittleBox = {
      ...dotInk,
      left: box.left - padding - glyphs.actualBoundingBoxLeft + dotInk.left,
      top: baseline - padding - ascent + dotInk.top,
    }
    const tittleCenter = { x: tittleBox.left + tittleBox.width / 2, y: tittleBox.top + tittleBox.height / 2 }
    const cutout = glyphCutout(name.getBoundingClientRect(), tittleBox)
    const tittleContact = {
      x: tittleCenter.x + Math.min(tittleBox.width * .24, (dotCenter.x - tittleCenter.x) * .3),
      y: tittleCenter.y - dotRadius - periodSize.y / 2,
    }
    const stops = [...text].map((_, index) => measureRange(node, index + 1).right - box.left)
    const textStart = name.getBoundingClientRect().left - box.left
    const glyphAnchors = [...text].map((glyph, index) => {
      const left = index === 0 ? textStart : stops[index - 1]
      return { glyph, u: clamp(((left + stops[index]) / 2 + padding + glyphs.actualBoundingBoxLeft) / textureWidth) }
    })
    const glyphInk = guides ? sampleGlyphInk(raster.getImageData(0, 0, source.width, source.height), glyphAnchors) : []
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
      textureWidth, textureHeight, nameReveal, glyphAnchors, glyphInk, hinge, frame, cables, wordmark, wave, revealTargets }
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
      // Phase changes with distance so the outline evolves as it expands from the first contact.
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
          const alpha = smooth((delta + 2) / 5)
          bytes[i] = Math.round(alpha * 255) << 24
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
      // Blend into the curvature limit before reaching it, so adjacent strips cannot hit a hard crease.
      const limit = radius * .72
      const blend = height * .16
      const excess = clamp((height - limit + blend) / (2 * blend))
      const inside = excess === 1 ? limit : height - blend * excess ** 2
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
  function paintRevealCursor(x: number, height: number, motion: number) {
    caret.style.height = height + 'px'
    caret.style.transform = 'translate(' + x + 'px,' + (model.center.y - height / 2) + 'px)'
    caret.style.setProperty('--trail-offset', -12 * motion + 'px')
    caret.style.setProperty('--trail-opacity', String(.7 * Math.abs(motion)))
  }

  function paintNameReveal(progress: number) {
    const { center, view, dpr, nameReveal: { x, width, height, blurBand, end } } = model
    const y = center.y - height / 2
    const front = mix(x - 2, end, smooth(progress))
    mesh.setTransform(dpr, 0, 0, dpr, 0, 0)
    mesh.clearRect(0, 0, view.x, view.y)
    // The moving mask fades from blurred ink into the sharp raster behind the line.
    mesh.save()
    mesh.beginPath()
    mesh.rect(x - 8, y - 8, Math.max(0, front - x + 8), height + 16)
    mesh.clip()
    mesh.drawImage(source, x, y, width, height)
    const mask = mesh.createLinearGradient(front - blurBand, 0, front, 0)
    mask.addColorStop(0, 'transparent')
    mask.addColorStop(1, 'black')
    mesh.globalCompositeOperation = 'destination-out'
    mesh.fillStyle = mask
    mesh.fillRect(front - blurBand, y - 8, blurBand, height + 16)
    mesh.beginPath()
    mesh.rect(front - blurBand, y - 8, blurBand, height + 16)
    mesh.clip()
    mesh.globalCompositeOperation = 'destination-over'
    mesh.globalAlpha = .83
    mesh.filter = 'blur(' + 3.2 * dpr + 'px)'
    mesh.drawImage(source, x, y, width, height)
    mesh.restore()
    paintRevealCursor(front, height, 2.4 * progress * (1 - progress))
  }

  function draw(seconds: number, loading?: number) {
    time = Math.min(duration, Math.max(0, seconds))
    const phase = chapters[phaseIndex(time)]
    const elapsed = time - phase.start
    const u = clamp(elapsed / phase.duration)
    const { center, half, box, destination, startScale, hinge, frame, cables, wave, revealTargets, dotCenter } = model
    const x0 = center.x - half.x
    const x1 = center.x + half.x
    const impact = phase.id === 'impact' && time < duration
    const complete = time >= duration
    const moving = phase.id === 'escape'
    const typing = phase.id === 'typing'
    const releasing = phase.id === 'hold'
    const latchContact = cursorReturnDuration
    const leftHingeLead = latchHold - latchContact - .025
    const centered = phase.id === 'hold' || phase.id === 'hinges'
    const angle = phase.id === 'hinges' ? hinge(elapsed) : 0
    const periodVisible = phase.id === 'period' || phase.id === 'impact'
    black.hidden = impact || complete
    surface.hidden = !impact
    elastic.hidden = !moving && !typing
    if (guides) guides.hidden = !moving || !debugMode
    caret.hidden = !typing && (!releasing || elapsed >= latchContact)
    title.toggleAttribute('data-preview-title', !complete && (centered || periodVisible))
    title.toggleAttribute('data-impact-title', impact)
    title.style.transformOrigin = (destination.x - box.left) + 'px ' + (destination.y - box.top) + 'px'
    title.style.transform = centered
      ? 'translate(' + (center.x - destination.x) + 'px,' + (center.y - destination.y) + 'px) scale(' + startScale + ')' : ''
    const periodInFlight = periodVisible && !complete && (!impact || u < .78)
    dot.style.visibility = periodVisible && !periodInFlight ? '' : 'hidden'
    fallingPeriod.hidden = !periodInFlight
    for (const path of paths) path.removeAttribute('d')
    if (phase.id === 'loading') {
      const narrow = loadingHalfWidth(half.x)
      line(0, { x: center.x - narrow, y: center.y }, { x: center.x - narrow + mix(4, 2 * narrow, loading ?? loadProgress(elapsed)), y: center.y })
    }
    if (phase.id === 'enclosure') {
      const { edges, compressed } = frame(elapsed)
      if (compressed) curve(0, edges[0])
      else edges.forEach((edge, index) => curve(index, edge))
    }
    if (['typing', 'hold', 'hinges'].includes(phase.id)) {
      const top = center.y - half.y
      const floor = center.y + half.y
      if (releasing && elapsed >= latchContact) {
        // Contact releases the left latch. The pulse travels along the top rail to the right latch.
        const pulse = 1.35 * (elapsed - latchContact) / (phase.duration - latchContact)
        const flex = Math.min(8, half.y * .12)
        curve(0, Array.from({ length: 32 }, (_, i) => {
          const along = i / 31
          const distance = pulse - along
          const wave = Math.sin(Math.PI * clamp(distance / .35)) ** 2
          return { x: mix(x0, x1, along), y: top - flex * wave * Math.sin(Math.PI * along) }
        }))
      } else line(0, { x: x0, y: top }, { x: x1, y: top })
      line(1, { x: x0, y: floor }, { x: x1, y: floor })
      const leftAngle = phase.id === 'hinges' ? hinge(elapsed + leftHingeLead)
        : releasing ? hinge(Math.max(0, elapsed - latchContact - .025)) : 0
      rod(2, { x: x0, y: floor }, { x: -1, y: 0 }, half.y * 2, leftAngle)
      rod(3, { x: x1, y: floor }, { x: 1, y: 0 }, half.y * 2, angle)
      if (releasing && elapsed < latchContact) {
        const progress = elapsed / latchContact
        const travel = smooth(progress)
        const { end, height } = model.nameReveal
        paintRevealCursor(mix(end, x0, travel), mix(height, half.y * 2, travel), -4 * progress * (1 - progress))
      }
    }
    if (typing) paintNameReveal(u)
    if (moving) {
      const rails = cables.map(sample => sample(elapsed))
      rails.forEach((rail, index) => curve(index, rail))
      paintElastic(elapsed, rails)
    }
    const front = impact ? mix(5, wave.maximum + 22, u * (.23 + u * (1.46 - .69 * u))) : -5
    const replaceTittle = (centered || periodVisible) && !complete
    tittle.hidden = !replaceTittle
    name.style.clipPath = replaceTittle ? model.cutout : ''
    if (replaceTittle) {
      const fall = time - periodStart - fallDelay
      const { x, y, tittleHit, rotation } = periodFlight(fall, -26, model.tittleContact, dotCenter, model.periodSize, settings.rebound)
      fallingPeriod.style.cssText = 'width:' + model.periodSize.x + 'px;height:' + model.periodSize.y + 'px;transform:translate(' +
        x + 'px,' + y + 'px) translate(-50%,-50%) rotate(' + rotation + 'rad)'
      const shape = tittleHit ? smooth((fall - fallDuration) / .062) : 0
      const pulse = tittleHit ? (1 - smooth((fall - fallDuration) / .082)) * shape : 0
      const { tittleBox: bounds, tittleCenter } = model
      const point = centered ? { x: center.x + (tittleCenter.x - destination.x) * startScale,
        y: center.y + (tittleCenter.y - destination.y) * startScale } : tittleCenter
      const roundSize = Math.min(bounds.width, bounds.height) * (centered ? startScale : 1)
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
