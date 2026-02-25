import { Router, Response } from "express";
import { ethers } from "ethers";
import { prisma } from "../lib/prisma.js";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth.middleware.js";
import type { ApiResponse } from "../types/index.js";

const router = Router();

interface UpdateWalletBody {
  address: string | null;
}

interface WalletResponseData {
  walletAddress: string | null;
}

router.post(
  "/wallet",
  requireAuth,
  async (
    req: AuthenticatedRequest,
    res: Response<ApiResponse<WalletResponseData>>
  ): Promise<void> => {
    try {
      const { address } = req.body as UpdateWalletBody;
      const userId = req.userId!;

      if (address !== null && address !== undefined) {
        if (typeof address !== "string") {
          res.status(400).json({
            success: false,
            data: null,
            message: "Validation failed",
            errors: ["Address must be a string"],
          });
          return;
        }

        if (!ethers.isAddress(address)) {
          res.status(400).json({
            success: false,
            data: null,
            message: "Validation failed",
            errors: ["Invalid Ethereum address format"],
          });
          return;
        }

        const existingUser = await prisma.user.findFirst({
          where: {
            walletAddress: address.toLowerCase(),
            NOT: { id: userId },
          },
        });

        if (existingUser) {
          res.status(409).json({
            success: false,
            data: null,
            message: "Address already in use",
            errors: ["This wallet address is already linked to another account"],
          });
          return;
        }
      }

      const user = await prisma.user.update({
        where: { id: userId },
        data: {
          walletAddress: address ? address.toLowerCase() : null,
        },
        select: {
          walletAddress: true,
        },
      });

      res.json({
        success: true,
        data: {
          walletAddress: user.walletAddress,
        },
        message: address ? "Wallet address updated" : "Wallet address removed",
      });
    } catch (error) {
      console.error("Update wallet error:", error);
      res.status(500).json({
        success: false,
        data: null,
        message: "Internal server error",
        errors: ["Failed to update wallet address"],
      });
    }
  }
);

router.get(
  "/wallet",
  requireAuth,
  async (
    req: AuthenticatedRequest,
    res: Response<ApiResponse<WalletResponseData>>
  ): Promise<void> => {
    try {
      const userId = req.userId!;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          walletAddress: true,
        },
      });

      if (!user) {
        res.status(404).json({
          success: false,
          data: null,
          message: "User not found",
          errors: ["User does not exist"],
        });
        return;
      }

      res.json({
        success: true,
        data: {
          walletAddress: user.walletAddress,
        },
        message: "Wallet address retrieved",
      });
    } catch (error) {
      console.error("Get wallet error:", error);
      res.status(500).json({
        success: false,
        data: null,
        message: "Internal server error",
        errors: ["Failed to get wallet address"],
      });
    }
  }
);

export default router;
