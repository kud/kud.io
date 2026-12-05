// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// The motion vocabulary every scene shares (spec §5): minimum-jerk easing warped by the power
// 0.82, so a heavy load starts briskly and arrives slowly; a critically damped spring for what
// springs (no overshoot); camera keys eased between shots. Everything is pure in t.
import { THREE } from "./studio.ts"

export const V = (x, y, z) => new THREE.Vector3(x, y, z)
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const lerp = (a, b, u) => a + (b - a) * u
export const mj = (u) => { u = clamp(u); u = Math.pow(u, 0.82); return u * u * u * (10 - 15 * u + 6 * u * u) }
export const seg = (t, t0, t1) => mj((t - t0) / (t1 - t0))
// Linear-in-time progress, for a steady walk or a vehicle at constant speed.
export const ramp = (t, t0, t1) => clamp((t - t0) / (t1 - t0))
export const spring = (t, t0, w) => { const s = Math.max(0, t - t0) * w; return t < t0 ? 0 : 1 - (1 + s) * Math.exp(-s) }

// A camera looking at `target` from azimuth/elevation (degrees), `dist` metres away.
export const camAt = (target, dist, az = 38, el = 27, fov = 20) => {
  const a = az * Math.PI / 180, e = el * Math.PI / 180
  return { pos: target.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(dist)), target, fov }
}
// Camera shots [[t, cam], ...] eased between: it holds still while a mechanism acts.
export const cameraOf = (keys) => (t) => {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++
  const [t0, A] = keys[i], [t1, B] = keys[i + 1]
  const u = mj((t - t0) / (t1 - t0))
  return { pos: A.pos.clone().lerp(B.pos, u), target: A.target.clone().lerp(B.target, u), fov: lerp(A.fov, B.fov, u) }
}
