import "dotenv/config";
import express, { Request, Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { prisma } from "./lib/prisma.js";
import authRouter from "./routes/auth.router.js";
import userRouter from "./routes/user.router.js";
import plansRouter from "./routes/plans.router.js";
import paymentsRouter from "./routes/payments.router.js";
import subscriptionsRouter from "./routes/subscriptions.router.js";
import webhooksRouter from "./routes/webhooks.router.js";
import devRouter from "./routes/dev.router.js";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

app.get("/health", async (_req: Request, res: Response): Promise<void> => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      success: true,
      data: {
        status: "healthy",
        database: "connected",
        timestamp: new Date().toISOString(),
      },
      message: "API is running",
    });
  } catch {
    res.status(503).json({
      success: false,
      data: {
        status: "unhealthy",
        database: "disconnected",
        timestamp: new Date().toISOString(),
      },
      message: "Database connection failed",
    });
  }
});

app.get("/api", (_req: Request, res: Response): void => {
  res.json({
    success: true,
    data: {
      name: "Chainsub API",
      version: "1.0.0",
      description: "Crypto subscription/access panel API",
    },
    message: "Welcome to Chainsub API",
  });
});

app.use("/api/auth", authRouter);
app.use("/api/me", userRouter);
app.use("/api/plans", plansRouter);
app.use("/api/payments", paymentsRouter);
app.use("/api/subscriptions", subscriptionsRouter);
app.use("/api/webhooks", webhooksRouter);
app.use("/api/dev", devRouter);

app.use((_req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    data: null,
    message: "Route not found",
    errors: ["The requested endpoint does not exist"],
  });
});

const shutdown = async (): Promise<void> => {
  console.log("\n🛑 Shutting down gracefully...");
  await prisma.$disconnect();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

app.listen(PORT, () => {
  console.log(`🚀 Chainsub API running on http://localhost:${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/health`);
});
