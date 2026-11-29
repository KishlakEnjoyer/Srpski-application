import tailwind from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, searchForWorkspaceRoot } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [
    react(),
    tailwind(),
    mode !== "desktop" &&
      VitePWA({
        registerType: "autoUpdate",
        manifest: false,
        workbox: {
          globPatterns: ["**/*.{html,js,css,woff2,wasm,png,jpg,jpeg,webp}"],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              urlPattern: ({ sameOrigin, url }) =>
                sameOrigin &&
                /\/media\/audio\/[a-z0-9._-]+\.mp3$/.test(url.pathname),
              handler: "CacheFirst",
              options: {
                cacheName: "srpski-pronunciation-v1",
                cacheableResponse: { statuses: [200] },
                rangeRequests: true,
                expiration: { maxEntries: 256 },
              },
            },
          ],
        },
      }),
  ],
  server: {
    host: "127.0.0.1",
    port: 1420,
    strictPort: true,
    fs: { allow: [searchForWorkspaceRoot(process.cwd())] },
    watch: { ignored: ["**/src-tauri/**"] },
  },
  build: { target: ["safari16.4", "chrome111", "firefox114", "edge111"] },
  clearScreen: false,
}));
