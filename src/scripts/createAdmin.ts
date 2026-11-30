
import "dotenv/config";

import {
  input,
  password,
} from "@inquirer/prompts";

import prisma from "../config/database.js";
import { hashPassword } from "../utils/password.js";

const createAdmin = async (): Promise<void> => {
  try {
    console.log("\n=== RP Golden Fish | Create ADMIN ===\n");

    const name = await input({
      message: "Enter administrator name:",
      validate: (value) =>
        value.trim().length > 0 || "Name is required.",
    });

    const email = await input({
      message: "Enter administrator email:",
      validate: (value) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ||
        "Enter a valid email address.",
    });

    const existingAdmin = await prisma.adminUser.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (existingAdmin) {
      throw new Error("An account with this email already exists.");
    }

    const adminPassword = await password({
      message: "Enter administrator password:",
      mask: "*",
      validate: (value) =>
        value.length >= 12 ||
        "Password must be at least 12 characters.",
    });

    const confirmPassword = await password({
      message: "Confirm administrator password:",
      mask: "*",
    });

    if (adminPassword !== confirmPassword) {
      throw new Error("Passwords do not match.");
    }

    const passwordHash = await hashPassword(adminPassword);

    const admin = await prisma.adminUser.create({
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        passwordHash,
        role: "ADMIN",
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    console.log("\nADMIN account created successfully!");
    console.log(admin);
  } catch (error) {
    console.error(
      "\nFailed to create ADMIN:",
      error instanceof Error ? error.message : error
    );

    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

createAdmin();
