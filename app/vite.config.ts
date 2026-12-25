import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "PIWORK_API_ORIGIN");
  const proxy = {
    "/api": {
      target: env.PIWORK_API_ORIGIN || "http://localhost:3000",
      changeOrigin: true,
    },
  };
  return {
    plugins: [vue(), tailwindcss()],
    // Avoid a full Vite reload on the first lazy editor mount.
    optimizeDeps: {
      include: [
        "@codemirror/lang-python",
        "@codemirror/state",
        "@codemirror/theme-one-dark",
        "@codemirror/view",
        "codemirror",
        "papaparse",
        "prosemirror-example-setup",
        "prosemirror-markdown",
        "prosemirror-schema-list",
        "prosemirror-state",
        "prosemirror-view",
        "prosemirror-history",
        "prosemirror-commands",
        "diff",
      ],
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy,
      fs: { allow: [process.cwd(), "../node_modules"] },
    },
    preview: { proxy },
  };
});
