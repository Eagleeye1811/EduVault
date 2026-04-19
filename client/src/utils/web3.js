import { BrowserProvider, Contract, formatEther } from "ethers";
import contractData from "../contracts/EduVaultSBT.json";

const SEPOLIA_CHAIN_ID = "0xaa36a7"; // 11155111 in hex
const SEPOLIA_CHAIN_ID_DEC = 11155111;

// ─────────────────────────────────────────────
// Network Helpers
// ─────────────────────────────────────────────

/**
 * Prompts MetaMask to switch to the Sepolia testnet.
 * If Sepolia is not yet added, it attempts to add it automatically.
 */
export async function switchToSepolia() {
  if (!window.ethereum) throw new Error("MetaMask is not installed.");

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: SEPOLIA_CHAIN_ID }],
    });
  } catch (switchError) {
    // Error code 4902: chain not added to MetaMask yet
    if (switchError.code === 4902) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: SEPOLIA_CHAIN_ID,
            chainName: "Sepolia Testnet",
            nativeCurrency: { name: "SepoliaETH", symbol: "ETH", decimals: 18 },
            rpcUrls: ["https://rpc.sepolia.org"],
            blockExplorerUrls: ["https://sepolia.etherscan.io"],
          },
        ],
      });
    } else {
      throw switchError;
    }
  }
}

// ─────────────────────────────────────────────
// Wallet Connection
// ─────────────────────────────────────────────

/**
 * Requests MetaMask account access, ensures the user is on Sepolia,
 * and returns { provider, signer, address, balance, chainId }.
 */
export async function connectWallet() {
  if (!window.ethereum) {
    throw new Error(
      "MetaMask not detected. Please install the MetaMask browser extension."
    );
  }

  // Request account access
  const accounts = await window.ethereum.request({
    method: "eth_requestAccounts",
  });

  if (!accounts || accounts.length === 0) {
    throw new Error("No accounts found. Please unlock MetaMask.");
  }

  const provider = new BrowserProvider(window.ethereum);
  const network  = await provider.getNetwork();

  // Switch to Sepolia if on the wrong network
  if (Number(network.chainId) !== SEPOLIA_CHAIN_ID_DEC) {
    await switchToSepolia();
    // Re-create provider after chain switch
    return connectWallet();
  }

  const signer  = await provider.getSigner();
  const address = await signer.getAddress();
  const rawBal  = await provider.getBalance(address);
  const balance = parseFloat(formatEther(rawBal)).toFixed(4);

  return { provider, signer, address, balance, chainId: Number(network.chainId) };
}

// ─────────────────────────────────────────────
// Contract Instance
// ─────────────────────────────────────────────

/**
 * Returns an ethers.js Contract instance connected to the deployed
 * EduVaultSBT contract on Sepolia.
 *
 * @param {import("ethers").Signer} signer  - Connected wallet signer.
 * @returns {import("ethers").Contract}
 */
export function getContract(signer) {
  const address =
    process.env.REACT_APP_CONTRACT_ADDRESS || contractData.address;

  if (!address) {
    throw new Error("Contract address is not configured.");
  }

  return new Contract(address, contractData.abi, signer);
}

// ─────────────────────────────────────────────
// Utility Helpers
// ─────────────────────────────────────────────

/**
 * Formats a Unix timestamp (BigInt or number) into a human-readable date string.
 */
export function formatTimestamp(ts) {
  const ms = typeof ts === "bigint" ? Number(ts) * 1000 : Number(ts) * 1000;
  return new Date(ms).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Truncates an Ethereum address for display: 0x1234…abcd
 */
export function shortAddr(addr) {
  if (!addr) return "";
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

/**
 * Returns the Sepolia Etherscan URL for a transaction hash.
 */
export function txLink(hash) {
  return `https://sepolia.etherscan.io/tx/${hash}`;
}

/**
 * Extracts a human-readable revert reason from an ethers.js error.
 */
export function parseRevertReason(err) {
  // ethers v6 surfaces the reason in err.reason or inside err.data
  if (err?.reason) return err.reason;
  if (err?.data?.message) return err.data.message;
  if (err?.message) {
    // Try to pull the revert string out of a longer error message
    const match = err.message.match(/execution reverted: "?([^"]+)"?/);
    if (match) return match[1];
    return err.message;
  }
  return "Transaction failed.";
}
