"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiError, type SubscriptionWithPlan } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

function SubscriptionLoading() {
  return (
    <div className="space-y-4">
      {[1, 2].map((i) => (
        <div key={i} className="rounded-lg border p-6 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-5 w-16" />
          </div>
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-36" />
        </div>
      ))}
    </div>
  );
}

function SubscriptionEmpty() {
  return (
    <Card className="text-center py-12">
      <CardContent>
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <svg
            className="h-8 w-8 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
            />
          </svg>
        </div>
        <h3 className="text-lg font-semibold">No subscriptions yet</h3>
        <p className="text-muted-foreground mt-2 mb-6">
          Get started by choosing a subscription plan.
        </p>
        <Button asChild>
          <Link href="/plans">View Plans</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function SubscriptionError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <Alert variant="destructive">
      <AlertTitle>Error loading subscriptions</AlertTitle>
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

interface SubscriptionCardProps {
  subscription: SubscriptionWithPlan;
}

function SubscriptionCard({ subscription }: SubscriptionCardProps) {
  const isActive =
    subscription.status === "ACTIVE" &&
    new Date(subscription.expiresAt) > new Date();

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getStatusBadge = () => {
    if (isActive) {
      return <Badge className="bg-green-500">Active</Badge>;
    }
    switch (subscription.status) {
      case "EXPIRED":
        return <Badge variant="secondary">Expired</Badge>;
      case "CANCELLED":
        return <Badge variant="destructive">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{subscription.status}</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{subscription.plan.name}</CardTitle>
          {getStatusBadge()}
        </div>
        <CardDescription>
          ${subscription.plan.priceUsd.toFixed(2)} / {subscription.plan.durationDays} days
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Started</span>
          <span>{formatDate(subscription.startedAt)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">
            {isActive ? "Expires" : "Expired"}
          </span>
          <span>{formatDate(subscription.expiresAt)}</span>
        </div>
      </CardContent>
    </Card>
  );
}

export function SubscriptionList() {
  const [subscriptions, setSubscriptions] = useState<SubscriptionWithPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSubscriptions = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await api.subscriptions.me();
      setSubscriptions(data.subscriptions);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.errors[0] || err.message);
      } else {
        setError("Failed to load subscriptions. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  if (isLoading) {
    return <SubscriptionLoading />;
  }

  if (error) {
    return <SubscriptionError message={error} onRetry={fetchSubscriptions} />;
  }

  if (subscriptions.length === 0) {
    return <SubscriptionEmpty />;
  }

  return (
    <div className="space-y-4">
      {subscriptions.map((subscription) => (
        <SubscriptionCard key={subscription.id} subscription={subscription} />
      ))}
    </div>
  );
}
