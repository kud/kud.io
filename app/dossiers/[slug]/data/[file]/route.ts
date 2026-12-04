import { readdir } from "node:fs/promises"
import { DATA_ROOT, SAFE_NAME, readCsvText } from "@/lib/dossiers/data"
import { getAllDossiers } from "@/lib/dossiers"
import { join } from "node:path"

// The CSV behind each figure, served as it sits in data/dossiers/<slug>/, so
// the download and the table can never drift from the chart: one file, three
// uses. Only .csv files are listed, so sources.yml and raw downloads stay out.
export const dynamic = "force-static"
export const dynamicParams = false

export const generateStaticParams = async () => {
  const slugs = (await getAllDossiers()).map(({ slug }) => slug)
  const params = await Promise.all(
    slugs.map(async (slug) =>
      (await readdir(join(DATA_ROOT, slug)).catch(() => [] as string[]))
        .filter((file) => file.endsWith(".csv"))
        .map((file) => ({ slug, file })),
    ),
  )
  return params.flat()
}

export const GET = async (
  _request: Request,
  { params }: { params: Promise<{ slug: string; file: string }> },
) => {
  const { slug, file } = await params
  if (!SAFE_NAME.test(slug) || !file.endsWith(".csv") || !SAFE_NAME.test(file))
    return new Response("Not found", { status: 404 })
  const csv = await readCsvText(slug, file).catch(() => null)
  if (csv === null) return new Response("Not found", { status: 404 })
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${file}"`,
    },
  })
}
