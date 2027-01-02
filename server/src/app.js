import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import routes from "./routes/index.js";
import { env } from "./config/env.js";
import { notFound, errorHandler } from "./middleware/error.js";
import cookieParser from "cookie-parser";
import { broadcastChanges } from "./realtime/socket.js";

// Ang na-build na front-end (npm run build sa front-end/) → front-end/dist
const CLIENT_DIST = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../front-end/dist",
);

const app = express();

// Sa Render, dumadaan muna ang request sa proxy nila. Kailangan ito para makuha
// ang totoong IP ng customer (para sa rate limit) at para gumana ang secure cookie.
if (env.NODE_ENV === "production") app.set("trust proxy", env.TRUST_PROXY);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        // Dito naka-host ang mga larawan ng produkto at ang GCash QR
        "img-src": ["'self'", "data:", "blob:", "https://res.cloudinary.com"],
      },
    },
  }),
);
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

// Ipaalam sa mga bukas na browser (Socket.IO) kapag may nagbago
app.use("/api", broadcastChanges);
app.use("/api", routes);

// Sa production, iisang server ang nagbibigay ng API at ng website (parehong domain,
// kaya gumagana ang login cookie). Sa development, si Vite pa rin ang gamit.
if (env.NODE_ENV === "production" && existsSync(CLIENT_DIST)) {
  // May hash ang pangalan ng mga file sa /assets, kaya ligtas i-cache nang matagal
  app.use(
    "/assets",
    express.static(path.join(CLIENT_DIST, "assets"), { immutable: true, maxAge: "1y" }),
  );
  app.use(express.static(CLIENT_DIST, { index: false }));

  // Lahat ng ibang page (/shop, /admin/orders, ...) → index.html; ang React Router na ang bahala
  app.get("/{*splat}", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    res.set("Cache-Control", "no-cache").sendFile(path.join(CLIENT_DIST, "index.html"));
  });
}

app.use(notFound);
app.use(errorHandler);

export default app;
