"use client";

import { useEffect, useState } from "react";
import { api, ApiError, type Plan } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PlanCard } from "./plan-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

function PlansLoading() {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="rounded-lg border p-6 space-y-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-28" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
    </div>
  );
}

function PlansEmpty() {
  return (
    <div className="text-center py-12">
      <h3 className="text-lg font-semibold">No plans available</h3>
      <p className="text-muted-foreground mt-2">
        Check back later for subscription plans.
      </p>
    </div>
  );
}

function PlansError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Alert variant="destructive" className="max-w-md mx-auto">
      <AlertTitle>Error loading plans</AlertTitle>
      <AlertDescription className="mt-2">
        {message}
        <Button
          variant="outline"
          size="sm"
          className="mt-4 w-full"
          onClick={onRetry}
        >
          Try again
        </Button>
      </AlertDescription>
    </Alert>
  );
}

export function PlansList() {
  const { user } = useAuth();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeSubscriptionPlanIds = new Set(
    user?.subscriptions?.map((s) => s.planId) || []
  );

  const fetchPlans = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await api.plans.list();
      setPlans(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.errors[0] || err.message);
      } else {
        setError("Failed to load plans. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  if (isLoading) {
    return <PlansLoading />;
  }

  if (error) {
    return <PlansError message={error} onRetry={fetchPlans} />;
  }

  if (plans.length === 0) {
    return <PlansEmpty />;
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {plans.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          hasActiveSubscription={activeSubscriptionPlanIds.has(plan.id)}
        />
      ))}
    </div>
  );
}
