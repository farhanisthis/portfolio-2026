import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { journeyLeft, journeyRight, journeyRow, landings, readFolds } from './folds'

gsap.registerPlugin(ScrollTrigger)

export function useMotion(enabled: boolean) {
  const track = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const pose = useRef(readFolds(0))
  const invalidate = useRef<(() => void) | null>(null)

  useLayoutEffect(() => {
    if (!enabled || !track.current || !stage.current) return
    const element = track.current
    const surface = stage.current

    function update(progress: number) {
      const state = readFolds(progress)
      pose.current = state
      surface.style.setProperty('--fold-top', `${state.top * 100}%`)
      surface.style.setProperty('--fold-bottom', `${(1 - state.bottom) * 100}%`)
      surface.style.setProperty('--fold-inset', `${state.inset * 100}%`)
      surface.style.setProperty('--fold-band', `${state.band * 100}%`)
      surface.style.setProperty('--intro-right', `${(1 - state.introRight) * 100}%`)
      landings.forEach((_, index) => {
        const row = journeyRow(state, index)
        if (index === 0) {
          const headingClip = (journeyRight - row.edge) / (journeyRight - journeyLeft)
          surface.style.setProperty('--path-heading-right', `${headingClip * 100}%`)
        }
        surface.style.setProperty(`--row-${index}-right`, `${(1 - row.edge) * 100}%`)
        surface.style.setProperty(`--year-${index}-right`, `${(1 - row.label) * 100}%`)
        surface.style.setProperty(`--year-${index}-x`, `${row.x * 100}%`)
        surface.style.setProperty(`--year-${index}-y`, `${row.y * 100}%`)
      })
      surface.style.setProperty('--scroll-progress', String(progress))
      surface.toggleAttribute('data-intro-readable', progress >= 0.29 && progress <= 0.495)
      surface.toggleAttribute('data-path-visible', progress >= 0.65)
      invalidate.current?.()
    }

    const trigger = ScrollTrigger.create({
      trigger: element,
      start: 0,
      end: () => element.clientHeight - surface.clientHeight,
      onRefresh: (self) => update(self.progress),
      onUpdate: (self) => update(self.progress),
    })
    update(trigger.progress)
    return () => {
      trigger.kill()
      surface.removeAttribute('style')
      surface.removeAttribute('data-intro-readable')
      surface.removeAttribute('data-path-visible')
    }
  }, [enabled])

  return { track, stage, pose, invalidate }
}

export type Motion = ReturnType<typeof useMotion>
