import { Router, Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";
import type { ApiResponse } from "../types/index.js";

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || "chainsub-dev-secret-change-in-production";
const JWT_EXPIRES_IN = "7d";
const SALT_ROUNDS = 10;

interface RegisterBody {
  email: string;
  password: string;
}

interface LoginBody {
  email: string;
  password: string;
}

interface AuthResponseData {
  user: {
    id: string;
    email: string;
    createdAt: Date;
  };
  token: string;
}

router.post(
  "/register",
  async (
    req: Request<object, ApiResponse<AuthResponseData>, RegisterBody>,
    res: Response<ApiResponse<AuthResponseData>>
  ): Promise<void> => {
    try {
      const { email, password } = req.body;
      const errors: string[] = [];
      if (!email) errors.push("Email is required");
      if (!password) errors.push("Password is required");
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push("Invalid email format");
      }
      if (password && password.length < 8) {
        errors.push("Password must be at least 8 characters");
      }

      if (errors.length > 0) {
        res.status(400).json({
          success: false,
          data: null,
          message: "Validation failed",
          errors,
        });
        return;
      }

      const existingUser = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      });

      if (existingUser) {
        res.status(409).json({
          success: false,
          data: null,
          message: "User already exists",
          errors: ["An account with this email already exists"],
        });
        return;
      }

      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
      const user = await prisma.user.create({
        data: {
          email: email.toLowerCase(),
          passwordHash,
        },
        select: {
          id: true,
          email: true,
          createdAt: true,
        },
      });

      const token = jwt.sign(
        { userId: user.id, email: user.email },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );
      res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.status(201).json({
        success: true,
        data: {
          user,
          token,
        },
        message: "Registration successful",
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({
        success: false,
        data: null,
        message: "Internal server error",
        errors: ["Failed to register user"],
      });
    }
  }
);

router.post(
  "/login",
  async (
    req: Request<object, ApiResponse<AuthResponseData>, LoginBody>,
    res: Response<ApiResponse<AuthResponseData>>
  ): Promise<void> => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        res.status(400).json({
          success: false,
          data: null,
          message: "Validation failed",
          errors: [
            !email ? "Email is required" : "",
            !password ? "Password is required" : "",
          ].filter(Boolean),
        });
        return;
      }

      const user = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      });

      if (!user) {
        res.status(401).json({
          success: false,
          data: null,
          message: "Invalid credentials",
          errors: ["Email or password is incorrect"],
        });
        return;
      }

      const isValidPassword = await bcrypt.compare(password, user.passwordHash);

      if (!isValidPassword) {
        res.status(401).json({
          success: false,
          data: null,
          message: "Invalid credentials",
          errors: ["Email or password is incorrect"],
        });
        return;
      }

      const token = jwt.sign(
        { userId: user.id, email: user.email },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );
      res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.json({
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            createdAt: user.createdAt,
          },
          token,
        },
        message: "Login successful",
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({
        success: false,
        data: null,
        message: "Internal server error",
        errors: ["Failed to login"],
      });
    }
  }
);

router.post("/logout", (_req: Request, res: Response): void => {
  res.clearCookie("token");
  res.json({
    success: true,
    data: null,
    message: "Logged out successfully",
  });
});

router.get(
  "/me",
  async (req: Request, res: Response): Promise<void> => {
    try {
      const token =
        req.cookies?.token ||
        req.headers.authorization?.replace("Bearer ", "");

      if (!token) {
        res.status(401).json({
          success: false,
          data: null,
          message: "Not authenticated",
          errors: ["No token provided"],
        });
        return;
      }

      let decoded: { userId: string; email: string };
      try {
        decoded = jwt.verify(token, JWT_SECRET) as typeof decoded;
      } catch {
        res.status(401).json({
          success: false,
          data: null,
          message: "Invalid token",
          errors: ["Token is invalid or expired"],
        });
        return;
      }

      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          email: true,
          createdAt: true,
          subscriptions: {
            where: {
              status: "ACTIVE",
              expiresAt: { gt: new Date() },
            },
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
          },
        },
      });

      if (!user) {
        res.status(401).json({
          success: false,
          data: null,
          message: "User not found",
          errors: ["User no longer exists"],
        });
        return;
      }

      res.json({
        success: true,
        data: { user },
        message: "User retrieved successfully",
      });
    } catch (error) {
      console.error("Get current user error:", error);
      res.status(500).json({
        success: false,
        data: null,
        message: "Internal server error",
        errors: ["Failed to get user"],
      });
    }
  }
);

export default router;
