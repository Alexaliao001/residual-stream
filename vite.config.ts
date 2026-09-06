import { defineConfig, loadEnv, type ResolvedConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  if (env.VITE_REVIEW || process.env.VITE_REVIEW) {
    throw new Error("VITE_REVIEW is no longer supported. Use the screenshots build for screenshots.");
  }
  let resolved: ResolvedConfig;
  return {
    plugins: [react(), {
      name: "release-build-info",
      apply: "build",
      configResolved(config) { resolved = config; },
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "build-info.json",
          source: JSON.stringify({
            mode: resolved.mode,
            previewTools: !resolved.isProduction || resolved.mode === "screenshots",
          }) + "\n",
        });
      },
    }],
    base: "./",
    build: { outDir: mode === "screenshots" ? "dist-shots" : "dist" },
    server: {
      port: 5173,
      host: true,
      open: false,
    },
  };
});
