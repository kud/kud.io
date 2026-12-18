import { getAllDossiers } from "@/lib/dossiers"
import { DOSSIERS_COPY } from "@/lib/section-copy"
import { CARD_SIZE, renderCard } from "@/lib/og/card"

// The /dossiers index card, on paper like the writing it sits beside.
export const alt = "Dossiers by Erwann Mest on kud.io"
export const size = CARD_SIZE
export const contentType = "image/png"

const Image = async () => {
  const dossiers = (await getAllDossiers()).filter((dossier) => !dossier.draft)
  return renderCard({
    ground: "paper",
    kicker: `${dossiers.length} ${dossiers.length === 1 ? "dossier" : "dossiers"}`,
    name: DOSSIERS_COPY.title,
    description: DOSSIERS_COPY.description,
    path: "/dossiers",
  })
}

export default Image
