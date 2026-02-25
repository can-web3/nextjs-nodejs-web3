"use client";

import { useState } from "react";
import { useWallet } from "@/lib/wallet/context";
import { getChainName, CONTRACT_CONFIG, isCorrectChain } from "@/lib/wallet/contract";
import { useAuth } from "@/lib/auth/context";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

function shortenAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function ConnectWallet() {
  const { isAuthenticated } = useAuth();
  const {
    address,
    chainId,
    isConnecting,
    isConnected,
    error,
    savedWalletAddress,
    connect,
    disconnect,
    saveWalletToBackend,
    removeWalletFromBackend,
  } = useWallet();

  const [isSaving, setIsSaving] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const isWrongChain = chainId !== null && !isCorrectChain(chainId);
  const isSavedAddressMatching = savedWalletAddress?.toLowerCase() === address?.toLowerCase();

  const handleSaveWallet = async () => {
    setIsSaving(true);
    setActionError(null);
    try {
      await saveWalletToBackend();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveWallet = async () => {
    setIsRemoving(true);
    setActionError(null);
    try {
      await removeWalletFromBackend();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Removal failed");
    } finally {
      setIsRemoving(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Wallet connection</CardTitle>
          <CardDescription>
            Please sign in first to connect your wallet.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Wallet connection</CardTitle>
        <CardDescription>
          Connect your wallet with MetaMask and record your subscription on the blockchain.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {(error || actionError) && (
          <Alert variant="destructive">
            <AlertDescription>{error || actionError}</AlertDescription>
          </Alert>
        )}

        {isWrongChain && (
          <Alert>
            <AlertDescription>
              You are on the wrong network. Please switch to {getChainName(CONTRACT_CONFIG.chainId)}.
              <br />
              Current: {chainId ? getChainName(chainId) : "Unknown"}
            </AlertDescription>
          </Alert>
        )}

        {!isConnected ? (
          <div className="space-y-2">
            <Button
              onClick={connect}
              disabled={isConnecting}
              className="w-full"
            >
              {isConnecting ? "Connecting…" : "Connect with MetaMask"}
            </Button>
            {savedWalletAddress && (
              <p className="text-sm text-muted-foreground text-center">
                Saved wallet: {shortenAddress(savedWalletAddress)}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-3 bg-muted rounded-lg space-y-1">
              <p className="text-sm font-medium">Connected wallet</p>
              <p className="text-sm text-muted-foreground font-mono">
                {address}
              </p>
              {chainId && (
                <p className="text-xs text-muted-foreground">
                  Network: {getChainName(chainId)}
                </p>
              )}
            </div>

            {savedWalletAddress && (
              <div className="p-3 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg space-y-1">
                <p className="text-sm font-medium text-green-700 dark:text-green-300">
                  Saved wallet
                </p>
                <p className="text-sm text-green-600 dark:text-green-400 font-mono">
                  {shortenAddress(savedWalletAddress)}
                </p>
                {isSavedAddressMatching && (
                  <p className="text-xs text-green-600 dark:text-green-400">
                    ✓ Matches connected wallet
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2">
              {!isSavedAddressMatching && (
                <Button
                  onClick={handleSaveWallet}
                  disabled={isSaving || isWrongChain}
                >
                  {isSaving
                    ? "Saving…"
                    : savedWalletAddress
                      ? "Update wallet"
                      : "Save wallet"}
                </Button>
              )}

              {savedWalletAddress && (
                <Button
                  variant="outline"
                  onClick={handleRemoveWallet}
                  disabled={isRemoving}
                >
                  {isRemoving ? "Removing…" : "Remove saved wallet"}
                </Button>
              )}

              <Button variant="ghost" onClick={disconnect}>
                Disconnect
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
