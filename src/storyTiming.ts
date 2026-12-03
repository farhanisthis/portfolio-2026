import { ease } from './path'
import { galleryEnd, projectSpacing, projectStops, stops } from './story'

export function storyShape(beat: number) {
  const galleryProgress = Math.max(0, Math.min(projectStops.length - 1, (beat - stops.work) / projectSpacing))
  const project = Math.floor(galleryProgress)
  return {
    recent: ease(2.68, 3.49, beat),
    gather: ease(3.91, 4.60, beat),
    approach: ease(4.38, 5.30, beat),
    gallery: ease(5.72, 6.85, beat),
    focus: project + ease(.20, .80, galleryProgress - project),
    modules: ease(galleryEnd - .15, 12.81, beat),
    closing: ease(13.25, 14.80, beat),
  }
}

export type StoryShape = ReturnType<typeof storyShape>
