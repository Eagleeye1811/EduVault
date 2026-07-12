import React, { useState, useEffect, useCallback } from "react";
import { connectWallet, getContract, parseRevertReason } from "./utils/web3";
import WalletConnect      from "./components/WalletConnect";
import IssueCertificate   from "./components/IssueCertificate";
import VerifyCertificate  from "./components/VerifyCertificate";
import EmployerVerify     from "./components/EmployerVerify";
import StudentPortfolio   from "./components/StudentPortfolio";
import RegisterInstitution from "./components/RegisterInstitution";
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
];

export default function App() {
  const [wallet,     setWallet]     = useState(null);   // { provider, signer, address, balance, chainId }
  const [admin,      setAdmin]      = useState("");
  const [connecting, setConnecting] = useState(false);
  const [activeTab,  setActiveTab]  = useState("verify");
  const [globalError, setGlobalError] = useState("");

  const isAdmin = wallet?.address?.toLowerCase() === admin?.toLowerCase();

  // ─────────────────────────────────────────────
  // Wallet connection
  // ─────────────────────────────────────────────

  const handleDisconnect = useCallback(() => {
    setWallet(null);
    setAdmin("");
    setGlobalError("");
  }, []);

  const handleConnect = useCallback(async () => {
    setConnecting(true);
    setGlobalError("");
    try {
      const w = await connectWallet();
      setWallet(w);

      // Read admin address from contract
      const contract = getContract(w.signer);
      const adminAddr = await contract.admin();
      setAdmin(adminAddr);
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
              href={`https://sepolia.etherscan.io/address/${process.env.REACT_APP_CONTRACT_ADDRESS || "0x42dBc27eaA3BCAE84E099689a30c5BD79f13270F"}`}
              target="_blank"
              rel="noreferrer"
            >
              {process.env.REACT_APP_CONTRACT_ADDRESS || "0x42dBc27eaA3BCAE84E099689a30c5BD79f13270F"}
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
          </div>
        </div>
      )}

      {/* ── Footer ── */}
      <footer className="footer">
        <p>
          EduVault · Experiment 8 · Deployed on{" "}
          <a
            href="https://sepolia.etherscan.io/address/0x42dBc27eaA3BCAE84E099689a30c5BD79f13270F"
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
