export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T | null;
  message: string;
  errors?: string[];
  meta?: Record<string, unknown>;
}

export interface User {
  id: string;
  email: string;
  createdAt: string;
  subscriptions?: Subscription[];
}

export interface Plan {
  id: string;
  name: string;
  priceUsd: number;
  durationDays: number;
  createdAt: string;
  updatedAt: string;
}

export interface Subscription {
  id: string;
  userId: string;
  planId: string;
  status: "ACTIVE" | "EXPIRED" | "CANCELLED";
  startedAt: string;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  plan?: Plan;
}

export interface Payment {
  id: string;
  userId: string;
  planId: string;
  externalId: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  paymentUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export type PaymentStatus =
  | "WAITING"
  | "CONFIRMING"
  | "CONFIRMED"
  | "SENDING"
  | "PARTIALLY_PAID"
  | "FINISHED"
  | "FAILED"
  | "REFUNDED"
  | "EXPIRED";

export interface AuthResponse {
  user: User;
  token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
}

export interface CreatePaymentRequest {
  planId: string;
  userId: string;
}

export interface CreatePaymentResponse {
  paymentId: string;
  externalId: string;
  paymentUrl: string;
  amount: number;
  currency: string;
}

export interface PendingPaymentItem {
  id: string;
  planName: string;
  amount: number;
  createdAt: string;
}

export interface SimulatePaymentResponse {
  subscriptionId: string;
  expiresAt: string;
}

export interface SubscriptionWithPlan {
  id: string;
  status: "ACTIVE" | "EXPIRED" | "CANCELLED";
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

export interface SubscriptionsMeResponse {
  subscriptions: SubscriptionWithPlan[];
  hasActiveSubscription: boolean;
}

export interface SubscriptionCheckResponse {
  hasAccess: boolean;
  expiresAt: string | null;
}

export interface WalletResponse {
  walletAddress: string | null;
}

export interface UpdateWalletRequest {
  address: string | null;
}
