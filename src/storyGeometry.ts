import type { Vector3 } from 'three'
import { ease, journeyDepth, mix } from './path'
import { galleryEnd, projectSpacing, projectStops, stops } from './story'

export const pieceCount = 6
const turn = Math.PI * 2
export const branchCenters = [-4.35, 0, 4.35]
export const laterStations = [-3.4, 3.05]

export function storyShape(beat: number) {
  return {
    recent: ease(2.68, 3.49, beat),
    knot: ease(3.88, 4.57, beat) * (1 - ease(6.18, 6.63, beat)),
    separate: ease(4.56, 5.32, beat) * (1 - ease(5.61, 6.09, beat)),
    gallery: ease(6.03, 6.85, beat),
    focus: Math.max(0, Math.min(projectStops.length - 1, (beat - stops.work) / projectSpacing)),
    modules: ease(galleryEnd - .15, 12.81, beat),
    closing: ease(13.34, 14.80, beat),
  }
}

export type StoryShape = ReturnType<typeof storyShape>

export function shapePiece(
  target: Vector3, shape: StoryShape, piece: number, t: number, lateral: number, height: number, inner: boolean,
) {
  const u = (piece + t) / pieceCount
  const depth = inner ? -0.22 : 0
  const gauge = height * (inner ? .056 : .075)
  const layer = inner ? .78 : 1
  if (shape.recent > 0) {
    const x = (u - .5) * 14.1
    const y = -1.31 - .67 * Math.cos(x * .88) + .28 * Math.sin(x * .71)
    target.x = mix(target.x, x, shape.recent)
    target.y = mix(target.y, y + lateral * .40 * layer + gauge + depth, shape.recent)
    target.z = mix(target.z, journeyDepth + lateral * .89 * layer + .55 * Math.sin(x) + depth, shape.recent)
  }
  if (shape.knot > 0) {
    const angle = u * (turn - .15) - .48
    const radius = 2.65 + .62 * Math.cos(angle * 3)
    const radial = radius + lateral * .73 * layer
    target.x = mix(target.x, radial * Math.cos(angle), shape.knot)
    target.y = mix(target.y, -.43 + radial * Math.sin(angle) * .71 + gauge, shape.knot)
    target.z = mix(target.z, journeyDepth + 1.12 * Math.sin(angle * 3) + depth + lateral * .43, shape.knot)
  }
  if (shape.separate > 0) {
    const group = Math.floor(piece / 2)
    const strand = ((piece % 2) + t) / 2
    const angle = strand * (3.30 + group * .39) - .38 + group * .32
    const radius = 1.13 + layer * lateral * .33
    const split = group === 1 ? (piece % 2 ? .19 : -.19) : 0
    target.x = mix(target.x, branchCenters[group] + Math.cos(angle) * radius + split, shape.separate)
    target.y = mix(target.y, -1.30 + Math.sin(angle) * radius * .56 + depth + gauge, shape.separate)
    target.z = mix(target.z, journeyDepth + (1.1 + group * .20) * Math.sin(strand * Math.PI) + lateral * .63, shape.separate)
  }
  if (shape.gallery > 0) {
    const offset = piece - shape.focus
    const active = 1 - ease(.12, .82, Math.abs(offset))
    const sweep = Math.tanh(offset * .65)
    const yaw = sweep * 1.21 + .04
    const x = 3.46 + sweep * 2.9
    const y = mix(-2.88 + Math.cos(offset) * .31, -.11, active)
    const z = journeyDepth + mix(-1.8 - Math.abs(offset) * .37, 1.45, active)
    const width = mix(.83, 2.95, active) * layer * (1 - .075 * Math.abs(2 * t - 1) ** 9)
    const height = mix(.35, 2.03, active)
    const localX = lateral * width
    const pleat = (1 - active) * .24 * Math.cos(t * Math.PI * 2)
    target.x = mix(target.x, x + Math.cos(yaw) * localX, shape.gallery)
    target.y = mix(target.y, y + (2 * t - 1) * height + depth + pleat * lateral, shape.gallery)
    target.z = mix(target.z, z + Math.sin(yaw) * localX + gauge + depth + .70 * lateral ** 4, shape.gallery)
  }
  if (shape.modules > 0) {
    const group = Math.floor(piece / 2)
    const branch = piece % 2
    const bend = Math.sin(t * Math.PI)
    const link = branch === 0
    const x = branchCenters[group] + (link ? (t - .5) * 4.39 : bend * (1.05 - group * .68))
    const y = link ? -2.12 - .12 * bend : -2.12 + t * (1.30 - group * .15) + .20 * bend
    const panel = lateral * layer * (link ? .14 + .23 * bend : .23 + .31 * bend)
    target.x = mix(target.x, x + (link ? 0 : panel), shape.modules)
    target.y = mix(target.y, y + (link ? panel : 0) + gauge + depth, shape.modules)
    target.z = mix(target.z, journeyDepth + t * .55 + panel * .57 + depth, shape.modules)
  }
  if (shape.closing > 0) {
    const angle = .62 + u * (turn - 1.34)
    const foldedWidth = (.68 + .27 * Math.sin(u * turn * 2)) * layer
    const offset = lateral * foldedWidth
    const curve = .38 * Math.cos(angle * 3 + .2)
    target.x = mix(target.x, (6.10 + offset + curve) * Math.cos(angle), shape.closing)
    target.y = mix(target.y, (3.14 + offset * .58) * Math.sin(angle) - .12 + gauge, shape.closing)
    target.z = mix(target.z, journeyDepth + .90 * Math.sin(angle * 2) + offset * .91 + depth, shape.closing)
  }
}
