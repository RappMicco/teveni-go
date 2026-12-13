import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "../config/db.js";
import { User } from "../models/user.js";
import { hashPassword } from "../services/auth.service.js";
import { ROLE_LIST } from "../constants/roles.js";

const schema = z.object({
  name: z.string().trim().min(2, "Name is too short!"),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email.")),
  role: z.enum(ROLE_LIST),
  password: z.string().min(10, "Use at least 10 characters."),
});

const rl = readline.createInterface({ input, output });

try {
  const answers = {
    name: await rl.question("Name: "),
    email: await rl.question("Email: "),
    role: await rl.question(`Role (${ROLE_LIST.join(" / ")}): `),
    password: await rl.question("Password (min. 10 characters): "),
  };

  const data = schema.parse(answers);
  await connectDB();

  if (await User.exists({ email: data.email })) {
    throw new Error("A user with this email already exists.");
  }

  await User.create({
    name: data.name,
    email: data.email,
    role: data.role,
    passwordHash: await hashPassword(data.password),
  });

  console.log(`✅ Created ${data.role}: ${data.email}`);
} catch (error) {
  console.error(
    "❌",
    error instanceof z.ZodError ? z.flattenError(error).fieldErrors : error.message,
  );
  process.exitCode = 1;
} finally {
  rl.close();
  await mongoose.disconnect();
}
