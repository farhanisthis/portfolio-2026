export const studies = ['ribbon', 'strata', 'origami'] as const
export type Study = typeof studies[number]

export const studyLabels: Record<Study, string> = {
  ribbon: 'A · Parametric ribbon',
  strata: 'B · Layered sculpture',
  origami: 'C · Computational origami',
}

export const introductionStop = 0.55

const clamp = (value: number) => Math.max(0, Math.min(1, value))
export const lerp = (a: number, b: number, value: number) => a + (b - a) * value
const ease = (start: number, end: number, progress: number) => {
  const t = clamp((progress - start) / (end - start))
  return t * t * (3 - 2 * t)
}

export function studyPose(progress: number) {
  return {
    open: ease(0.06, 0.47, progress),
    travel: ease(0.68, 1, progress),
  }
}

export type Pose = ReturnType<typeof studyPose>
