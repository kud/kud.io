"use client"

import { useEffect, useState } from "react"
import type { ComponentType } from "react"

// cmdk and the launcher panel stay out of every route's first load. The
// trigger fetches them once the page has gone quiet, so ⌘K opens at once and
// what is typed straight after it lands in the field.
type Panel = ComponentType<{ onClose: () => void }>

let loadedPanel: Panel | null = null

const getLoadedPanel = () => loadedPanel

export const preloadLauncherPanel = (): Promise<Panel> =>
  import("./launcher").then((mod) => (loadedPanel = mod.LauncherPanel))

// Not next/dynamic: a chunk that fails to load (offline, or a tab left open
// across a deploy) would throw while rendering and replace the whole page with
// the error screen. Here search stays shut and the next opening tries again.
export const Launcher = ({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) => {
  const [Panel, setPanel] = useState<Panel | null>(getLoadedPanel)

  useEffect(() => {
    if (!open || Panel) return
    let current = true
    preloadLauncherPanel().then(
      (panel) => {
        if (current) setPanel(() => panel)
      },
      () => {
        if (current) onOpenChange(false)
      },
    )
    return () => {
      current = false
    }
  }, [open, Panel, onOpenChange])

  return open && Panel ? <Panel onClose={() => onOpenChange(false)} /> : null
}
