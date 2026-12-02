import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { studyPose } from './studies'

gsap.registerPlugin(ScrollTrigger)

export function useMotion(animated: boolean) {
  const track = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const pose = useRef(studyPose(0))
  const invalidate = useRef<(() => void) | null>(null)

  useLayoutEffect(() => {
    if (!animated || !track.current || !stage.current) return
    const surface = stage.current
    const scroller = track.current
    function update(progress: number) {
      pose.current = studyPose(progress)
      surface.toggleAttribute('data-opened', progress >= 0.47)
      surface.toggleAttribute('data-reading', progress >= 0.47 && progress <= 0.75)
      invalidate.current?.()
    }
    const trigger = ScrollTrigger.create({
      trigger: scroller,
      start: 0,
      end: () => scroller.clientHeight - surface.clientHeight,
      onRefresh: (self) => update(self.progress),
      onUpdate: (self) => update(self.progress),
    })
    update(trigger.progress)
    return () => {
      trigger.kill()
      surface.removeAttribute('data-opened')
      surface.removeAttribute('data-reading')
    }
  }, [animated])

  return { track, stage, pose, invalidate }
}

export type Motion = ReturnType<typeof useMotion>
