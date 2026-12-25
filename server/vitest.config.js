import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.js"],
    environment: "node",
    hookTimeout: 120_000,
    env: {
      NODE_ENV: "test",
      MONGO_URI: "mongodb://set-by-tests",
      CLIENT_URL: "http://localhost:5173",
      JWT_SECRET: "test-secret-that-is-at-least-32-characters-long",
      JWT_EXPIRES_HOURS: "8",
      CLOUDINARY_CLOUD_NAME: "test",
      CLOUDINARY_API_KEY: "test",
      CLOUDINARY_API_SECRET: "test",
    },
  },
});
