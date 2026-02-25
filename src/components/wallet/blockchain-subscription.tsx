"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@/lib/wallet/context";
import {
  getSubscriptionEnd,
  CONTRACT_CONFIG,
  getChainName,
} from "@/lib/wallet/contract";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface BlockchainSubscriptionData {
  endTimestamp: number | null;
  isActive: boolean;
  error?: string;
}

export function BlockchainSubscription() {
  const { savedWalletAddress } = useWallet();
  const [data, setData] = useState<BlockchainSubscriptionData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const contractConfigured = Boolean(CONTRACT_CONFIG.address);

  const fetchData = async () => {
    if (!savedWalletAddress || !contractConfigured) {
      setData(null);
      return;
    }

    setIsLoading(true);
    try {
      const result = await getSubscriptionEnd(savedWalletAddress);
      setData(result);
    } catch (error) {
      console.error("Error fetching blockchain subscription:", error);
      setData({
        endTimestamp: null,
        isActive: false,
        error: "Could not load blockchain data",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [savedWalletAddress, contractConfigured]);

  if (!savedWalletAddress) {
    return null;
  }

  if (!contractConfigured) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Blockchain Subscription</CardTitle>
          <CardDescription>
            Smart contract not configured.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            To use blockchain features, deploy the contract and set the env variables.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Blockchain Subscription</CardTitle>
        <CardDescription>
          Your subscription status on {getChainName(CONTRACT_CONFIG.chainId)}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ) : data?.error ? (
          <Alert variant="destructive">
            <AlertDescription>{data.error}</AlertDescription>
          </Alert>
        ) : data?.endTimestamp && data.endTimestamp > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  data.isActive
                    ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                    : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                }`}
              >
                {data.isActive ? "Active" : "Expired"}
              </span>
            </div>

            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm font-medium">Subscription end date</p>
              <p className="text-lg font-semibold">
                {new Date(data.endTimestamp * 1000).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Unix Timestamp: {data.endTimestamp}
              </p>
            </div>

            <div className="text-xs text-muted-foreground space-y-1">
              <p>
                Contract:{" "}
                <code className="bg-muted px-1 py-0.5 rounded">
                  {CONTRACT_CONFIG.address.slice(0, 10)}...
                  {CONTRACT_CONFIG.address.slice(-8)}
                </code>
              </p>
              <p>Network: {getChainName(CONTRACT_CONFIG.chainId)}</p>
            </div>
          </div>
        ) : (
          <div className="text-center py-4">
            <p className="text-muted-foreground">
              No subscription found on blockchain.
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              When you purchase a subscription it is automatically recorded on the blockchain.
            </p>
          </div>
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={fetchData}
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? "Refreshing…" : "Refresh"}
        </Button>
      </CardContent>
    </Card>
  );
}
