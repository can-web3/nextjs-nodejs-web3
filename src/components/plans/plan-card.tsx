"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { api, ApiError, type Plan } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface PlanCardProps {
  plan: Plan;
  hasActiveSubscription?: boolean;
}

export function PlanCard({ plan, hasActiveSubscription }: PlanCardProps) {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubscribe = async () => {
    if (!isAuthenticated || !user) {
      router.push("/login");
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const { paymentUrl } = await api.payments.create(plan.id, user.id);
      window.location.href = paymentUrl;
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.errors[0] || err.message);
      } else {
        setError("Failed to create payment. Please try again.");
      }
      setIsLoading(false);
    }
  };

  const formatDuration = (days: number): string => {
    if (days === 1) return "1 day";
    if (days === 7) return "1 week";
    if (days === 30) return "1 month";
    if (days === 365) return "1 year";
    return `${days} days`;
  };

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl">{plan.name}</CardTitle>
          {hasActiveSubscription && (
            <Badge variant="secondary">Active</Badge>
          )}
        </div>
        <CardDescription>
          {formatDuration(plan.durationDays)} access
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        <div className="text-3xl font-bold">
          ${plan.priceUsd.toFixed(2)}
          <span className="text-sm font-normal text-muted-foreground">
            {" "}
            / {formatDuration(plan.durationDays)}
          </span>
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-3">
        {error && (
          <Alert variant="destructive" className="w-full">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Button
          className="w-full"
          onClick={handleSubscribe}
          disabled={isLoading || hasActiveSubscription}
        >
          {isLoading
            ? "Processing..."
            : hasActiveSubscription
              ? "Currently Active"
              : "Subscribe Now"}
        </Button>
      </CardFooter>
    </Card>
  );
}
