import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function useMotion(enabled: boolean) {
  const stage = useRef<HTMLDivElement>(null)
  const scene = useRef({ pitch: -0.67, yaw: -0.38, roll: -0.28, depth: 8.9, spread: 0, lift: 0, turn: 0, shade: 0, phase: 0 })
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
      .to(scene.current, { depth: 7.85, pitch: -0.57, yaw: 0.06, roll: -0.18, turn: 0.21, duration: 0.5 }, 0.06)
      .to(scene.current, { depth: 9.7, pitch: -0.19, yaw: 0.24, roll: 0.05, spread: 0.85, lift: -0.16, turn: 0.02, duration: 0.36 }, 0.62)
      .to(scene.current, { shade: 1, duration: 0.32 }, 0.72)
      .to(scene.current, { spread: 0, lift: 0, pitch: -0.34, yaw: -0.22, depth: 8.85, duration: 0.54 }, 1.06)
      .to(scene.current, { spread: -0.75, depth: 9.5, pitch: -0.47, yaw: 0.36, roll: 0.7, turn: 0.29, duration: 0.42 }, 1.65)
      .to(scene.current, { shade: 0, duration: 0.28 }, 1.73)
      .to(scene.current, { spread: 0, roll: 0.89, yaw: 0.18, depth: 8.55, turn: 0.08, duration: 0.65 }, 2.05)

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
