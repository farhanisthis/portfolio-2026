export function randomSequence() {
  let state = 70321
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function scatterPoint(next: () => number) {
  const angle = next() * Math.PI * 2
  const radius = next() ** 1.22
  const z = (next() - 0.5) * 7.8
  const x = Math.cos(angle) * radius
  return {
    x: x * 7.1 + z * 0.16,
    y: Math.sin(angle) * radius * 3.35 + x * 0.52,
    z,
    seed: next(),
  }
}
