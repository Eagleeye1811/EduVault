import React, { useState } from "react";
import { getContract, parseRevertReason } from "../utils/web3";
import TransactionStatus from "./TransactionStatus";

/**
 * Admin-only panel for granting and revoking admin privileges on-chain.
 */
export default function ManageAdmins({ signer, walletAddress }) {
  const [addAddr,    setAddAddr]    = useState("");
  const [removeAddr, setRemoveAddr] = useState("");
  const [checkAddr,  setCheckAddr]  = useState("");
  const [isAdminResult, setIsAdminResult] = useState(null);
  const [txStatus, setTxStatus] = useState("idle");
  const [txHash,   setTxHash]   = useState("");
  const [txError,  setTxError]  = useState("");

  async function handleAdd(e) {
    e.preventDefault();
    setTxStatus("loading");
    setTxHash("");
    setTxError("");

    try {
      const contract = getContract(signer);
      const tx = await contract.addAdmin(addAddr.trim());
      setTxHash(tx.hash);
      await tx.wait();
      setTxStatus("success");
      setAddAddr("");
    } catch (err) {
      setTxStatus("error");
      setTxError(parseRevertReason(err));
    }
  }

  async function handleRemove(e) {
    e.preventDefault();
    setTxStatus("loading");
    setTxHash("");
    setTxError("");

    try {
      const contract = getContract(signer);
      const tx = await contract.removeAdmin(removeAddr.trim());
      setTxHash(tx.hash);
      await tx.wait();
      setTxStatus("success");
      setRemoveAddr("");
    } catch (err) {
      setTxStatus("error");
      setTxError(parseRevertReason(err));
    }
  }

  async function handleCheck(e) {
    e.preventDefault();
    setIsAdminResult(null);
    try {
      const contract = getContract(signer);
      const result = await contract.isAdmin(checkAddr.trim());
      setIsAdminResult(result);
    } catch (err) {
      setIsAdminResult(null);
    }
  }

  return (
    <section className="panel">
      <h2 className="panel__title">
        <span className="panel__icon">👑</span> Manage Admins
        <span className="badge badge--admin">Admin</span>
      </h2>
      <p className="panel__desc">
        Grant or revoke admin privileges for a wallet address. Admins can issue
        certificates, register institutions, and manage other admins.
      </p>

      <form className="form" onSubmit={handleAdd}>
        <div className="form__group">
          <label className="form__label">Wallet Address to Add as Admin</label>
          <input
            className="form__input"
            type="text"
            placeholder="0x…"
            value={addAddr}
            onChange={(e) => setAddAddr(e.target.value)}
            required
          />
        </div>

        <button
          className="btn btn--primary btn--full"
          type="submit"
          disabled={txStatus === "loading"}
        >
          {txStatus === "loading" ? (
            <><span className="spinner spinner--sm" /> Submitting…</>
          ) : (
            "Add Admin"
          )}
        </button>
      </form>

      <div className="divider" />

      <form className="form" onSubmit={handleRemove}>
        <div className="form__group">
          <label className="form__label">Wallet Address to Remove as Admin</label>
          <input
            className="form__input"
            type="text"
            placeholder="0x…"
            value={removeAddr}
            onChange={(e) => setRemoveAddr(e.target.value)}
            required
          />
        </div>

        <button
          className="btn btn--danger btn--full"
          type="submit"
          disabled={txStatus === "loading" || removeAddr.trim().toLowerCase() === walletAddress?.toLowerCase()}
        >
          {txStatus === "loading" ? (
            <><span className="spinner spinner--sm" /> Submitting…</>
          ) : (
            "Remove Admin"
          )}
        </button>
        {removeAddr.trim().toLowerCase() === walletAddress?.toLowerCase() && (
          <p className="form__hint">You cannot remove your own admin access here.</p>
        )}
      </form>

      <TransactionStatus
        status={txStatus}
        txHash={txHash}
        error={txError}
        message="Admin list updated successfully!"
      />

      <div className="divider" />

      <h3 className="panel__subtitle">Check Admin Status</h3>
      <form className="form form--inline" onSubmit={handleCheck}>
        <div className="form__group form__group--grow">
          <label className="form__label">Wallet Address</label>
          <input
            className="form__input"
            type="text"
            placeholder="0x…"
            value={checkAddr}
            onChange={(e) => setCheckAddr(e.target.value)}
            required
          />
        </div>
        <button className="btn btn--ghost btn--verify" type="submit">
          Check
        </button>
      </form>

      {isAdminResult !== null && (
        <div className={`auth-result ${isAdminResult ? "auth-result--yes" : "auth-result--no"}`}>
          {isAdminResult
            ? "✓ This address currently has admin privileges."
            : "✕ This address does NOT have admin privileges."}
        </div>
      )}
    </section>
  );
}
