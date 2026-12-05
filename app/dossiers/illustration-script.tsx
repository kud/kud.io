"use client"

import { useEffect } from "react"

// The one script of a dossier's illustrations. Each figure is four stills without it (and with reduced motion).
// With motion this puts the clip on the stage once 60 % of the figure is in view, plays it once, pauses it
// off-screen, drives Pause and Replay (WCAG 2.2.2), and follows the step, the callouts and the noise playhead from
// the clip's own time. When the clip ends it stays on its last frame, which is still 4. The text, the stills
// and the callouts are already in the page; nothing depends on this running.
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}

export const IllustrationScript = () => {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const stops: (() => void)[] = []
    document.querySelectorAll<HTMLElement>("figure.ill").forEach((fig) => {
      const steps: [number, number][] = JSON.parse(fig.dataset.steps ?? "[]")
      const still: number[] = JSON.parse(fig.dataset.stillTimes ?? "[]")
      const from: (number | null)[] = JSON.parse(fig.dataset.from ?? "[]")
      const stage = fig.querySelector<HTMLElement>(".ill-stills")
      const lis = [...fig.querySelectorAll<HTMLElement>(".ill-stills > li")]
      const texts = [...fig.querySelectorAll<HTMLElement>(".ill-steps > li")]
      const ticks = [...fig.querySelectorAll<HTMLElement>(".ill-ticks i")]
      const playhead = fig.querySelector<SVGLineElement>(".ill-ph")
      const [pause, replay] = [...fig.querySelectorAll<HTMLButtonElement>("button[data-act]")]
      if (!stage || !steps.length) return
      fig.classList.add("is-live")
      playhead?.removeAttribute("hidden")
      if (pause) pause.hidden = false
      if (replay) replay.hidden = false
      let video: HTMLVideoElement | undefined
      let frame = 0
      let inView = false
      let held = false // paused by the visitor
      let ended = false

      // The step, the progress and the labels at clip time t.
      const show = (t: number) => {
        const k = steps.findIndex(([a, b]) => t >= a && t < b)
        const step = k < 0 ? (t < steps[0][0] ? 0 : steps.length - 1) : k
        const last = step === steps.length - 1
        const [a, b] = steps[step]
        const lo = Math.max(a, (still[step] ?? a) - 1.0, from[step] ?? 0)
        const alpha = smooth((t - lo - 0.25) / 0.35) * (last ? 1 : smooth((Math.min(b, (still[step] ?? b) + 0.9) - t) / 0.25))
        lis.forEach((li, i) => {
          li.classList.toggle("is-active", i === step)
          const svg = li.querySelector<SVGElement>(".ill-callouts")
          if (svg) svg.style.opacity = i === step ? String(alpha) : "0"
        })
        texts.forEach((li, i) => li.classList.toggle("is-active", i === step))
        ticks.forEach((el, i) => el.style.setProperty("--p", String(clamp((t - steps[i][0]) / (steps[i][1] - steps[i][0])))))
        playhead?.setAttribute("transform", `translate(${(t / Number(fig.dataset.duration)) * 358} 0)`)
      }
      const tick = () => {
        if (video) show(video.currentTime)
        frame = requestAnimationFrame(tick)
      }
      const start = () => {
        if (!video) {
          video = document.createElement("video")
          video.muted = true
          video.playsInline = true
          video.preload = "none"
          video.setAttribute("aria-hidden", "true")
          video.poster = fig.dataset.poster ?? ""
          for (const [src, type] of [[fig.dataset.webm, 'video/webm; codecs="vp9"'], [fig.dataset.mp4, "video/mp4"]] as const) {
            const source = document.createElement("source")
            source.src = src ?? ""
            source.type = type
            video.append(source)
          }
          video.addEventListener("ended", () => {
            ended = true
            cancelAnimationFrame(frame)
            show(Number(fig.dataset.duration))
          })
          stage.prepend(video)
          fig.classList.add("has-video")
        }
        ended = false
        void video.play().then(() => (frame = requestAnimationFrame(tick)), () => undefined)
      }
      show(still[0] ?? 0)
      const io = new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting
          if (inView && !video) start()
          else if (video && inView && !held && !ended && video.paused) start()
          else if (video && !inView) { video.pause(); cancelAnimationFrame(frame) }
        },
        { threshold: 0.6 },
      )
      io.observe(fig)
      pause?.addEventListener("click", () => {
        if (!video) return start()
        if (video.paused) { held = false; pause.textContent = "Pause"; if (ended) { video.currentTime = 0 } start() }
        else { held = true; pause.textContent = "Play"; video.pause(); cancelAnimationFrame(frame) }
      })
      replay?.addEventListener("click", () => {
        held = false
        if (pause) pause.textContent = "Pause"
        if (video) video.currentTime = 0
        start()
      })
      stops.push(() => { io.disconnect(); cancelAnimationFrame(frame) })
    })
    return () => stops.forEach((stop) => stop())
  }, [])
  return null
}
