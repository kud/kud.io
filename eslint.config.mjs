import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", ".source/**", ".vercel/**", "next-env.d.ts"]),
  // The illustration scenes run in headless Chromium through scripts/render-illustrations.mjs, never in
  // Next: three.js code ported from a prototype, written for a render page, not type-checked.
  {
    files: [
      "illustrations/**/*.ts",
      "lib/dossiers/illustrations/studio.ts",
      "lib/dossiers/illustrations/city-chassis.ts",
      "lib/dossiers/illustrations/motion.ts",
      "lib/dossiers/illustrations/vehicles.ts",
      // The continuity check steps the same scenes in Node, on the same untyped three.js objects.
      "lib/dossiers/illustrations/bodies.ts",
      "lib/dossiers/illustrations/continuity.ts",
      "lib/dossiers/illustrations/continuity.test.ts",
    ],
    rules: {
      "@typescript-eslint/ban-ts-comment": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "prefer-const": "off",
      "@typescript-eslint/no-unused-expressions": "off",
    },
  },
])

export default eslintConfig
