import { Router, Request, Response } from "express";
import crypto from "crypto";
import { prisma } from "../lib/prisma.js";
import { completePayment } from "../services/payment-completion.service.js";
import type { NowPaymentsIPNPayload, PaymentStatusType } from "../types/nowpayments.js";
import type { PaymentStatus } from "../generated/prisma/client.js";

const router = Router();

function mapPaymentStatus(nowPaymentsStatus: PaymentStatusType): PaymentStatus {
  const statusMap: Record<PaymentStatusType, PaymentStatus> = {
    waiting: "WAITING",
    confirming: "CONFIRMING",
    confirmed: "CONFIRMED",
    sending: "SENDING",
    partially_paid: "PARTIALLY_PAID",
    finished: "FINISHED",
    failed: "FAILED",
    refunded: "REFUNDED",
    expired: "EXPIRED",
  };
  return statusMap[nowPaymentsStatus] || "WAITING";
}

function verifyWebhookSignature(
  payload: Record<string, unknown>,
  signature: string,
  secret: string
): boolean {
  if (!signature || !secret) {
    return false;
  }

  const sortedKeys = Object.keys(payload).sort();
  const sortedPayload: Record<string, unknown> = {};
  for (const key of sortedKeys) {
    sortedPayload[key] = payload[key];
  }
  const payloadString = JSON.stringify(sortedPayload);
  const hmac = crypto.createHmac("sha512", secret);
  hmac.update(payloadString);
  const calculatedSignature = hmac.digest("hex");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(calculatedSignature, "hex"),
      Buffer.from(signature, "hex")
    );
  } catch {
    return false;
  }
}

router.post(
  "/nowpayments",
  async (req: Request, res: Response): Promise<void> => {
    const requestId = crypto.randomUUID();
    const startTime = Date.now();

    console.log(`[${requestId}] Webhook received`, {
      timestamp: new Date().toISOString(),
      ip: req.ip,
      userAgent: req.get("user-agent"),
    });

    try {
      const payload = req.body as NowPaymentsIPNPayload;
      const signature = req.get("x-nowpayments-sig");

      if (!payload.payment_id && !payload.invoice_id) {
        console.warn(`[${requestId}] Missing payment identifier`, { payload });
        res.status(400).json({
          success: false,
          data: null,
          message: "Invalid payload",
          errors: ["Missing payment_id or invoice_id"],
        });
        return;
      }

      const webhookSecret = process.env.WEBHOOK_SECRET;
      if (!webhookSecret) {
        console.error(`[${requestId}] WEBHOOK_SECRET not configured`);
        res.status(500).json({
          success: false,
          data: null,
          message: "Webhook configuration error",
          errors: ["Server configuration error"],
        });
        return;
      }

      if (!signature) {
        console.warn(`[${requestId}] Missing signature header`);
        res.status(401).json({
          success: false,
          data: null,
          message: "Unauthorized",
          errors: ["Missing signature"],
        });
        return;
      }

      const isValidSignature = verifyWebhookSignature(
        req.body as Record<string, unknown>,
        signature,
        webhookSecret
      );

      if (!isValidSignature) {
        console.warn(`[${requestId}] Invalid signature`, {
          receivedSignature: signature.substring(0, 20) + "...",
        });
        res.status(401).json({
          success: false,
          data: null,
          message: "Unauthorized",
          errors: ["Invalid signature"],
        });
        return;
      }

      console.log(`[${requestId}] Signature verified`, {
        paymentId: payload.payment_id,
        invoiceId: payload.invoice_id,
        status: payload.payment_status,
      });

      const externalId = String(payload.invoice_id || payload.payment_id);
      
      const payment = await prisma.payment.findUnique({
        where: { externalId },
        include: {
          plan: true,
          user: true,
        },
      });

      if (!payment) {
        console.warn(`[${requestId}] Payment not found`, { externalId });
        res.status(200).json({
          success: true,
          data: null,
          message: "Payment not found, acknowledged",
        });
        return;
      }

      const newStatus = mapPaymentStatus(payload.payment_status);
      const previousStatus = payment.status;

      console.log(`[${requestId}] Processing payment status change`, {
        paymentId: payment.id,
        previousStatus,
        newStatus,
        actuallyPaid: payload.actually_paid,
        priceAmount: payload.price_amount,
      });

      if (previousStatus === newStatus) {
        console.log(`[${requestId}] Status unchanged, skipping`, {
          paymentId: payment.id,
          status: newStatus,
        });
        res.status(200).json({
          success: true,
          data: { paymentId: payment.id, status: newStatus },
          message: "Webhook processed (no change)",
        });
        return;
      }

      if (newStatus === "FINISHED") {
        const result = await completePayment(payment.id);
        const elapsed = Date.now() - startTime;
        console.log(`[${requestId}] Webhook completed`, { elapsed: `${elapsed}ms` });
        if (result) {
          res.status(200).json({
            success: true,
            data: {
              paymentId: payment.id,
              subscriptionId: result.subscriptionId,
              status: newStatus,
              txHash: result.txHash,
            },
            message: "Payment completed, subscription created",
          });
        } else {
          res.status(200).json({
            success: true,
            data: { paymentId: payment.id, status: newStatus },
            message: "Webhook processed",
          });
        }
        return;
      }

      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: newStatus },
      });

      console.log(`[${requestId}] Payment status updated`, {
        paymentId: payment.id,
        previousStatus,
        newStatus,
      });

      const elapsed = Date.now() - startTime;
      console.log(`[${requestId}] Webhook completed`, { elapsed: `${elapsed}ms` });

      res.status(200).json({
        success: true,
        data: {
          paymentId: payment.id,
          status: newStatus,
        },
        message: "Payment status updated",
      });
    } catch (error) {
      const elapsed = Date.now() - startTime;
      console.error(`[${requestId}] Webhook error`, {
        error: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined,
        elapsed: `${elapsed}ms`,
      });

      res.status(500).json({
        success: false,
        data: null,
        message: "Internal server error",
        errors: ["Failed to process webhook"],
      });
    }
  }
);

export default router;
