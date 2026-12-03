import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ease, getPose, stationReveals, uncoil } from './path'
import { chapterAt, lastBeat, projectAt, projectStops } from './story'
import { storyShape } from './storyTiming'

gsap.registerPlugin(ScrollTrigger)

export function useMotion(animated: boolean, selectProject: (index: number) => void) {
  const track = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const pose = useRef(getPose(0))
  const invalidate = useRef<(() => void) | null>(null)
  const synchronize = useRef<(() => void) | null>(null)
  const skipEntrance = useRef<(() => boolean) | null>(null)

  useLayoutEffect(() => {
    if (!animated || !track.current || !stage.current) return
    const surface = stage.current
    const scroller = track.current
    let lastProject = -1
    const panels = surface.querySelectorAll<HTMLElement>('[data-story-panel]')
    function update(progress: number) {
      const current = getPose(progress)
      pose.current = current
      const { beat } = current
      const chapter = chapterAt(beat)
      surface.dataset.progress = progress.toFixed(5)
      surface.dataset.chapter = chapter
      surface.toggleAttribute('data-reading', current.progress <= 0.105)
      surface.toggleAttribute('data-journey', chapter === 'beginnings' && uncoil(0.12, current) > 0.8 && current.atmosphere > 0.58)
      surface.toggleAttribute('data-recent', beat >= 3.04)
      surface.toggleAttribute('data-ivory', (current.atmosphere > 0.54 && beat < 6.36) || chapter === 'learning')
      panels.forEach(panel => {
        panel.inert = panel.dataset.storyPanel !== chapter
      })
      stationReveals.forEach((reveal, index) => {
        surface.toggleAttribute(`data-station-${index}`, chapter === 'beginnings' && beat < 3.04 && current.progress >= reveal)
      })
      const lateHold = 1 - ease(3.78, 3.98, beat)
      surface.style.setProperty('--late-0', String(ease(3.05, 3.34, beat) * lateHold))
      surface.style.setProperty('--late-1', String(ease(3.27, 3.57, beat) * lateHold))
      const shape = storyShape(beat)
      const approach = 1 - ease(.12, .63, shape.gallery)
      const skills = 1 - ease(.04, .32, shape.closing)
      for (let index = 0; index < 3; index++) {
        surface.style.setProperty(`--step-${index}`, String(ease(.17 + index * .13, .64 + index * .13, shape.approach) * approach))
        surface.style.setProperty(`--skill-${index}`, String(ease(.23 + index * .13, .66 + index * .13, shape.modules) * skills))
      }
      const project = projectAt(beat)
      const distance = Math.abs(beat - projectStops[project])
      const projectReveal = beat > projectStops.at(-1)! ? 1 : 1 - ease(.19, .47, distance)
      const gallery = 1 - ease(11.50, 11.94, beat)
      surface.style.setProperty('--project-reveal', String(projectReveal * gallery))
      surface.style.setProperty('--approach-heading', String(ease(4.48, 4.74, beat) * approach))
      surface.style.setProperty('--work-heading', String(ease(6.36, 6.62, beat) * gallery))
      surface.style.setProperty('--learning-heading', String(ease(11.95, 12.23, beat) * skills))
      surface.style.setProperty('--closing', String(ease(.48, .99, shape.closing)))
      if (project !== lastProject) {
        lastProject = project
        selectProject(project)
      }
      invalidate.current?.()
    }
    const trigger = ScrollTrigger.create({
      trigger: scroller,
      start: 0,
      end: () => scroller.clientHeight - surface.clientHeight,
      onRefresh: (self) => update(self.progress),
      onUpdate: (self) => update(self.progress),
    })
    synchronize.current = () => update(Math.min(1, window.scrollY / Math.max(1, scroller.clientHeight - surface.clientHeight)))
    update(trigger.progress)
    return () => {
      trigger.kill()
      synchronize.current = null
      delete surface.dataset.progress
      delete surface.dataset.chapter
      surface.removeAttribute('data-recent')
      surface.removeAttribute('data-reading')
      surface.removeAttribute('data-journey')
      surface.removeAttribute('data-ivory')
      stationReveals.forEach((_, index) => surface.removeAttribute(`data-station-${index}`))
      panels.forEach(panel => { panel.inert = false })
    }
  }, [animated, selectProject])

  function goToBeat(beat: number) {
    if (!track.current || !stage.current) return
    const distance = track.current.clientHeight - stage.current.clientHeight
    scrollTo(0, beat / lastBeat * distance)
    synchronize.current?.()
  }

  return { track, stage, pose, invalidate, synchronize, skipEntrance, goToBeat }
}

export type Motion = ReturnType<typeof useMotion>
