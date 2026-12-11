import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // The existing PDF captures DOM images and must retain plain <img> tags.
      "@next/next/no-img-element": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/purity": "off",
    },
  },
  {
    files: ["components/budget-preview.tsx"],
    // Keep the already-approved PDF source byte-for-byte unchanged.
    rules: { "react/no-unescaped-entities": "off" },
  },
  globalIgnores([".next/**", "next-env.d.ts", "public/sw.js", "playwright-report/**", "test-results/**"]),
]);
