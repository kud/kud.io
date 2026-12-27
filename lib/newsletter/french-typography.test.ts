import assert from "node:assert/strict"
import test from "node:test"
import { frenchTypography, typographFrenchTree, type TypographyNode } from "./french-typography.ts"

test("French guillemets and punctuation use non-breaking spaces", () => {
  assert.equal(frenchTypography("« Bonjour » : pourquoi ?"), "«\u00a0Bonjour\u00a0»\u00a0: pourquoi\u202f?")
  assert.equal(frenchTypography("C'est important! Vraiment ; oui."), "C'est important\u202f! Vraiment\u202f; oui.")
  assert.equal(frenchTypography("Bonjour?!"), "Bonjour\u202f?!")
})

test("guillemets take a full non-breaking space, however they were typed", () => {
  assert.equal(frenchTypography("«Oui»"), "«\u00a0Oui\u00a0»")
  assert.equal(frenchTypography("«\u202fOui\u202f»"), "«\u00a0Oui\u00a0»")
  assert.equal(frenchTypography("Il dit « non ! » ; elle rit."), "Il dit «\u00a0non\u202f!\u00a0»\u202f; elle rit.")
})

test("times and raw URL protocols are not re-spaced", () => {
  assert.equal(frenchTypography("Rendez-vous 18:30"), "Rendez-vous 18:30")
  assert.equal(frenchTypography("https://example.org/test"), "https://example.org/test")
})

test("a mark inside a token is left alone", () => {
  assert.equal(frenchTypography("Voir https://example.org/a?b=1;c=2 !"), "Voir https://example.org/a?b=1;c=2\u202f!")
  assert.equal(frenchTypography("TL;DR: std::vector"), "TL;DR\u00a0: std::vector")
  assert.equal(frenchTypography("Du 16:9 au 4:3."), "Du 16:9 au 4:3.")
})

test("a mark before a closing mark or more punctuation is still spaced", () => {
  assert.equal(frenchTypography("(vraiment?) « Ah! », dit-il"), "(vraiment\u202f?) «\u00a0Ah\u202f!\u00a0», dit-il")
  assert.equal(frenchTypography("Quoi?..."), "Quoi\u202f?...")
})

test("the transform is idempotent", () => {
  const original = "«\u00a0Bonjour\u00a0»\u00a0: pourquoi\u202f?"
  assert.equal(frenchTypography(frenchTypography(original)), original)
})

test("prose is transformed, while links and code keep their text", () => {
  const tree: TypographyNode = {
    type: "root",
    children: [
      { type: "element", tagName: "p", children: [
        { type: "text", value: "« Oui » : " },
        { type: "element", tagName: "code", children: [{ type: "text", value: "x:y" }] },
        { type: "text", value: " et après?" },
        { type: "element", tagName: "a", children: [{ type: "text", value: "https://example.org/a:b" }] },
      ] },
    ],
  }
  typographFrenchTree(tree)
  const children = tree.children![0].children!
  assert.equal(children[0].value, "«\u00a0Oui\u00a0»\u00a0: ")
  assert.equal(children[1].children![0].value, "x:y")
  assert.equal(children[2].value, " et après\u202f?")
  assert.equal(children[3].children![0].value, "https://example.org/a:b")
})

test("a colon following a formatted label receives an unbreakable space", () => {
  const tree: TypographyNode = {
    type: "root",
    children: [
      { type: "element", tagName: "strong", children: [{ type: "text", value: "Question" }] },
      { type: "text", value: ": pourquoi ?" },
    ],
  }
  typographFrenchTree(tree)
  assert.equal(tree.children![1].value, "\u00a0: pourquoi\u202f?")
})

test("a percent sign or a unit stays on the line of its number", () => {
  assert.equal(frenchTypography("un intervalle à 90 % : 9,8 à 12,2 mois"), "un intervalle à 90\u00a0%\u00a0: 9,8 à 12,2 mois")
  assert.equal(frenchTypography("48 Go de mémoire, 450 kg, 12 km/h, 30 °C"), "48\u00a0Go de mémoire, 450\u00a0kg, 12\u00a0km/h, 30\u00a0°C")
  assert.equal(frenchTypography("à 11 h 18, pour 20 €."), "à 11\u00a0h\u00a018, pour 20\u00a0€.")
  assert.equal(frenchTypography("150 m², 3 m³, 5 h 1000"), "150\u00a0m², 3\u00a0m³, 5\u00a0h 1000")
  assert.equal(frenchTypography("90\u202f% des cas"), "90\u202f% des cas")
  assert.equal(frenchTypography("100% local, 3 M€, 2 min"), "100% local, 3\u00a0M€, 2\u00a0min")
})

test("a word that only starts like a unit is not bound to the number", () => {
  assert.equal(frenchTypography("les 3 mois, 2 semaines, 5 hommes"), "les 3 mois, 2 semaines, 5 hommes")
  assert.equal(frenchTypography("les 2 l’ont vu, les 3 m'ont dit"), "les 2 l’ont vu, les 3 m'ont dit")
  assert.equal(frenchTypography("3 minutes, 2 hectares, 4 Golf"), "3 minutes, 2 hectares, 4 Golf")
})
