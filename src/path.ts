import { lastBeat, openingJourneyEnd } from './story'

// Keep the existing milestone positions along the continuous path.
export const stations = [7 / 47, 23 / 47, 39 / 47]
export const stationReveals = [0.59, 0.73, 0.85]
export const journeyDepth = -14.3

export const mix = (a: number, b: number, amount: number) => a + (b - a) * amount
export function ease(start: number, end: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

export function getPose(master: number, opening = 1) {
  const beat = master * lastBeat
  const progress = Math.min(1, beat / openingJourneyEnd)
  return {
    master,
    beat,
    progress,
    opening,
    passage: ease(0.07, 0.29, progress) * (1 - ease(0.42, 0.67, progress)),
    travel: ease(0.10, 0.51, progress),
    arrival: ease(0.42, 0.61, progress),
    atmosphere: ease(0.34, 0.59, progress),
  }
}

export function uncoil(u: number, pose: Pose) {
  return ease(0.265 + u * 0.125, 0.54 + u * 0.14, pose.progress)
}

export function readingBay(index: number, pose: Pose) {
  return ease(stationReveals[index] - 0.15, stationReveals[index] + 0.055, pose.progress)
}

export type Pose = ReturnType<typeof getPose>
