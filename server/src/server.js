import http from "node:http";
import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { initSocket } from "./realtime/socket.js";

try {
  await connectDB();

  // Iisang HTTP server para sa Express at sa Socket.IO (parehong port)
  const server = http.createServer(app);
  initSocket(server);

  server.listen(env.PORT, () => {
    console.log(`Teveni Go API running on http://localhost:${env.PORT}`);
  });
} catch (error) {
  console.error("Failed to start server:", error.message);
  process.exit(1);
}
