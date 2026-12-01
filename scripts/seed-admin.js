import "dotenv/config";

import mongoose from "mongoose";
import argon2 from "argon2";

import { connectDB } from "../src/config/db.js";
import Admin from "../src/models/Admin.js";

const seedAdmin = async () => {
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD must be configured.",
    );
  }

  if (password.length < 14) {
    throw new Error(
      "Admin password must contain at least 14 characters.",
    );
  }

  await connectDB();

  const existingAdmin = await Admin.findOne({ email });

  if (existingAdmin) {
    console.log(`Admin account already exists: ${email}`);
    return;
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });

  const admin = await Admin.create({
    name,
    email,
    passwordHash,
    role: "super_admin",
    isActive: true,
  });

  console.log("Initial administrator created successfully.");
  console.log(`Admin email: ${admin.email}`);
  console.log(`Admin ID: ${admin._id}`);
  console.log("Password: securely hashed using Argon2id.");
};

seedAdmin()
  .catch((error) => {
    console.error("Admin seeding failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });