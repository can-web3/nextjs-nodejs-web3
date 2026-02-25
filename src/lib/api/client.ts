import type { ApiResponse } from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export class ApiError extends Error {
  public statusCode: number;
  public errors: string[];

  constructor(message: string, statusCode: number, errors: string[] = []) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

export const CONNECTION_REFUSED_MESSAGE =
  "Could not connect to API. Ensure the backend is running: run 'npm run dev:all' from project root or 'cd backend && npm run dev' in a separate terminal.";

async function request<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, ...restOptions } = options;

  const config: RequestInit = {
    ...restOptions,
    headers: {
      "Content-Type": "application/json",
      ...restOptions.headers,
    },
    credentials: "include",
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, config);
  } catch (err) {
    throw new ApiError(CONNECTION_REFUSED_MESSAGE, 0, []);
  }

  let data: ApiResponse<T>;
  try {
    data = await response.json();
  } catch {
    throw new ApiError(
      response.ok ? "Response could not be processed." : CONNECTION_REFUSED_MESSAGE,
      response.status,
      []
    );
  }

  if (!response.ok || !data.success) {
    throw new ApiError(
      data.message || "An error occurred",
      response.status,
      data.errors || []
    );
  }

  return data.data as T;
}

export const api = {
  auth: {
    register: (email: string, password: string) =>
      request<{ user: import("./types").User; token: string }>("/api/auth/register", {
        method: "POST",
        body: { email, password },
      }),

    login: (email: string, password: string) =>
      request<{ user: import("./types").User; token: string }>("/api/auth/login", {
        method: "POST",
        body: { email, password },
      }),

    logout: () =>
      request<null>("/api/auth/logout", {
        method: "POST",
      }),

    me: () =>
      request<{ user: import("./types").User }>("/api/auth/me", {
        method: "GET",
      }),
  },

  plans: {
    list: () =>
      request<import("./types").Plan[]>("/api/plans", {
        method: "GET",
      }),

    get: (id: string) =>
      request<import("./types").Plan>(`/api/plans/${id}`, {
        method: "GET",
      }),
  },

  payments: {
    create: (planId: string, userId: string) =>
      request<import("./types").CreatePaymentResponse>("/api/payments/create", {
        method: "POST",
        body: { planId, userId },
      }),

    get: (id: string) =>
      request<import("./types").Payment>(`/api/payments/${id}`, {
        method: "GET",
      }),

    myPending: () =>
      request<import("./types").PendingPaymentItem[]>("/api/payments/my-pending", {
        method: "GET",
      }),
  },

  dev: {
    simulatePaymentFinished: (paymentId: string) =>
      request<import("./types").SimulatePaymentResponse>("/api/dev/simulate-payment-finished", {
        method: "POST",
        body: { paymentId },
      }),
  },

  subscriptions: {
    me: () =>
      request<import("./types").SubscriptionsMeResponse>("/api/subscriptions/me", {
        method: "GET",
      }),

    check: () =>
      request<import("./types").SubscriptionCheckResponse>("/api/subscriptions/check", {
        method: "GET",
      }),
  },

  user: {
    getWallet: () =>
      request<import("./types").WalletResponse>("/api/me/wallet", {
        method: "GET",
      }),

    updateWallet: (address: string | null) =>
      request<import("./types").WalletResponse>("/api/me/wallet", {
        method: "POST",
        body: { address },
      }),
  },
};

export default api;
