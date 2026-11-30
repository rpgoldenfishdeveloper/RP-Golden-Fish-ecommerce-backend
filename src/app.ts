
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { errorHandler } from "./middleware/error.middleware.js";
import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import categoryRoutes from "./routes/category.routes.js";
import { notFoundHandler } from "./middleware/notFound.middleware.js";
import productRoutes from "./routes/product.routes.js";
import faqCategoryRoutes from "./routes/faq-category.routes.js";
import faqRoutes from "./routes/faq.routes.js";
import blogCategoryRoutes from "./routes/blog-category.routes.js";
import blogRoutes from "./routes/blog.routes.js";
import uploadRoutes from "./routes/uploads.routes.js";
const app = express();

// Security headers
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Parse JSON request bodies
app.use(express.json());

// Parse URL-encoded request bodies
app.use(express.urlencoded({ extended: true }));

// Parse cookies
app.use(cookieParser());

// Health check
app.get("/api/v1/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "RP Golden Fish API is running!",
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.use("/api/v1/uploads", uploadRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/faq-categories", faqCategoryRoutes);
app.use("/api/v1/faqs", faqRoutes);
app.use("/api/v1/blog-categories", blogCategoryRoutes);
app.use("/api/v1/blogs", blogRoutes);
// 404 handler — after all routes
app.use(notFoundHandler);

// Centralized error handler — always last
app.use(errorHandler);
export default app;
