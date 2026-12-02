const clamp = (value: number) => Math.max(0, Math.min(1, value))
const mix = (start: number, end: number, amount: number) => start + (end - start) * amount
const ease = (start: number, end: number, value: number) => {
  const fraction = clamp((value - start) / (end - start))
  return fraction * fraction * (3 - 2 * fraction)
}

export const introductionStop = 0.37
export const journeyStop = 0.93
export const landings = [0.31, 0.495, 0.68]
export const journeyLeft = 0.19
export const journeyRight = 0.94

type Corners = [number, number, number, number, number, number, number, number]

export function readFolds(progress: number) {
  const opening = ease(0.035, 0.29, progress)
  const moveToPath = ease(0.48, 0.72, progress)
  const top = mix(0.37, 0.121, opening)
  const bottom = mix(0.602, 0.882, opening)
  const lengths = landings.map((_, index) => ease(0.61 + index * 0.045, 0.78 + index * 0.053, progress))
  const ends = lengths.map((length) => mix(0.174, journeyRight, length))
  return {
    progress,
    opening,
    moveToPath,
    top,
    bottom,
    introRight: 1 - ease(0.495, 0.635, progress),
    ends,
    phase: progress < 0.29 ? 'Opening' : progress <= 0.48 ? 'Introduction' : progress < journeyStop ? 'Unfolding the path' : 'Learning path',
  }
}

export type FoldState = ReturnType<typeof readFolds>

export function foldPanel(state: FoldState, index: number): { corners: Corners; depth: number } {
  const segment = index % landings.length
  const upper = index < landings.length
  const left = 0.038 + segment * 0.307
  const right = left + 0.303
  const edge = upper ? state.top : state.bottom
  const outside = upper ? 0.037 : 0.965
  const skew = upper ? 0.027 : -0.025
  const start: Corners = [left + skew, outside, right + skew, outside, left, edge, right, edge]
  const landing = landings[segment]
  const spineEnd = landings[segment + 1] ?? 0.874
  const end = state.ends[segment]
  const settled: Corners = upper
    ? [0.13, landing - 0.015, Math.max(0.16, end - 0.011), landing - 0.015, 0.153, landing + 0.016, end, landing + 0.016]
    : [0.118, landing - 0.014, 0.118, spineEnd, 0.153, landing + 0.016, 0.153, spineEnd - 0.022]

  const corners = start.map((coordinate, corner) => mix(coordinate, settled[corner], state.moveToPath)) as Corners
  const depth = mix(0.19 - state.opening * 0.045, upper ? 0.014 : 0.02, state.moveToPath)
  return { corners, depth }
}

export function journeyRow(state: FoldState, index: number) {
  const { corners } = foldPanel(state, index)
  const aligned = ease(0.69 + index * 0.031, 0.748 + index * 0.049, state.progress)
  const label = ease(0.585 + index * 0.032, 0.668 + index * 0.036, state.progress)
  return {
    edge: mix(journeyLeft, Math.max(journeyLeft, corners[6]), aligned),
    label,
    x: mix(corners[4] + 0.013, journeyLeft, state.moveToPath),
    y: corners[5] + 0.014,
  }
}
