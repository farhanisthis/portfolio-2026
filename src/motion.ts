import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { getPose, stationReveals } from './path'

gsap.registerPlugin(ScrollTrigger)

export function useMotion(animated: boolean) {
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
    function update(progress: number) {
      pose.current = getPose(progress)
      surface.dataset.progress = progress.toFixed(5)
      surface.toggleAttribute('data-opened', progress >= 0.315)
      surface.toggleAttribute('data-aperture', progress >= 0.15)
      surface.toggleAttribute('data-reading', progress >= 0.315 && progress <= 0.435)
      surface.toggleAttribute('data-journey', progress >= 0.565)
      stationReveals.forEach((reveal, index) => {
        surface.toggleAttribute(`data-station-${index}`, progress >= reveal)
      })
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
      surface.removeAttribute('data-opened')
      surface.removeAttribute('data-aperture')
      surface.removeAttribute('data-reading')
      surface.removeAttribute('data-journey')
      stationReveals.forEach((_, index) => surface.removeAttribute(`data-station-${index}`))
    }
  }, [animated])

  return { track, stage, pose, invalidate, synchronize, skipEntrance }
}

export type Motion = ReturnType<typeof useMotion>
