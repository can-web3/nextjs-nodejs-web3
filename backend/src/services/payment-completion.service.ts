import { prisma } from "../lib/prisma.js";
import { getBlockchainService } from "./blockchain.service.js";

export interface CompletePaymentResult {
  subscriptionId: string;
  expiresAt: Date;
  txHash?: string;
}

export async function completePayment(
  paymentId: string
): Promise<CompletePaymentResult | null> {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      plan: true,
      user: true,
    },
  });

  if (!payment) {
    return null;
  }

  if (payment.status === "FINISHED") {
    const existing = await prisma.subscription.findFirst({
      where: {
        userId: payment.userId,
        planId: payment.planId,
        createdAt: { gte: payment.createdAt },
      },
    });
    if (existing) {
      return {
        subscriptionId: existing.id,
        expiresAt: existing.expiresAt,
      };
    }
  }

  await prisma.payment.update({
    where: { id: paymentId },
    data: { status: "FINISHED" },
  });

  const startedAt = new Date();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + payment.plan.durationDays);

  const subscription = await prisma.$transaction(async (tx) => {
    const doubleCheck = await tx.subscription.findFirst({
      where: {
        userId: payment.userId,
        planId: payment.planId,
        createdAt: { gte: payment.createdAt },
      },
    });
    if (doubleCheck) return doubleCheck;

    return tx.subscription.create({
      data: {
        userId: payment.userId,
        planId: payment.planId,
        status: "ACTIVE",
        startedAt,
        expiresAt,
      },
    });
  });

  let txHash: string | undefined;
  if (payment.user.walletAddress) {
    const blockchain = getBlockchainService();
    if (blockchain.isReady()) {
      const endTimestamp = Math.floor(expiresAt.getTime() / 1000);
      const result = await blockchain.setSubscriber(
        payment.user.walletAddress,
        endTimestamp
      );
      if (result.success) txHash = result.txHash;
    }
  }

  return {
    subscriptionId: subscription.id,
    expiresAt: subscription.expiresAt,
    txHash,
  };
}
