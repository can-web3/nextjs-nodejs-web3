"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { api, ApiError } from "@/lib/api/client";
import type { PendingPaymentItem } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/context";

const isDev = process.env.NODE_ENV === "development";

export default function PaymentCancelPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [pending, setPending] = useState<PendingPaymentItem[]>([]);
  const [loading, setLoading] = useState(isDev && isAuthenticated);
  const [simulatingId, setSimulatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isDev || !isAuthenticated) return;

    const fetchPending = async () => {
      try {
        const data = await api.payments.myPending();
        setPending(data);
      } catch (err) {
        if (err instanceof ApiError && err.statusCode !== 0) {
          setError(err.message);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchPending();
  }, [isAuthenticated]);

  const handleSimulate = async (paymentId: string) => {
    setSimulatingId(paymentId);
    setError(null);
    try {
      await api.dev.simulatePaymentFinished(paymentId);
      setPending((prev) => prev.filter((p) => p.id !== paymentId));
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Operation failed.");
    } finally {
      setSimulatingId(null);
    }
  };

  return (
    <div className="container mx-auto flex min-h-[80vh] flex-col items-center justify-center gap-8 py-8">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-yellow-100 dark:bg-yellow-900">
            <svg
              className="h-8 w-8 text-yellow-600 dark:text-yellow-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <CardTitle className="text-2xl">Payment cancelled</CardTitle>
          <CardDescription>
            Payment was not completed. You can try again anytime.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            No charge was made to your account.
          </p>
        </CardContent>
        <CardFooter className="flex flex-col gap-2">
          <Button asChild className="w-full">
            <Link href="/plans">Back to plans</Link>
          </Button>
          <Button variant="outline" asChild className="w-full">
            <Link href="/">Home</Link>
          </Button>
        </CardFooter>
      </Card>

      {isDev && isAuthenticated && (
        <Card className="w-full max-w-md border-dashed border-amber-500/50 bg-amber-500/5">
          <CardHeader>
            <CardTitle className="text-base">Demo: Simulate payment</CardTitle>
            <CardDescription>
              Mark the payment below as &quot;completed&quot; to activate the subscription without a real payment.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {error && (
              <Alert variant="destructive">
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading pending payments…</p>
            ) : pending.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                You have no pending payments. First click &quot;Subscribe&quot; on a plan and go to the NowPayments page, then come back.
              </p>
            ) : (
              <ul className="space-y-2">
                {pending.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between rounded-lg border bg-background p-3 text-sm"
                  >
                    <span>
                      <strong>{p.planName}</strong> — ${p.amount}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleSimulate(p.id)}
                      disabled={simulatingId !== null}
                    >
                      {simulatingId === p.id ? "Completing…" : "Demo: Complete"}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
