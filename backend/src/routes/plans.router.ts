import { Router, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import type { ApiResponse } from "../types/index.js";

const router = Router();

interface PlanData {
  id: string;
  name: string;
  priceUsd: number;
  durationDays: number;
  createdAt: Date;
  updatedAt: Date;
}

router.get(
  "/",
  async (
    _req: Request,
    res: Response<ApiResponse<PlanData[]>>
  ): Promise<void> => {
    try {
      const plans = await prisma.plan.findMany({
        orderBy: { priceUsd: "asc" },
      });

      res.json({
        success: true,
        data: plans,
        message: plans.length > 0 ? "Plans retrieved successfully" : "No plans available",
        meta: {
          total: plans.length,
        },
      });
    } catch (error) {
      console.error("Get plans error:", error);
      res.status(500).json({
        success: false,
        data: null,
        message: "Internal server error",
        errors: ["Failed to retrieve plans"],
      });
    }
  }
);

router.get(
  "/:id",
  async (
    req: Request<{ id: string }>,
    res: Response<ApiResponse<PlanData>>
  ): Promise<void> => {
    try {
      const { id } = req.params;

      const plan = await prisma.plan.findUnique({
        where: { id },
      });

      if (!plan) {
        res.status(404).json({
          success: false,
          data: null,
          message: "Plan not found",
          errors: [`Plan with id '${id}' does not exist`],
        });
        return;
      }

      res.json({
        success: true,
        data: plan,
        message: "Plan retrieved successfully",
      });
    } catch (error) {
      console.error("Get plan error:", error);
      res.status(500).json({
        success: false,
        data: null,
        message: "Internal server error",
        errors: ["Failed to retrieve plan"],
      });
    }
  }
);

export default router;
