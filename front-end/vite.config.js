import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Ipinapasa ang /api sa backend. Dahil iisang origin (localhost:5173) ang nakikita ng
    // browser, gumagana ang httpOnly cookie nang walang problema sa CORS.
    proxy: {
      "/api": "http://localhost:5000",
      // Socket.IO (realtime): ws: true para maipasa rin ang WebSocket
      "/socket.io": { target: "http://localhost:5000", ws: true },
    },
  },
});
