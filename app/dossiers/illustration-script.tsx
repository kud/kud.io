"use client"

import { useEffect } from "react"
import { shouldAutoplay } from "@/lib/dossiers/illustrations/autoplay"

// The one script of a dossier's illustrations. The stylesheet has already chosen a figure's face with the query
// below: the stage with the clip's first frame, or (reduced motion, no script) the grid of four stills. This
// makes the <video> the first time it is wanted (60 % of the stage in view, or Play), so nothing is fetched for
// a clip before that; plays it once; pauses it off screen and resumes it only if it was playing; drives Play,
// Pause and Replay (WCAG 2.2.2); and follows the step, the callouts and the noise playhead from the clip's own
// time, on animation frames only while it plays. At the end the clip rests on its last frame. If the browser
// refuses to start it (Low Power Mode) the figure rests on its picture with Play; if the clip cannot be played
// at all the figure falls back to the grid. Everything a reader needs is in the page without this.
const MODE = "(prefers-reduced-motion: no-preference) and (scripting: enabled)"
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}

type Clip = {
  d: number
  steps: [number, number][]
  stills: number[]
  from: (number | null)[]
  until: (number | null)[]
  clips: [string, string][]
  size: [number, number]
}

export const IllustrationScript = () => {
  useEffect(() => {
    const motion = window.matchMedia(MODE).matches
    const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection
    const auto = shouldAutoplay({ reducedMotion: !motion, saveData: net?.saveData, effectiveType: net?.effectiveType })
    const stops: (() => void)[] = []
    document.querySelectorAll<HTMLElement>("figure.ill").forEach((fig) => {
      const c: Clip = JSON.parse(fig.dataset.clip ?? "{}")
      const stage = fig.querySelector<HTMLElement>(".ill-stage")
      const overlays = [...fig.querySelectorAll<SVGElement>(".ill-callouts")]
      const texts = [...fig.querySelectorAll<HTMLElement>(".ill-steps > li")]
      const ticks = [...fig.querySelectorAll<HTMLElement>(".ill-ticks i")]
      const playhead = fig.querySelector<SVGElement>(".ill-ph")
      const [play, replay] = [...fig.querySelectorAll<HTMLButtonElement>("button[data-act]")]
      if (!stage || !c.steps) return
      let video: HTMLVideoElement | undefined
      let frame = 0
      let wanted = false // playing, or would be if it were in view
      const off = new AbortController()
      fig.dataset.js = ""

      // The step, the progress and the labels at clip time t.
      const show = (t: number) => {
        let k = c.steps.findIndex(([a, b]) => t >= a && t < b)
        if (k < 0) k = t < c.steps[0][0] ? 0 : c.steps.length - 1
        const b = c.steps[k][1]
        const still = c.stills[k]
        const lo = Math.max(c.steps[k][0], still - 1, c.from[k] ?? 0)
        const hi = c.until[k] ?? (k === c.steps.length - 1 ? Infinity : Math.min(b, still + 0.9))
        const alpha = smooth((t - lo - 0.25) / 0.35) * smooth((hi - t) / 0.25)
        overlays.forEach((el, i) => (el.style.opacity = i === k ? String(alpha) : "0"))
        texts.forEach((li, i) => li.classList.toggle("is-active", i === k))
        ticks.forEach((el, i) => el.style.setProperty("--p", String(clamp((t - c.steps[i][0]) / (c.steps[i][1] - c.steps[i][0])))))
        if (playhead) playhead.style.transform = `translateX(${(t / c.d) * 358}px)`
      }
      const loop = () => {
        if (video) show(video.currentTime)
        frame = requestAnimationFrame(loop)
      }
      const rest = () => {
        cancelAnimationFrame(frame)
        if (video) show(video.currentTime)
      }
      const label = () => {
        if (play) play.textContent = wanted ? "Pause" : "Play"
      }
      // The clip cannot be played here: back to the four stills, for good.
      const fail = () => {
        cancelAnimationFrame(frame)
        io.disconnect()
        video?.remove()
        video = undefined
        fig.classList.remove("has-video")
        delete fig.dataset.player
        delete fig.dataset.js
        fig.dataset.static = ""
      }
      const start = () => {
        if (!video) {
          const v = (video = document.createElement("video"))
          v.muted = v.defaultMuted = v.playsInline = v.disablePictureInPicture = v.disableRemotePlayback = true
          v.preload = "none"
          v.setAttribute("aria-hidden", "true")
          ;[v.width, v.height] = c.size
          for (const [src, type] of c.clips) {
            const source = document.createElement("source")
            source.src = src
            source.type = type
            v.append(source)
          }
          v.lastChild?.addEventListener("error", fail)
          v.addEventListener("playing", () => {
            fig.classList.add("has-video")
            cancelAnimationFrame(frame)
            loop()
          })
          v.addEventListener("pause", rest)
          v.addEventListener("ended", () => {
            wanted = false
            label()
            rest()
          })
          stage.querySelector(".ill-poster")?.after(v)
        }
        wanted = true
        label()
        video.play().catch((error: Error) => {
          if (error.name === "NotAllowedError") {
            wanted = false
            label()
          } else if (error.name !== "AbortError") fail()
        })
      }
      const io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) video?.pause()
          else if (video ? wanted : auto) start()
        },
        { threshold: 0.6 },
      )
      io.observe(stage)
      // A visitor who asked for reduced motion sees the stills, and gets the clip by asking for it.
      const ask = () => {
        if (motion) return
        fig.dataset.player = ""
        stage.scrollIntoView({ block: "nearest" })
      }
      play?.addEventListener(
        "click",
        () => {
          if (wanted) {
            wanted = false
            label()
            return video?.pause()
          }
          ask()
          if (video?.ended) video.currentTime = 0
          start()
        },
        off,
      )
      replay?.addEventListener(
        "click",
        () => {
          ask()
          if (video) video.currentTime = 0
          start()
        },
        off,
      )
      stops.push(() => {
        off.abort()
        io.disconnect()
        cancelAnimationFrame(frame)
        video?.remove()
        fig.classList.remove("has-video")
      })
    })
    return () => stops.forEach((stop) => stop())
  }, [])
  return null
}
