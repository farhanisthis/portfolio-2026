export const FIN_COUNT = 48
export const stations = [7, 23, 39].map((fin) => fin / (FIN_COUNT - 1))
export const stationReveals = [0.65, 0.745, 0.83]
export const introductionStop = 0.365
export const journeyStop = 1

export const mix = (a: number, b: number, amount: number) => a + (b - a) * amount
export function ease(start: number, end: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

export function getPose(progress: number) {
  return {
    progress,
    opening: ease(0.025, 0.315, progress),
    path: ease(0.435, 0.92, progress),
    identityDeparture: ease(0.425, 0.58, progress),
    advance: Math.max(0, Math.min(1, (progress - 0.54) / 0.41)),
  }
}

export type Pose = ReturnType<typeof getPose>
