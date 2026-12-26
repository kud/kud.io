import { ImageResponse } from "next/og"
import { getAllDossiers, getDossier } from "@/lib/dossiers"

// A dossier's share card: its title page, on the same paper as a post's. Every
// dossier uses it, since a dossier has no cover. A route handler rather than an
// opengraph-image.tsx beside the page, for the reason app/blog/og gives: the
// file convention would override the page's own metadata.
export const dynamic = "force-static"
export const dynamicParams = false

export const generateStaticParams = async () =>
  (await getAllDossiers()).map(({ slug }) => ({ slug }))

const size = { width: 1200, height: 630 }

export const GET = async (
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) => {
  const dossier = await getDossier((await params).slug)
  if (!dossier) return new Response("Not found", { status: 404 })

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "76px 84px",
        background: "#fdfbf8",
        color: "#1f1813",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          fontSize: 26,
          fontWeight: 600,
          letterSpacing: 2,
          textTransform: "uppercase",
          color: "#6f6557",
        }}
      >
        <div
          style={{
            width: 14,
            height: 14,
            borderRadius: 7,
            background: "#c2703d",
          }}
        />
        {["Dossier", dossier.dataAsOf && `Data as of ${dossier.dataAsOf}`]
          .filter(Boolean)
          .join(" · ")}
      </div>

      <div
        style={{
          display: "flex",
          fontSize: 76,
          fontWeight: 800,
          lineHeight: 1.1,
          letterSpacing: -2,
          textWrap: "balance",
          overflow: "hidden",
          maxHeight: 76 * 1.1 * 3,
        }}
      >
        {dossier.title}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 30,
          color: "#1f1813",
        }}
      >
        <div style={{ display: "flex", fontWeight: 700 }}>kud.io</div>
        <div style={{ display: "flex", color: "#6f6557" }}>Erwann Mest</div>
      </div>
    </div>,
    { ...size },
  )
}
