import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function useMotion(enabled: boolean) {
  const stage = useRef<HTMLDivElement>(null)
  const scene = useRef({ pitch: 0.17, yaw: -0.28, depth: 8.25, assembly: 0, open: 0, lift: -0.06, shade: 0, phase: 0, display: 0 })
  const progress = useRef(0)

  useEffect(() => {
    if (!enabled) return
    const chapters = [...document.querySelectorAll<HTMLElement>('[data-chapter]')]
    const portfolio = stage.current?.parentElement
    if (!portfolio) return
    let starts: number[] = []
    let links: HTMLAnchorElement[] = []
    const timeline = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } })
    timeline
      .to(scene.current, { depth: 7.55, yaw: -0.09, pitch: 0.14, duration: 0.38 }, 0.07)
      .to(scene.current, { assembly: 1, depth: 8.75, lift: 0.03, duration: 0.29 }, 0.65)
      .to(scene.current, { shade: 1, duration: 0.33 }, 0.67)
      .to(scene.current, { assembly: 0, depth: 7.8, yaw: 0, duration: 0.31 }, 0.96)
      .to(scene.current, { open: 1, lift: -0.26, depth: 8.95, pitch: 0.29, yaw: -0.16, duration: 0.39 }, 1.61)
      .to(scene.current, { shade: 0, duration: 0.28 }, 1.73)
      .to(scene.current, { open: 0, lift: -0.04, depth: 8.15, pitch: 0.19, yaw: -0.07, duration: 0.45 }, 2.23)

    const trigger = ScrollTrigger.create({
      trigger: chapters[0],
      endTrigger: chapters[chapters.length - 1],
      start: 0,
      end: 'bottom bottom',
      onUpdate: update,
      onRefresh: measure,
    })

    function measure(self: ScrollTrigger) {
      const header = portfolio?.querySelector('.site-header')?.getBoundingClientRect().height ?? 0
      starts = chapters.map((chapter) => chapter.offsetTop - header)
      links = [...(portfolio?.querySelectorAll<HTMLAnchorElement>('.chapter-index a') ?? [])]
      update(self)
    }

    function update(self: ScrollTrigger) {
      if (starts.length === 0) return
      const scroll = self.scroll()
      const firstAhead = starts.findIndex((start) => start > scroll)
      const index = firstAhead === -1 ? chapters.length - 1 : Math.max(0, firstAhead - 1)
      const start = starts[index]
      const next = starts[index + 1]
      const end = next ?? self.end
      const fraction = gsap.utils.clamp(0, 1, (scroll - start) / Math.max(1, end - start))
      const time = index + fraction * (next === undefined ? 0.7 : 1)
      timeline.seek(time)
      scene.current.phase = index
      scene.current.display = time < 0.23 ? 0 : time < 0.94 ? 1 : time < 1.83 ? 2 : 3
      progress.current = self.progress
      portfolio?.style.setProperty('--dark', String(scene.current.shade))
      if (portfolio) portfolio.dataset.tone = scene.current.shade >= 0.5 ? 'dark' : 'light'
      links.forEach((link, linkIndex) => {
        if (linkIndex === index) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      })
      document.documentElement.style.setProperty('--page-progress', String(self.progress))
    }

    measure(trigger)
    return () => {
      trigger.kill()
      timeline.progress(0).kill()
      portfolio.style.removeProperty('--dark')
      delete portfolio.dataset.tone
      document.documentElement.style.removeProperty('--page-progress')
    }
  }, [enabled])

  return { scene, stage, progress }
}

export type Motion = ReturnType<typeof useMotion>
