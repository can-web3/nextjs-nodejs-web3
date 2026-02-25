"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { RequireAuth } from "@/components/auth";
import { SubscriptionList, PremiumContent } from "@/components/dashboard";
import { ConnectWallet } from "@/components/wallet/connect-wallet";
import { BlockchainSubscription } from "@/components/wallet/blockchain-subscription";

function DashboardContent() {
  const { user } = useAuth();
  const [hasAccess, setHasAccess] = useState(false);
  const [isCheckingAccess, setIsCheckingAccess] = useState(true);

  useEffect(() => {
    const checkAccess = async () => {
      try {
        const data = await api.subscriptions.check();
        setHasAccess(data.hasAccess);
      } catch (err) {
        if (err instanceof ApiError) {
          console.error("Access check failed:", err.message);
        }
        setHasAccess(false);
      } finally {
        setIsCheckingAccess(false);
      }
    };

    checkAccess();
  }, []);

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Welcome back, {user?.email}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-8">
          <div>
            <h2 className="text-xl font-semibold mb-4">Your Subscriptions</h2>
            <SubscriptionList />
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-4">Wallet</h2>
            <ConnectWallet />
          </div>
        </div>

        <div className="space-y-8">
          <div>
            <h2 className="text-xl font-semibold mb-4">Membership Content</h2>
            {isCheckingAccess ? (
              <div className="rounded-lg border p-8 animate-pulse bg-muted" />
            ) : (
              <PremiumContent hasAccess={hasAccess} />
            )}
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-4">Blockchain Status</h2>
            <BlockchainSubscription />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <RequireAuth>
      <DashboardContent />
    </RequireAuth>
  );
}
