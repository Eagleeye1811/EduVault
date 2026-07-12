import React, { useState, useEffect, useCallback } from "react";
import { connectWallet, getContract, parseRevertReason } from "./utils/web3";
import WalletConnect      from "./components/WalletConnect";
import IssueCertificate   from "./components/IssueCertificate";
import VerifyCertificate  from "./components/VerifyCertificate";
import EmployerVerify     from "./components/EmployerVerify";
import StudentPortfolio   from "./components/StudentPortfolio";
import RegisterInstitution from "./components/RegisterInstitution";
import ManageAdmins       from "./components/ManageAdmins";
import TransferTest       from "./components/TransferTest";
import "./App.css";

// ─────────────────────────────────────────────
// Tab definitions
// ─────────────────────────────────────────────
const TABS = [
  { id: "verify",      label: "🔍 Verify",         adminOnly: false },
  { id: "portfolio",   label: "🎒 Portfolio",       adminOnly: false },
  { id: "employer",    label: "🏢 Employer Verify", adminOnly: false },
  { id: "transfer",    label: "🔒 Transfer Test",   adminOnly: false },
  { id: "issue",       label: "🎓 Issue",           adminOnly: true  },
  { id: "institution", label: "🏛️ Institutions",    adminOnly: true  },
  { id: "admins",      label: "👑 Admins",          adminOnly: true  },
];

export default function App() {
  const [wallet,     setWallet]     = useState(null);   // { provider, signer, address, balance, chainId }
  const [isAdmin,    setIsAdmin]    = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [activeTab,  setActiveTab]  = useState("verify");
  const [globalError, setGlobalError] = useState("");

  // ─────────────────────────────────────────────
  // Wallet connection
  // ─────────────────────────────────────────────

  const handleDisconnect = useCallback(() => {
    setWallet(null);
    setIsAdmin(false);
    setGlobalError("");
  }, []);

  const handleConnect = useCallback(async () => {
    setConnecting(true);
    setGlobalError("");
    try {
      const w = await connectWallet();
      setWallet(w);

      // Check admin status for the connected wallet
      const contract = getContract(w.signer);
      const adminStatus = await contract.isAdmin(w.address);
      setIsAdmin(adminStatus);
    } catch (err) {
      setGlobalError(parseRevertReason(err));
    } finally {
      setConnecting(false);
    }
  }, []);

  // Auto-connect if MetaMask is already authorized
  useEffect(() => {
    if (!window.ethereum) return;
    window.ethereum
      .request({ method: "eth_accounts" })
      .then(async (accounts) => {
        if (accounts && accounts.length > 0) {
          await handleConnect();
        }
      })
      .catch(() => {});
  }, [handleConnect]);

  // Handle account / chain changes
  useEffect(() => {
    if (!window.ethereum) return;

    const onAccountsChanged = () => handleConnect();
    const onChainChanged    = () => window.location.reload();

    window.ethereum.on("accountsChanged", onAccountsChanged);
    window.ethereum.on("chainChanged",    onChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", onAccountsChanged);
      window.ethereum.removeListener("chainChanged",    onChainChanged);
    };
  }, [handleConnect]);

  // ─────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────

  const visibleTabs = TABS.filter((t) => !t.adminOnly || isAdmin);

  return (
    <div className="app">
      {/* ── Top Navigation Bar ── */}
      <WalletConnect
        wallet={wallet}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
        connecting={connecting}
      />

      {/* ── Hero / Contract Info Banner ── */}
      <div className="hero">
        <h1 className="hero__title">EduVault</h1>
        <p className="hero__sub">Blockchain-Based Academic Credential Management</p>
        <div className="hero__meta">
          <span className="hero__chip">Sepolia Testnet</span>
          <span className="hero__chip hero__chip--addr">
            Contract:{" "}
            <a
              href={`https://sepolia.etherscan.io/address/${process.env.REACT_APP_CONTRACT_ADDRESS || "0x8Ac08b558854449DAfd1c77BC12a015Ab9B739F1"}`}
              target="_blank"
              rel="noreferrer"
            >
              {process.env.REACT_APP_CONTRACT_ADDRESS || "0x8Ac08b558854449DAfd1c77BC12a015Ab9B739F1"}
            </a>
          </span>
          <span className="hero__chip">Solidity 0.8.19</span>
          <span className="hero__chip">ethers.js v6</span>
        </div>
      </div>

      {/* ── Global Error Banner ── */}
      {globalError && (
        <div className="global-error" role="alert">
          ⚠️ {globalError}
          <button className="global-error__close" onClick={() => setGlobalError("")}>×</button>
        </div>
      )}

      {/* ── Wallet Not Connected State ── */}
      {!wallet ? (
        <div className="not-connected">
          <div className="not-connected__icon">🦊</div>
          <h2>Connect Your Wallet</h2>
          <p>Connect MetaMask to interact with the EduVaultSBT smart contract on Sepolia Testnet.</p>
          <button
            className="btn btn--primary btn--lg"
            onClick={handleConnect}
            disabled={connecting}
          >
            {connecting ? <><span className="spinner spinner--sm" /> Connecting…</> : "Connect MetaMask"}
          </button>
          <div className="not-connected__info">
            <p>Make sure you have MetaMask installed and are on the <strong>Sepolia Testnet</strong>.</p>
            <p>
              Get Sepolia ETH from the{" "}
              <a href="https://sepoliafaucet.com" target="_blank" rel="noreferrer">
                Sepolia Faucet ↗
              </a>
            </p>
          </div>
        </div>
      ) : (
        <div className="app__main">
          {/* Admin Badge */}
          {isAdmin && (
            <div className="admin-banner">
              <span>👑 You are the contract admin — admin panels are unlocked.</span>
            </div>
          )}

          {/* Tab Bar */}
          <div className="tabs" role="tablist">
            {visibleTabs.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`tab-btn ${activeTab === tab.id ? "tab-btn--active" : ""} ${tab.adminOnly ? "tab-btn--admin" : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="tab-content">
            {activeTab === "verify" && (
              <VerifyCertificate signer={wallet.signer} />
            )}
            {activeTab === "portfolio" && (
              <StudentPortfolio
                signer={wallet.signer}
                walletAddress={wallet.address}
              />
            )}
            {activeTab === "employer" && (
              <EmployerVerify
                signer={wallet.signer}
                walletAddress={wallet.address}
              />
            )}
            {activeTab === "transfer" && (
              <TransferTest
                signer={wallet.signer}
                walletAddress={wallet.address}
              />
            )}
            {activeTab === "issue" && isAdmin && (
              <IssueCertificate signer={wallet.signer} />
            )}
            {activeTab === "institution" && isAdmin && (
              <RegisterInstitution signer={wallet.signer} />
            )}
            {activeTab === "admins" && isAdmin && (
              <ManageAdmins signer={wallet.signer} walletAddress={wallet.address} />
            )}
          </div>
        </div>
      )}

      {/* ── Footer ── */}
      <footer className="footer">
        <p>
          EduVault · Experiment 8 · Deployed on{" "}
          <a
            href="https://sepolia.etherscan.io/address/0x8Ac08b558854449DAfd1c77BC12a015Ab9B739F1"
            target="_blank"
            rel="noreferrer"
          >
            Sepolia Etherscan ↗
          </a>
        </p>
        <p className="footer__note">
          Soulbound Tokens cannot be transferred, bought, or sold. They are
          permanently bound to the recipient's wallet.
        </p>
      </footer>
    </div>
  );
}
