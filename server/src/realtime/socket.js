import { Server } from "socket.io";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { AUTH_COOKIE, verifyToken } from "../services/auth.service.js";
import { eventsFor } from "./events.js";

let io = null;

// "a=1; tg_token=abc" → { a: "1", tg_token: "abc" }
const parseCookies = (header = "") =>
  Object.fromEntries(
    header
      .split(";")
      .map((part) => part.trim().split("="))
      .filter(([key, value]) => key && value !== undefined)
      .map(([key, ...rest]) => [key, decodeURIComponent(rest.join("="))]),
  );

// Kapag may tamang login cookie ang kumonekta, isasali siya sa "admins" room
const isAdminSocket = async (socket) => {
  const token = parseCookies(socket.handshake.headers.cookie)[AUTH_COOKIE];
  if (!token) return false;
  try {
    const payload = verifyToken(token);
    const user = await User.findById(payload.sub).select("isActive").lean();
    return Boolean(user?.isActive);
  } catch {
    return false;
  }
};

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: env.CLIENT_URL, credentials: true },
  });

  io.on("connection", async (socket) => {
    socket.join("public");
    if (await isAdminSocket(socket)) socket.join("admins");
  });

  return io;
};

// Sa tests, walang socket server (hindi tinatawag ang initSocket), kaya walang ginagawa ito
export const emitTo = (room, event, payload = {}) => {
  io?.to(room).emit(event, payload);
};

// Express middleware: pagkatapos maipadala ang sagot, ipaalam ang pagbabago
export const broadcastChanges = (req, res, next) => {
  res.on("finish", () => {
    const path = req.originalUrl.split("?")[0];
    eventsFor(req.method, path, res.statusCode).forEach(({ room, event }) =>
      emitTo(room, event, { at: Date.now() }),
    );
  });
  next();
};
