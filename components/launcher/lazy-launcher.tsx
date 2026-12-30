"use client"

import dynamic from "next/dynamic"

// Load cmdk and the launcher panel on demand when the user opens search (⌘K or
// the trigger button), keeping the heavy command palette out of the initial
// bundle on every route.
const LauncherPanel = dynamic(
  () => import("./launcher").then((mod) => mod.LauncherPanel),
  { ssr: false },
)

export const Launcher = ({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) => (open ? <LauncherPanel onClose={() => onOpenChange(false)} /> : null)
