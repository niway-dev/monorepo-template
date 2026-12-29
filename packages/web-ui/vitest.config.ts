import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { stylexBabel } from "./stylex.babel";

export default defineConfig({
  plugins: [react({ babel: { plugins: [stylexBabel] } })],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.tsx"],
    setupFiles: ["./src/vitest.setup.ts"],
  },
  resolve: {
    // One React for the components and for `@base-ui/react`.
    dedupe: ["react", "react-dom", "@base-ui/react"],
  },
});
