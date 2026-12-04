// Reading time for a dossier. The blog's rule counts words alone (220 a minute),
// which undercounts a piece whose figures are read, not skimmed: each chart has
// a finding to take in, a graphic to follow and a key (an illustration's frames are the graphic). So a figure is counted as
// 45 seconds, on top of the words around it. The fences themselves hold no
// prose and are taken out of the word count. Rounded up, never below a minute.
const WORDS_PER_MINUTE = 220
const SECONDS_PER_FIGURE = 45

// A chart or illustration fence is one line of its own, and its body (empty, or one line) never
// holds a closing fence, so two fences in a row stay two.
const FENCE = /^```(?:chart|illustration)[^\n]*\n(?:(?!```)[^\n]*\n)*```[ \t]*$/gm

export const dossierFigures = (body: string) => body.match(FENCE)?.length ?? 0

export const dossierReadingMinutes = (body: string) => {
  const prose = body.replace(FENCE, " ").trim()
  const words = prose === "" ? 0 : prose.split(/\s+/).length
  const seconds = (words / WORDS_PER_MINUTE) * 60 + dossierFigures(body) * SECONDS_PER_FIGURE
  return Math.max(1, Math.ceil(seconds / 60))
}
