import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { visualizer } from "rollup-plugin-visualizer";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    visualizer({
      open: true,
      gzipSize: true,
      brotliSize: true,
      filename: "stats.html",
    }),
  ],

  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom"],
          router: ["react-router-dom"],
          redux: ["react-redux", "@reduxjs/toolkit"],
          leaflet: [
            "leaflet",
            "react-leaflet",
            "leaflet-routing-machine",
          ],
          socket: ["socket.io-client"],
          gsap: ["gsap", "@gsap/react"],
        },
      },
    },
  },
});