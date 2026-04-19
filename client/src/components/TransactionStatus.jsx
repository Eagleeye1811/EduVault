import React from "react";
import { txLink } from "../utils/web3";

/**
 * Displays the current state of a blockchain transaction:
 * idle | loading | success | error
 */
export default function TransactionStatus({ status, txHash, error, message }) {
  if (status === "idle") return null;

  if (status === "loading") {
    return (
      <div className="tx-status tx-status--loading">
        <span className="spinner" aria-label="Loading" />
        <span>Transaction pending… please confirm in MetaMask.</span>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="tx-status tx-status--success">
        <span className="icon">✓</span>
        <span>{message || "Transaction confirmed!"}</span>
        {txHash && (
          <a
            href={txLink(txHash)}
            target="_blank"
            rel="noreferrer"
            className="tx-link"
          >
            View on Etherscan ↗
          </a>
        )}
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="tx-status tx-status--error">
        <span className="icon">✕</span>
        <span>{error || "Transaction failed."}</span>
      </div>
    );
  }

  return null;
}
