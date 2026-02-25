import { ethers } from "ethers";
import { SUBSCRIPTION_REGISTRY_ABI } from "../contracts/subscription-registry.abi.js";

export class BlockchainService {
  private provider: ethers.JsonRpcProvider | null = null;
  private wallet: ethers.Wallet | null = null;
  private contract: ethers.Contract | null = null;
  private initialized = false;

  initialize(): boolean {
    const rpcUrl = process.env.BLOCKCHAIN_RPC_URL;
    const privateKey = process.env.BLOCKCHAIN_PRIVATE_KEY;
    const contractAddress = process.env.SUBSCRIPTION_CONTRACT_ADDRESS;

    if (!rpcUrl || !privateKey || !contractAddress) {
      console.log(
        "⚠️ Blockchain not configured. Set BLOCKCHAIN_RPC_URL, BLOCKCHAIN_PRIVATE_KEY, and SUBSCRIPTION_CONTRACT_ADDRESS to enable on-chain subscriptions."
      );
      return false;
    }

    try {
      this.provider = new ethers.JsonRpcProvider(rpcUrl);
      this.wallet = new ethers.Wallet(privateKey, this.provider);
      this.contract = new ethers.Contract(
        contractAddress,
        SUBSCRIPTION_REGISTRY_ABI,
        this.wallet
      );
      this.initialized = true;
      console.log(`✅ Blockchain connected: ${contractAddress}`);
      return true;
    } catch (error) {
      console.error("❌ Failed to initialize blockchain:", error);
      return false;
    }
  }

  isReady(): boolean {
    return this.initialized && this.contract !== null;
  }

  async setSubscriber(
    walletAddress: string,
    endTimestamp: number
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    if (!this.isReady() || !this.contract) {
      return {
        success: false,
        error: "Blockchain service not initialized",
      };
    }

    if (!ethers.isAddress(walletAddress)) {
      return {
        success: false,
        error: "Invalid wallet address",
      };
    }

    try {
      console.log(
        `🔗 Setting subscriber on-chain: ${walletAddress} -> ${new Date(endTimestamp * 1000).toISOString()}`
      );

      const tx = await this.contract.setSubscriber(walletAddress, endTimestamp);
      console.log(`📤 Transaction sent: ${tx.hash}`);
      const receipt = await tx.wait();
      console.log(
        `✅ Transaction confirmed in block ${receipt.blockNumber}: ${tx.hash}`
      );

      return {
        success: true,
        txHash: tx.hash,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error(`❌ Failed to set subscriber on-chain:`, errorMessage);
      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  async isSubscriptionActive(
    walletAddress: string
  ): Promise<{ active: boolean; endTimestamp?: number; error?: string }> {
    if (!this.isReady() || !this.contract) {
      return {
        active: false,
        error: "Blockchain service not initialized",
      };
    }

    if (!ethers.isAddress(walletAddress)) {
      return {
        active: false,
        error: "Invalid wallet address",
      };
    }

    try {
      const isActive = await this.contract.isSubscriptionActive(walletAddress);
      const endTimestamp = await this.contract.getSubscriptionEnd(walletAddress);

      return {
        active: isActive,
        endTimestamp: Number(endTimestamp),
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error(`❌ Failed to check subscription:`, errorMessage);
      return {
        active: false,
        error: errorMessage,
      };
    }
  }

  async getOwner(): Promise<string | null> {
    if (!this.isReady() || !this.contract) {
      return null;
    }

    try {
      return await this.contract.owner();
    } catch {
      return null;
    }
  }

  getWalletAddress(): string | null {
    return this.wallet?.address || null;
  }
}

let blockchainService: BlockchainService | null = null;

export function getBlockchainService(): BlockchainService {
  if (!blockchainService) {
    blockchainService = new BlockchainService();
    blockchainService.initialize();
  }
  return blockchainService;
}

export default BlockchainService;
