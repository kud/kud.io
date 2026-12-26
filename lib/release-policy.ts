// Whether /projects may render with no release at all instead of failing.
// Yes for the guard builds that set RELEASES_BEST_EFFORT, and for a Vercel
// preview, which builds with no token and ships nothing; never for production.
// No imports, so `node --test` can load it directly.
export const releasesBestEffort = (env: Record<string, string | undefined>) =>
  env.RELEASES_BEST_EFFORT === "1" || env.VERCEL_ENV === "preview"
