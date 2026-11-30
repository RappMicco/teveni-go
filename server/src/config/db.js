import mongoose from "mongoose";
import { env } from "./env.js";

export const connectDB = async () => {
  try {
    await mongoose.connect(env.MONGO_URI);
    console.log(`MONGODB connected: ${mongoose.connection.host}`);
  } catch (error) {
    console.log({
      error: error.message,
    });
  }
};
