/* eslint-disable no-undef */
import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["NAPS_LOGO.png", "apple-touch-icon.png"],
      manifest: {
        name: "NAPS",
        short_name: "NAPS",
        description: "NAPS student hub, Department of Psychology",
        theme_color: "#ffffff",
        background_color: "#ffffff",
        display: "standalone",
        scope: "/",
        start_url: "/",
        orientation: "portrait",
        icons: [
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff,woff2}"],
        // The main bundle is ~1 MB; the default 2 MiB cap is close.
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // New deploys take over open tabs right away and old precaches are
        // removed, so users don't get stuck on a stale build.
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        // Never answer API or socket requests with the cached index.html.
        navigateFallbackDenylist: [/^\/api\//, /^\/socket\.io\//],
        // API responses are per-user and authenticated, so they are not
        // cached by the service worker at all.
      },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src")
    }
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      exclude: ["src/test/**", "src/assets/**", "src/main.jsx"],
    },
  },
});
