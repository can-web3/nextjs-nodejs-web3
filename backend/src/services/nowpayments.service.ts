import type {
  CreateInvoiceRequest,
  CreateInvoiceResponse,
  NowPaymentsError,
} from "../types/nowpayments.js";

const NOWPAYMENTS_API_URL = "https://api.nowpayments.io/v1";

export class NowPaymentsService {
  private apiKey: string;

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error("NowPayments API key is required");
    }
    this.apiKey = apiKey;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${NOWPAYMENTS_API_URL}${endpoint}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        "x-api-key": this.apiKey,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      const error = data as NowPaymentsError;
      throw new NowPaymentsApiError(
        error.message || "NowPayments API error",
        response.status,
        error.code
      );
    }

    return data as T;
  }

  async createInvoice(
    params: CreateInvoiceRequest
  ): Promise<CreateInvoiceResponse> {
    return this.request<CreateInvoiceResponse>("/invoice", {
      method: "POST",
      body: JSON.stringify(params),
    });
  }

  async getStatus(): Promise<{ message: string }> {
    return this.request<{ message: string }>("/status");
  }

  async getCurrencies(): Promise<{ currencies: string[] }> {
    return this.request<{ currencies: string[] }>("/currencies");
  }
}

export class NowPaymentsApiError extends Error {
  public statusCode: number;
  public code: string;

  constructor(message: string, statusCode: number, code?: string) {
    super(message);
    this.name = "NowPaymentsApiError";
    this.statusCode = statusCode;
    this.code = code || "UNKNOWN_ERROR";
  }
}

let nowPaymentsService: NowPaymentsService | null = null;

export function getNowPaymentsService(): NowPaymentsService {
  if (!nowPaymentsService) {
    const apiKey = process.env.NOWPAYMENTS_API_KEY;
    if (!apiKey) {
      throw new Error("NOWPAYMENTS_API_KEY environment variable is not set");
    }
    nowPaymentsService = new NowPaymentsService(apiKey);
  }
  return nowPaymentsService;
}
