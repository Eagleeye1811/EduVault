import React from "react";
import { shortAddr } from "../utils/web3";

/**
 * Wallet connection bar — shows connect button or the connected address + balance.
 */
export default function WalletConnect({ wallet, onConnect, onDisconnect, connecting }) {
  const isConnected = !!wallet?.address;

  return (
    <div className="wallet-bar">
      <div className="wallet-bar__brand">
        <span className="wallet-bar__logo">🎓</span>
        <span className="wallet-bar__name">EduVault</span>
        <span className="wallet-bar__sub">Academic Credential DApp</span>
      </div>

      <div className="wallet-bar__actions">
        {isConnected ? (
          <div className="wallet-bar__info">
            <span className="wallet-bar__network-dot" title="Sepolia Testnet" />
            <span className="wallet-bar__network">Sepolia</span>
            <span className="wallet-bar__address" title={wallet.address}>
              {shortAddr(wallet.address)}
            </span>
            <span className="wallet-bar__balance">{wallet.balance} ETH</span>
            <button
              className="btn btn--disconnect"
              onClick={onDisconnect}
              title="Disconnect wallet"
            >
              Disconnect
            </button>
          </div>
        ) : (
          <button
            className="btn btn--primary btn--connect"
            onClick={onConnect}
            disabled={connecting}
          >
            {connecting ? (
              <>
                <span className="spinner spinner--sm" />
                Connecting…
              </>
            ) : (
              <>
                <span className="metamask-icon">🦊</span>
                Connect MetaMask
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
