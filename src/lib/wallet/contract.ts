import { Contract, JsonRpcProvider } from "ethers";

export const CONTRACT_CONFIG = {
  address: process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "",
  chainId: parseInt(process.env.NEXT_PUBLIC_CHAIN_ID || "11155111", 10),
  rpcUrl: process.env.NEXT_PUBLIC_RPC_URL || "https://sepolia.infura.io/v3/",
};

export const SUBSCRIPTION_REGISTRY_ABI = [
  {
    inputs: [{ internalType: "address", name: "subscriber", type: "address" }],
    name: "getSubscriptionEnd",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "address", name: "subscriber", type: "address" }],
    name: "isSubscriptionActive",
    outputs: [{ internalType: "bool", name: "", type: "bool" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "address", name: "", type: "address" }],
    name: "subscribers",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
] as const;

export function getReadOnlyContract(): Contract | null {
  if (!CONTRACT_CONFIG.address || !CONTRACT_CONFIG.rpcUrl) {
    return null;
  }

  try {
    const provider = new JsonRpcProvider(CONTRACT_CONFIG.rpcUrl);
    return new Contract(
      CONTRACT_CONFIG.address,
      SUBSCRIPTION_REGISTRY_ABI,
      provider
    );
  } catch (error) {
    console.error("Failed to create contract instance:", error);
    return null;
  }
}

export async function getSubscriptionEnd(
  walletAddress: string
): Promise<{ endTimestamp: number | null; isActive: boolean; error?: string }> {
  const contract = getReadOnlyContract();

  if (!contract) {
    return {
      endTimestamp: null,
      isActive: false,
      error: "Contract not configured",
    };
  }

  try {
    const endTimestamp = await contract.getSubscriptionEnd(walletAddress);
    const isActive = await contract.isSubscriptionActive(walletAddress);

    return {
      endTimestamp: Number(endTimestamp),
      isActive: Boolean(isActive),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Failed to get subscription end:", error);
    return {
      endTimestamp: null,
      isActive: false,
      error: message,
    };
  }
}

export function getChainName(chainId: number): string {
  const chains: Record<number, string> = {
    1: "Ethereum Mainnet",
    5: "Goerli Testnet",
    11155111: "Sepolia Testnet",
    137: "Polygon Mainnet",
    80001: "Mumbai Testnet",
    31337: "Localhost (Hardhat)",
  };
  return chains[chainId] || `Chain ${chainId}`;
}

export function isCorrectChain(chainId: number): boolean {
  return chainId === CONTRACT_CONFIG.chainId;
}
