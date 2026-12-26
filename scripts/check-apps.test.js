import { test } from "node:test"
import assert from "node:assert/strict"
import { validateApp } from "./check-apps.js"

const complete = {
  icon: "/apps/x.png",
  accent: "#3b82f6",
  summary: "One line.",
  screenshots: ["/apps/x-shot.png"],
}

test("a complete record passes", () => {
  assert.deepEqual(validateApp(complete), [])
})

test("art is not required", () => {
  assert.deepEqual(validateApp({ ...complete, art: undefined }), [])
})

test("each required field is reported", () => {
  assert.deepEqual(validateApp({ name: "Only a name" }), [
    "icon is missing",
    "accent is missing",
    "summary is missing",
    "screenshots needs at least one entry",
  ])
})

test("an empty screenshots list fails", () => {
  assert.deepEqual(validateApp({ ...complete, screenshots: [] }), [
    "screenshots needs at least one entry",
  ])
})

test("an accent must be a #rrggbb colour", () => {
  assert.deepEqual(validateApp({ ...complete, accent: "blue" }), [
    "accent blue is not a #rrggbb colour",
  ])
})

test("paths must exist in public/", () => {
  assert.deepEqual(
    validateApp(complete, (path) => path === "/apps/x.png"),
    ["screenshot /apps/x-shot.png is not in public/"],
  )
})

test("a draft record is skipped", () => {
  assert.deepEqual(validateApp({ name: "Fox Hop", draft: true }), [])
})

test("a listed record is checked like any other", () => {
  assert.deepEqual(validateApp({ ...complete, listed: true, summary: "" }), [
    "summary is missing",
  ])
})
