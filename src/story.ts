export const stops = {
  arrival: 0,
  beginnings: 2.45,
  recent: 3.55,
  approach: 5.38,
  work: 6.9,
  learning: 12.88,
  contact: 14.8,
} as const

export const lastBeat = 15.45
export const openingJourneyEnd = 2.78
export const galleryEnd = 11.68
export const projectSpacing = 0.86
export const projectStops = Array.from({ length: 6 }, (_, index) => stops.work + index * projectSpacing)

export const chapterIds = ['arrival', 'beginnings', 'approach', 'work', 'learning', 'contact'] as const
export type ChapterId = typeof chapterIds[number]

export function chapterAt(beat: number): ChapterId {
  if (beat < 1.40) return 'arrival'
  if (beat < 4.48) return 'beginnings'
  if (beat < 6.36) return 'approach'
  if (beat < 11.95) return 'work'
  if (beat < 13.76) return 'learning'
  return 'contact'
}

export function projectAt(beat: number) {
  return Math.max(0, Math.min(projectStops.length - 1, Math.round((beat - stops.work) / projectSpacing)))
}
