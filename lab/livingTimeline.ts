import { mix, smooth } from './studies'

export const livingStops = [0, .2, .4, .6, .8, 1]
export const livingPhases = ['Scatter', 'Formation', 'Transformation', 'Organization', 'Exhibition', 'Resolution']
const playback = [0, 2300, 7800, 15900, 22400, 27400]
const holdMs = [0, 1600, 4200, 2200, 2000]

export function playbackTime(progress: number) {
  if (progress === 1) return playback[5]
  const { from, t } = livingTime(progress)
  return t === 0 ? playback[from] : mix(playback[from] + holdMs[from], playback[from + 1], t)
}

export function playbackProgress(milliseconds: number) {
  const arrival = playback.findIndex(time => time > milliseconds)
  if (arrival < 0) return 1
  const from = Math.max(0, arrival - 1)
  const start = playback[from] + holdMs[from]
  return mix(livingStops[from], livingStops[arrival], Math.max(0, (milliseconds - start) / (playback[arrival] - start)))
}

export function livingTime(progress: number) {
  const time = Math.max(0, Math.min(5, progress * 5))
  const from = Math.min(4, Math.floor(time))
  return { from, t: time - from, hold: Math.round(time) }
}

export function deposition(layer: number) {
  return .58 + layer * .035
}

export function localReveal(progress: number, phase: number, layer = 0) {
  const age = progress * 5 - phase
  const arrival = phase === 1 ? .79 : deposition(layer) + .12
  return smooth(arrival, .995, 1 + age) * (phase === 5 ? 1 : 1 - smooth(.075, .25, age))
}
