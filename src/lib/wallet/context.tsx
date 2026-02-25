"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";
import { BrowserProvider, JsonRpcSigner } from "ethers";
import { api } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/context";

declare global {
  interface Window {
    ethereum?: {
      isMetaMask?: boolean;
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on: (event: string, callback: (...args: unknown[]) => void) => void;
      removeListener: (event: string, callback: (...args: unknown[]) => void) => void;
    };
  }
}

interface WalletContextType {
  address: string | null;
  chainId: number | null;
  isConnecting: boolean;
  isConnected: boolean;
  error: string | null;
  savedWalletAddress: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  saveWalletToBackend: () => Promise<void>;
  removeWalletFromBackend: () => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();

  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedWalletAddress, setSavedWalletAddress] = useState<string | null>(null);

  const isConnected = address !== null;

  const fetchSavedWallet = useCallback(async () => {
    if (!isAuthenticated) {
      setSavedWalletAddress(null);
      return;
    }

    try {
      const data = await api.user.getWallet();
      setSavedWalletAddress(data.walletAddress);
    } catch {
      console.error("Error fetching saved wallet");
    }
  }, [isAuthenticated]);

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      setError("MetaMask is not installed. Please install MetaMask.");
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      const provider = new BrowserProvider(window.ethereum);
      const accounts = (await window.ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];

      if (accounts.length === 0) {
        throw new Error("Account not found");
      }

      const signer: JsonRpcSigner = await provider.getSigner();
      const userAddress = await signer.getAddress();
      const network = await provider.getNetwork();

      setAddress(userAddress.toLowerCase());
      setChainId(Number(network.chainId));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Connection failed";
      setError(message);
      console.error("Wallet connect error:", err);
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setAddress(null);
    setChainId(null);
    setError(null);
  }, []);

  const saveWalletToBackend = useCallback(async () => {
    if (!address) {
      setError("Please connect your wallet first");
      return;
    }

    if (!isAuthenticated) {
      setError("Please sign in first");
      return;
    }

    try {
      const data = await api.user.updateWallet(address);
      setSavedWalletAddress(data.walletAddress);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Registration failed";
      setError(message);
      throw err;
    }
  }, [address, isAuthenticated]);

  const removeWalletFromBackend = useCallback(async () => {
    if (!isAuthenticated) {
      setError("Please sign in first");
      return;
    }

    try {
      await api.user.updateWallet(null);
      setSavedWalletAddress(null);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Removal failed";
      setError(message);
      throw err;
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = (accounts: unknown) => {
      const accountsArray = accounts as string[];
      if (accountsArray.length === 0) {
        disconnect();
      } else {
        setAddress(accountsArray[0].toLowerCase());
      }
    };

    const handleChainChanged = (chainIdHex: unknown) => {
      setChainId(parseInt(chainIdHex as string, 16));
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum?.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum?.removeListener("chainChanged", handleChainChanged);
    };
  }, [disconnect]);

  useEffect(() => {
    fetchSavedWallet();
  }, [fetchSavedWallet]);

  useEffect(() => {
    if (!window.ethereum) return;

    const checkConnection = async () => {
      try {
        const accounts = (await window.ethereum!.request({
          method: "eth_accounts",
        })) as string[];

        if (accounts.length > 0) {
          const provider = new BrowserProvider(window.ethereum!);
          const network = await provider.getNetwork();
          setAddress(accounts[0].toLowerCase());
          setChainId(Number(network.chainId));
        }
      } catch {}
    };

    checkConnection();
  }, []);

  return (
    <WalletContext.Provider
      value={{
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
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error("useWallet must be used within a WalletProvider");
  }
  return context;
}
