import type { Vector3 } from 'three'
import { ease, journeyDepth, mix } from './path'
import { galleryEnd, projectSpacing, projectStops, stops } from './story'

export const pieceCount = 6
const turn = Math.PI * 2
export const branchCenters = [-4.35, 0, 4.35]
export const laterStations = [-3.4, 3.05] as const
export const skillAnchors = [[-4.35, .95], [3.65, 1.36], [-1.85, -1.70]] as const
const branchEnds = [[-6.47, .19], [6.63, -1.27], [2.91, -2.59]] as const
const branchBends = [[-.50, -1.08], [.76, -.86], [1.25, -1.21]] as const
const exhibits = [
  [3.35, .02, 1.38, .76, 1.05],
  [3.15, .21, 1.30, 1.07, .88],
  [3.28, -.13, 1.34, .87, 1.23],
  [3.20, .10, 1.38, .93, .92],
  [2.82, .42, 1.29, 1.24, .81],
  [3.21, .15, 1.28, .96, 1.12],
] as const

export function exhibitPosition(index: number) {
  const [x, y, depth] = exhibits[index]
  return { x, y, z: journeyDepth + depth - index * 1.32 }
}

export function lateBay(x: number) {
  const left = Math.exp(-(((x - laterStations[0]) / 1.13) ** 2))
  const right = Math.exp(-(((x - laterStations[1]) / 1.32) ** 2))
  return {
    y: -1.56 + .50 * Math.tanh((x + 2.1) * .65) - .46 * left - .57 * right,
    z: journeyDepth - .17 * x + .88 * Math.tanh(x * .41),
    recess: left + right,
  }
}

export function storyShape(beat: number) {
  const galleryProgress = Math.max(0, Math.min(projectStops.length - 1, (beat - stops.work) / projectSpacing))
  const project = Math.floor(galleryProgress)
  return {
    recent: ease(2.68, 3.49, beat),
    knot: ease(3.88, 4.57, beat) * (1 - ease(6.18, 6.63, beat)),
    separate: ease(4.56, 5.32, beat) * (1 - ease(5.61, 6.09, beat)),
    gallery: ease(6.03, 6.85, beat),
    focus: project + ease(.20, .80, galleryProgress - project),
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
    const bay = lateBay(x)
    const shoulder = Math.sin(lateral * 1.28)
    const lip = lateral ** 4
    target.x = mix(target.x, x, shape.recent)
    target.y = mix(target.y, bay.y + shoulder * (.30 + .23 * Math.tanh(x)) * layer + lip * (.36 - .39 * bay.recess) + gauge + depth, shape.recent)
    target.z = mix(target.z, bay.z + shoulder * (1.03 - .28 * bay.recess) * layer + depth - lip * .36, shape.recent)
  }
  if (shape.knot > 0) {
    const angle = u * (turn - .15) - .48
    const radius = 2.58 + .79 * Math.cos(angle * 3) + .18 * Math.sin(angle * 2)
    const fold = angle * 2.1 + .7
    const radial = radius + lateral * Math.cos(fold) * .81 * layer
    target.x = mix(target.x, radial * Math.cos(angle), shape.knot)
    target.y = mix(target.y, -.32 + radial * Math.sin(angle) * .73 + gauge, shape.knot)
    target.z = mix(target.z, journeyDepth + 1.43 * Math.sin(angle * 3) + depth + lateral * Math.sin(fold) * .81, shape.knot)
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
    const [centerX, centerY, centerZ, curl, span] = exhibits[piece]
    const cut = 2 * t - 1
    const lift = Math.abs(cut) ** (piece === 1 ? 2.3 : 3.3)
    const x = mix(3.43 + sweep * 1.94, centerX, active)
    const sill = piece === 1 ? -2.24 : -1.83
    const y = mix(-2.64 + Math.sin(piece * 1.55) * .21, centerY + (inner ? 1.65 : sill), active)
    const z = journeyDepth - piece * 1.32 + mix(-.98, centerZ, active)
    const length = mix(1.15, 2.64 * span, active)
    const sweepWidth = mix(.18, .23 + .27 * Math.sin(t * Math.PI), active) * layer * lateral
    const roll = cut * .75 + sweep * .97
    target.x = mix(target.x, x + cut * length + sweepWidth * .21, shape.gallery)
    target.y = mix(target.y, y + lift * curl * (inner ? -.69 : .87) + sweepWidth * Math.sin(roll) + gauge, shape.gallery)
    target.z = mix(target.z, z + cut * (piece % 2 ? -.42 : .36) + sweepWidth * Math.cos(roll), shape.gallery)
  }
  if (shape.modules > 0) {
    const group = Math.floor(piece / 2)
    const strand = ((piece % 2) + t) / 2
    const turnOut = Math.sin(strand * 2.15)
    const [endX, endY] = branchEnds[group]
    const [bendX, bendY] = branchBends[group]
    const x = mix(-.40, endX, strand) + turnOut * bendX
    const y = mix(-.79, endY, strand) + turnOut * bendY
    const width = lateral * layer * (.19 + .39 * Math.sin(Math.PI * strand))
    target.x = mix(target.x, x + width * .35, shape.modules)
    target.y = mix(target.y, y + width * Math.cos(strand * 2.8) + gauge + depth, shape.modules)
    target.z = mix(target.z, journeyDepth + (group - 1) * strand * .85 + width * .68 + depth, shape.modules)
  }
  if (shape.closing > 0) {
    const lift = 1 - (1 - u) ** 4
    const span = u ** 1.75
    const width = lateral * layer * (.25 + .96 * Math.sin(Math.PI * u) ** .75)
    const roll = u * 3.65 - .52
    target.x = mix(target.x, -7.5 + 15.1 * span + width * Math.cos(roll), shape.closing)
    target.y = mix(target.y, -3.10 + 7.13 * lift - 1.15 * span + width * Math.sin(roll) + gauge + (inner ? -.83 : 0), shape.closing)
    target.z = mix(target.z, journeyDepth - 2.4 + 4.2 * u + width * .97 + (inner ? -1.46 : 0), shape.closing)
  }
}
