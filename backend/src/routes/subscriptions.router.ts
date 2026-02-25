import { Router, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.middleware.js";
import type { ApiResponse } from "../types/index.js";

const router = Router();

interface SubscriptionData {
  id: string;
  status: string;
  startedAt: string;
  expiresAt: string;
  createdAt: string;
  plan: {
    id: string;
    name: string;
    priceUsd: number;
    durationDays: number;
  };
}

interface SubscriptionsMeResponse {
  subscriptions: SubscriptionData[];
  hasActiveSubscription: boolean;
}

router.get(
  "/me",
  requireAuth,
  async (
    req: AuthenticatedRequest,
    res: Response<ApiResponse<SubscriptionsMeResponse>>
  ): Promise<void> => {
    try {
      const userId = req.userId!;

      const subscriptions = await prisma.subscription.findMany({
        where: { userId },
        include: {
          plan: {
            select: {
              id: true,
              name: true,
              priceUsd: true,
              durationDays: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      const now = new Date();
      const hasActiveSubscription = subscriptions.some(
        (sub) => sub.status === "ACTIVE" && new Date(sub.expiresAt) > now
      );

      const formattedSubscriptions: SubscriptionData[] = subscriptions.map((sub) => ({
        id: sub.id,
        status: sub.status,
        startedAt: sub.startedAt.toISOString(),
        expiresAt: sub.expiresAt.toISOString(),
        createdAt: sub.createdAt.toISOString(),
        plan: sub.plan,
      }));

      res.json({
        success: true,
        data: {
          subscriptions: formattedSubscriptions,
          hasActiveSubscription,
        },
        message:
          subscriptions.length > 0
            ? "Subscriptions retrieved successfully"
            : "No subscriptions found",
        meta: {
          total: subscriptions.length,
          active: subscriptions.filter(
            (s) => s.status === "ACTIVE" && new Date(s.expiresAt) > now
          ).length,
        },
      });
    } catch (error) {
      console.error("Get subscriptions error:", error);
      res.status(500).json({
        success: false,
        data: null,
        message: "Internal server error",
        errors: ["Failed to retrieve subscriptions"],
      });
    }
  }
);

router.get(
  "/check",
  requireAuth,
  async (
    req: AuthenticatedRequest,
    res: Response<ApiResponse<{ hasAccess: boolean; expiresAt: string | null }>>
  ): Promise<void> => {
    try {
      const userId = req.userId!;

      const activeSubscription = await prisma.subscription.findFirst({
        where: {
          userId,
          status: "ACTIVE",
          expiresAt: { gt: new Date() },
        },
        orderBy: { expiresAt: "desc" },
        select: {
          expiresAt: true,
        },
      });

      res.json({
        success: true,
        data: {
          hasAccess: !!activeSubscription,
          expiresAt: activeSubscription?.expiresAt.toISOString() || null,
        },
        message: activeSubscription
          ? "User has active subscription"
          : "No active subscription",
      });
    } catch (error) {
      console.error("Check subscription error:", error);
      res.status(500).json({
        success: false,
        data: null,
        message: "Internal server error",
        errors: ["Failed to check subscription"],
      });
    }
  }
);

export default router;
