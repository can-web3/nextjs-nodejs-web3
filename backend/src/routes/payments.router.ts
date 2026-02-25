import { Router, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import {
  getNowPaymentsService,
  NowPaymentsApiError,
} from "../services/nowpayments.service.js";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth.middleware.js";
import type { ApiResponse } from "../types/index.js";

const router = Router();

const PENDING_STATUSES = ["WAITING", "CONFIRMING", "CONFIRMED", "SENDING", "PARTIALLY_PAID"] as const;

router.get(
  "/my-pending",
  requireAuth,
  async (
    _req: AuthenticatedRequest,
    res: Response<ApiResponse<{ id: string; planName: string; amount: number; createdAt: string }[]>>
  ): Promise<void> => {
    try {
      const userId = (_req as AuthenticatedRequest).userId!;
      const payments = await prisma.payment.findMany({
        where: {
          userId,
          status: { in: [...PENDING_STATUSES] },
        },
        include: { plan: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      });

      res.json({
        success: true,
        data: payments.map((p) => ({
          id: p.id,
          planName: p.plan.name,
          amount: p.amount,
          createdAt: p.createdAt.toISOString(),
        })),
        message: "Pending payments retrieved",
      });
    } catch (error) {
      console.error("My pending payments error:", error);
      res.status(500).json({
        success: false,
        data: null,
        message: "Internal server error",
        errors: ["Failed to retrieve pending payments"],
      });
    }
  }
);

interface CreatePaymentBody {
  planId: string;
  userId: string;
}

interface CreatePaymentResponseData {
  paymentId: string;
  externalId: string;
  paymentUrl: string;
  amount: number;
  currency: string;
}

router.post(
  "/create",
  async (
    req: Request<object, ApiResponse<CreatePaymentResponseData>, CreatePaymentBody>,
    res: Response<ApiResponse<CreatePaymentResponseData>>
  ): Promise<void> => {
    try {
      const { planId, userId } = req.body;

      if (!planId || !userId) {
        res.status(400).json({
          success: false,
          data: null,
          message: "Validation failed",
          errors: [
            !planId ? "planId is required" : "",
            !userId ? "userId is required" : "",
          ].filter(Boolean),
        });
        return;
      }

      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        res.status(404).json({
          success: false,
          data: null,
          message: "User not found",
          errors: [`User with id '${userId}' does not exist`],
        });
        return;
      }

      const plan = await prisma.plan.findUnique({
        where: { id: planId },
      });

      if (!plan) {
        res.status(404).json({
          success: false,
          data: null,
          message: "Plan not found",
          errors: [`Plan with id '${planId}' does not exist`],
        });
        return;
      }

      const existingSubscription = await prisma.subscription.findFirst({
        where: {
          userId,
          planId,
          status: "ACTIVE",
          expiresAt: {
            gt: new Date(),
          },
        },
      });

      if (existingSubscription) {
        res.status(409).json({
          success: false,
          data: null,
          message: "Active subscription exists",
          errors: [
            `User already has an active subscription for this plan until ${existingSubscription.expiresAt.toISOString()}`,
          ],
        });
        return;
      }

      const pendingPayment = await prisma.payment.findFirst({
        where: {
          userId,
          planId,
          status: "WAITING",
          createdAt: {
            gt: new Date(Date.now() - 60 * 60 * 1000),
          },
        },
      });

      if (pendingPayment) {
        res.status(409).json({
          success: false,
          data: null,
          message: "Pending payment exists",
          errors: [
            "A pending payment for this plan already exists. Please complete the existing payment or wait for it to expire.",
          ],
          meta: {
            existingPaymentId: pendingPayment.id,
            paymentUrl: pendingPayment.paymentUrl,
          },
        });
        return;
      }

      const nowPayments = getNowPaymentsService();
      const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";

      const invoice = await nowPayments.createInvoice({
        price_amount: plan.priceUsd,
        price_currency: "USD",
        order_id: `${userId}_${planId}_${Date.now()}`,
        order_description: `Chainsub - ${plan.name} subscription`,
        ipn_callback_url: `${process.env.API_URL || "http://localhost:4000"}/api/webhooks/nowpayments`,
        success_url: `${baseUrl}/payment/success`,
        cancel_url: `${baseUrl}/payment/cancel`,
      });

      const payment = await prisma.payment.create({
        data: {
          userId,
          planId,
          externalId: invoice.id,
          status: "WAITING",
          amount: plan.priceUsd,
          currency: "USD",
          paymentUrl: invoice.invoice_url,
        },
      });

      res.status(201).json({
        success: true,
        data: {
          paymentId: payment.id,
          externalId: invoice.id,
          paymentUrl: invoice.invoice_url,
          amount: plan.priceUsd,
          currency: "USD",
        },
        message: "Payment created successfully",
      });
    } catch (error) {
      console.error("Payment creation error:", error);

      if (error instanceof NowPaymentsApiError) {
        res.status(error.statusCode >= 500 ? 502 : error.statusCode).json({
          success: false,
          data: null,
          message: "Payment gateway error",
          errors: [error.message],
        });
        return;
      }

      res.status(500).json({
        success: false,
        data: null,
        message: "Internal server error",
        errors: ["Failed to create payment"],
      });
    }
  }
);

router.get(
  "/:id",
  async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    try {
      const { id } = req.params;

      const payment = await prisma.payment.findUnique({
        where: { id },
        include: {
          plan: {
            select: {
              name: true,
              priceUsd: true,
              durationDays: true,
            },
          },
          user: {
            select: {
              email: true,
            },
          },
        },
      });

      if (!payment) {
        res.status(404).json({
          success: false,
          data: null,
          message: "Payment not found",
          errors: [`Payment with id '${id}' does not exist`],
        });
        return;
      }

      res.json({
        success: true,
        data: payment,
        message: "Payment retrieved successfully",
      });
    } catch (error) {
      console.error("Get payment error:", error);
      res.status(500).json({
        success: false,
        data: null,
        message: "Internal server error",
        errors: ["Failed to retrieve payment"],
      });
    }
  }
);

export default router;
