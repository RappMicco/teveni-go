import mongoose from "mongoose";
import { env } from "./env.js";

// Walang try/catch dito: kapag hindi makakonekta, dapat HUMINTO ang server.
// Sasaluhin ito ng server.js at lalabas nang may malinaw na error.
export const connectDB = async () => {
  await mongoose.connect(env.MONGO_URI);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
};
