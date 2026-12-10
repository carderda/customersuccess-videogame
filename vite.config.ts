import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// base is the GitHub Pages sub-path; local dev ignores it.
export default defineConfig({
  base: "/customersuccess-videogame/",
  plugins: [react()],
  test: { globals: true, environment: "node" },
});
