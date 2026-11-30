
import prisma from "./database.js";

const connectDB = async (): Promise<void> => {
  try {
    await prisma.$connect();

    console.log("PostgreSQL connected successfully!");
  } catch (error) {
    console.error("PostgreSQL connection failed:", error);
    process.exit(1);
  }
};

export default connectDB;
