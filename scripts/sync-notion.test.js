import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { mkdtemp, mkdir, readdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import {
  prunePostMirrors,
  pruneStale,
  referencedBlogFiles,
} from "./sync-notion.js"

describe("referencedBlogFiles", () => {
  it("keeps cover, derived cover sizes, share image, and inline assets", () => {
    const md = [
      "---",
      'title: "Demo"',
      'cover: "/blog/demo/aaaa11112222.png"',
      "---",
      "",
      "![Chart](/blog/demo/bbbb33334444.webp)",
      "[Video](/blog/demo/cccc55556666.mp4)",
      "![Other](/blog/other-post/dddd77778888.webp)",
    ].join("\n")

    const live = referencedBlogFiles("demo", md)
    assert.deepEqual(
      [...live].sort(),
      [
        "aaaa11112222.hero.webp",
        "aaaa11112222.png",
        "aaaa11112222.preview.webp",
        "aaaa11112222.share.jpg",
        "aaaa11112222.thumb.webp",
        "bbbb33334444.webp",
        "cccc55556666.mp4",
      ],
    )
  })
})

describe("pruneStale", () => {
  it("removes deleted posts and stale/replaced files inside kept post folders", async () => {
    const root = await mkdtemp(join(tmpdir(), "kud-sync-notion-"))
    const contentDir = join(root, "content")
    const imageDir = join(root, "public")
    try {
      await mkdir(join(imageDir, "kept-post"), { recursive: true })
      await mkdir(join(imageDir, "removed-post"), { recursive: true })
      await mkdir(contentDir, { recursive: true })

      await writeFile(
        join(contentDir, "kept-post.md"),
        [
          "---",
          'cover: "/blog/kept-post/newcover1234.png"',
          "---",
          "",
          "![Inline](/blog/kept-post/liveinline12.webp)",
        ].join("\n"),
      )
      await writeFile(join(contentDir, "removed-post.md"), "---\n---\n")

      const keptFiles = [
        "newcover1234.png",
        "newcover1234.hero.webp",
        "newcover1234.thumb.webp",
        "newcover1234.preview.webp",
        "newcover1234.share.jpg",
        "liveinline12.webp",
        // Stale replaced assets
        "oldcover9999.png",
        "oldcover9999.hero.webp",
        "oldinline888.png",
      ]
      for (const f of keptFiles) {
        await writeFile(join(imageDir, "kept-post", f), "x")
      }
      await writeFile(join(imageDir, "removed-post", "gone.png"), "x")

      const removed = await pruneStale(new Set(["kept-post"]), {
        contentDir,
        imageDir,
      })
      // 1 removed .md + 1 removed dir + 3 stale files inside kept-post
      assert.equal(removed, 5)
      assert.deepEqual(await readdir(contentDir), ["kept-post.md"])
      assert.deepEqual(await readdir(imageDir), ["kept-post"])
      assert.deepEqual(
        (await readdir(join(imageDir, "kept-post"))).sort(),
        [
          "liveinline12.webp",
          "newcover1234.hero.webp",
          "newcover1234.png",
          "newcover1234.preview.webp",
          "newcover1234.share.jpg",
          "newcover1234.thumb.webp",
        ],
      )
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it("prunes only the synced post during a partial run via prunePostMirrors", async () => {
    const root = await mkdtemp(join(tmpdir(), "kud-sync-notion-partial-"))
    const contentDir = join(root, "content")
    const imageDir = join(root, "public")
    try {
      await mkdir(join(imageDir, "synced"), { recursive: true })
      await mkdir(join(imageDir, "untouched"), { recursive: true })
      await mkdir(contentDir, { recursive: true })

      await writeFile(
        join(contentDir, "synced.md"),
        "---\n---\n\n![Img](/blog/synced/keep.webp)\n",
      )
      await writeFile(join(imageDir, "synced", "keep.webp"), "x")
      await writeFile(join(imageDir, "synced", "stale.png"), "x")
      await writeFile(join(imageDir, "untouched", "other.png"), "x")

      const removed = await prunePostMirrors(new Set(["synced"]), {
        contentDir,
        imageDir,
      })
      assert.equal(removed, 1)
      assert.deepEqual(await readdir(join(imageDir, "synced")), ["keep.webp"])
      assert.deepEqual(await readdir(join(imageDir, "untouched")), [
        "other.png",
      ])
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})
