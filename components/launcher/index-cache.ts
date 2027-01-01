import type { LauncherIndex } from "@/lib/launcher-index"
import type { MessageDraft } from "./message-form"

// Shared index cache and message-form trigger state kept outside launcher.tsx
// so lightweight triggers (LauncherTrigger, ContactLink) never pull cmdk or the
// full launcher dialog into the initial client bundle.
let cachedIndex: LauncherIndex | null = null
let pendingIndex: Promise<LauncherIndex> | null = null

// A way in that skips the list (components/contact-link.tsx): the next panel
// to open starts on the message form, with this topic picked.
let pendingMessage: { topic: MessageDraft["topic"] } | null = null

export const getCachedLauncherIndex = (): LauncherIndex | null => cachedIndex

export const getPendingMessage = (): { topic: MessageDraft["topic"] } | null =>
  pendingMessage

export const clearPendingMessage = () => {
  pendingMessage = null
}

export const openOnMessage = (topic: MessageDraft["topic"] = null) => {
  pendingMessage = { topic }
}

export const preloadLauncherIndex = (): Promise<LauncherIndex> => {
  if (cachedIndex) return Promise.resolve(cachedIndex)
  pendingIndex ??= fetch("/api/launcher")
    .then((res) => {
      if (!res.ok) throw new Error(`launcher index: ${res.status}`)
      return res.json() as Promise<LauncherIndex>
    })
    .then((index) => (cachedIndex = index))
    .catch((error: unknown) => {
      pendingIndex = null
      throw error
    })
  return pendingIndex
}
