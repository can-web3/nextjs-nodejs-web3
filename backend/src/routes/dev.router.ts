import { Router, Response } from "express";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { prisma } from "../lib/prisma.js";
import { completePayment } from "../services/payment-completion.service.js";
import type { ApiResponse } from "../types/index.js";

const router = Router();

function devOnly(
  _req: AuthenticatedRequest,
  res: Response<ApiResponse<unknown>>,
  next: () => void
): void {
  if (process.env.NODE_ENV !== "development") {
    res.status(404).json({
      success: false,
      data: null,
      message: "Not found",
      errors: ["Endpoint only available in development"],
    });
    return;
  }
  next();
}

router.post(
  "/simulate-payment-finished",
  devOnly,
  requireAuth,
  async (
    req: AuthenticatedRequest,
    res: Response<ApiResponse<{ subscriptionId: string; expiresAt: string }>>
  ): Promise<void> => {
    try {
      const paymentId = req.body?.paymentId as string | undefined;
      const userId = req.userId!;

      if (!paymentId || typeof paymentId !== "string") {
        res.status(400).json({
          success: false,
          data: null,
          message: "Validation failed",
          errors: ["paymentId is required"],
        });
        return;
      }

      const payment = await prisma.payment.findUnique({
        where: { id: paymentId },
        include: { plan: true },
      });

      if (!payment) {
        res.status(404).json({
          success: false,
          data: null,
          message: "Payment not found",
          errors: ["Payment does not exist"],
        });
        return;
      }

      if (payment.userId !== userId) {
        res.status(403).json({
          success: false,
          data: null,
          message: "Forbidden",
          errors: ["You can only complete your own payments"],
        });
        return;
      }

      const result = await completePayment(paymentId);

      if (!result) {
        res.status(500).json({
          success: false,
          data: null,
          message: "Failed to complete payment",
          errors: ["Completion returned no result"],
        });
        return;
      }

      res.json({
        success: true,
        data: {
          subscriptionId: result.subscriptionId,
          expiresAt: result.expiresAt.toISOString(),
        },
        message: "Demo: Payment marked as completed, subscription created.",
      });
    } catch (error) {
      console.error("Dev simulate payment error:", error);
      res.status(500).json({
        success: false,
        data: null,
        message: "Internal server error",
        errors: ["Failed to simulate payment completion"],
      });
    }
  }
);

export default router;
