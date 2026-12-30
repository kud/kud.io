// Preview-only glide reader kept separate from BlogMorphPreview so
// PostMorphLink never pulls the preview banner or its CSS module into
// production blog bundles.

export const GLIDE_KEY = "kud.blog-morph-preview"
export const GLIDE_VALUES = ["now", "glide"] as const
export type Glide = (typeof GLIDE_VALUES)[number]

export const isGlide = (value: string | null): value is Glide =>
  (GLIDE_VALUES as readonly string[]).includes(value ?? "")

export const readStoredGlide = (): Glide | null => {
  const query = new URLSearchParams(window.location.search).get("glide")
  if (isGlide(query)) return query
  try {
    const stored = window.localStorage.getItem(GLIDE_KEY)
    return isGlide(stored) ? stored : null
  } catch {
    return null
  }
}

// "none" when the preview banner says now (no glide), otherwise undefined.
// Always undefined in production where BlogMorphPreview is not mounted.
export const readGlide = (): "none" | undefined => {
  if (process.env.NODE_ENV === "production") return undefined
  return typeof window !== "undefined" && readStoredGlide() === "now"
    ? "none"
    : undefined
}
