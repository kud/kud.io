// @ts-nocheck
// Render-page code: runs in headless Chromium through scripts/render-illustrations.mjs, never in Next or Node.
// Shared studio for every dossier scene: renderer, lights, clay materials,
// diorama plinth helpers, jittered accumulation. Scenes never set their own
// lights or palette, so the seven figures cannot drift apart.
import * as THREE from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js"
import { RenderPass } from "three/addons/postprocessing/RenderPass.js"
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js"
import { OutputPass } from "three/addons/postprocessing/OutputPass.js"

export { THREE }

// One backdrop for both themes: the render sits on a light studio plate.
export const BACKDROP = "#e9ebed"

const clay = (hex, rough = 0.86) => new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: 0 })

function hatchTexture(bg, line, pitch = 14, w = 2) {
  const c = document.createElement("canvas"); c.width = c.height = 128
  const g = c.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, 128, 128)
  g.strokeStyle = line; g.lineWidth = w
  for (let i = -128; i < 256; i += pitch) { g.beginPath(); g.moveTo(i, 128); g.lineTo(i + 128, 0); g.stroke() }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// Tight palette: five greys, one dark, one accent. Meaning never rests on hue:
// the moving part is also the only accent object and is named in the caption.
export const M = {
  white: clay("#f3f4f5"),
  light: clay("#dde1e4"),
  mid: clay("#b9c0c6"),
  steel: clay("#8e979f", 0.6),
  water: clay("#8e979f", 0.5), // the steel grey, a touch smoother: canal surface only
  rod: new THREE.MeshStandardMaterial({ color: "#d6dade", roughness: 0.32, metalness: 0.35 }),
  dark: clay("#3b434a", 0.9),
  glass: new THREE.MeshStandardMaterial({ color: "#56636e", roughness: 0.25, metalness: 0.1 }),
  road: clay("#c9ced2", 0.95),
  pave: clay("#e4e6e7", 0.95),
  earth: clay("#d3d6d8", 1),
  concrete: clay("#c6c9c8", 0.95),
  accent: clay("#3f7fc2", 0.7),
  accentLight: clay("#7fa9d8", 0.7),
  void: clay("#2a3138", 1),
}
export function cutMaterials() {
  const earthCut = new THREE.MeshStandardMaterial({ map: hatchTexture("#cfd3d6", "#b8bec3", 16, 2), roughness: 1 })
  const concreteCut = new THREE.MeshStandardMaterial({ map: hatchTexture("#bcc0c0", "#9aa0a3", 9, 2.2), roughness: 1 })
  const schematic = new THREE.MeshStandardMaterial({ map: hatchTexture("#a9c5e6", "#3f7fc2", 12, 3), roughness: 0.8 })
  return { earthCut, concreteCut, schematic }
}

export function rbox(w, h, d, mat, r = 0.04, seg = 3) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat)
  m.castShadow = m.receiveShadow = true
  return m
}
// Axis-aligned box from extents, optional per-face materials [+x,-x,+y,-y,+z,-z].
export function boxAt(x0, x1, y0, y1, z0, z1, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat)
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  m.castShadow = m.receiveShadow = true
  return m
}
export function cyl(rt, rb, h, mat, seg = 32) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat)
  m.castShadow = m.receiveShadow = true
  return m
}
// Rod between two points (rams, chain links' carrier, struts).
export function rodBetween(mesh, a, b) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length()
  mesh.position.copy(a).addScaledVector(d, 0.5)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())
  mesh.scale.set(1, L, 1)
}

export function createStudio(canvas, W, H, dpr) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, alpha: false })
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false)
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0
  const scene = new THREE.Scene(); scene.background = new THREE.Color(BACKDROP)

  // Soft studio light: a sky/ground fill, a key from top-left-back, a weak rim.
  scene.add(new THREE.HemisphereLight("#ffffff", "#b9bfc4", 1.55))
  const key = new THREE.DirectionalLight("#fffaf3", 2.1)
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02
  const sc = key.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 11; sc.bottom = -7; sc.near = 1; sc.far = 50
  scene.add(key, key.target)
  const rim = new THREE.DirectionalLight("#eef3ff", 0.45); rim.position.set(8, 6, -6); scene.add(rim)
  const keyBase = new THREE.Vector3(-7, 16, 9)

  const camera = new THREE.PerspectiveCamera(20, W / H, 0.5, 200)
  const rt = new THREE.WebGLRenderTarget(W * dpr, H * dpr, { type: THREE.HalfFloatType, samples: 4 })
  const composer = new EffectComposer(renderer, rt)
  composer.setPixelRatio(dpr); composer.setSize(W, H)
  composer.addPass(new RenderPass(scene, camera))
  const ao = new GTAOPass(scene, camera, W * dpr, H * dpr)
  ao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 1.2, scale: 1.25, samples: 16 })
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 })
  ao.blendIntensity = 1.15
  composer.addPass(ao)
  composer.addPass(new OutputPass())
  composer.renderToScreen = false

  // Accumulation: average N jittered sub-samples (sub-pixel camera jitter,
  // key-light jitter for penumbra, time jitter for motion blur).
  const acc = new THREE.WebGLRenderTarget(W * dpr, H * dpr, { type: THREE.FloatType })
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const addMat = new THREE.ShaderMaterial({
    uniforms: { tex: { value: null }, w: { value: 1 } },
    vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }",
    fragmentShader: "uniform sampler2D tex; uniform float w; varying vec2 v; void main(){ gl_FragColor=vec4(texture2D(tex,v).rgb*w,1.); }",
    blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true,
  })
  const showMat = new THREE.ShaderMaterial({
    uniforms: { tex: { value: acc.texture } },
    vertexShader: addMat.vertexShader,
    fragmentShader: "uniform sampler2D tex; varying vec2 v; void main(){ gl_FragColor=vec4(texture2D(tex,v).rgb,1.); }",
    depthTest: false, depthWrite: false,
  })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), addMat)
  const qScene = new THREE.Scene(); qScene.add(quad)

  // Halton (2,3) for jitter.
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r }

  function render(update, t, { samples = 8, shutter = 1 / 60, camOf }) {
    renderer.setRenderTarget(acc); renderer.setClearColor(0x000000, 1); renderer.clear()
    for (let s = 0; s < samples; s++) {
      const ts = t + (samples > 1 ? (s / samples - 0.5) * shutter : 0)
      const cam = update(ts)
      camera.position.copy(cam.pos); camera.lookAt(cam.target); camera.fov = cam.fov ?? 20; camera.updateProjectionMatrix()
      const jx = (halton(s + 1, 2) - 0.5) * 2 / (W * dpr), jy = (halton(s + 1, 3) - 0.5) * 2 / (H * dpr)
      camera.projectionMatrix.elements[8] += jx * 2; camera.projectionMatrix.elements[9] += jy * 2
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      const a = (s * 2.399963), rr = 0.9 * Math.sqrt((s + 0.5) / samples)
      key.position.copy(keyBase).add(new THREE.Vector3(Math.cos(a) * rr, 0, Math.sin(a) * rr)).add(cam.target)
      key.target.position.copy(cam.target).setY(0)
      key.position.y = keyBase.y
      composer.render()
      addMat.uniforms.tex.value = composer.readBuffer.texture; addMat.uniforms.w.value = 1 / samples
      quad.material = addMat
      renderer.setRenderTarget(acc); renderer.autoClear = false; renderer.render(qScene, quadCam); renderer.autoClear = true
    }
    quad.material = showMat; renderer.setRenderTarget(null); renderer.render(qScene, quadCam)
  }
  return { renderer, scene, camera, render, THREE }
}
