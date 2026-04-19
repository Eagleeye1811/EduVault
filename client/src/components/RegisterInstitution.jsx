import React, { useState } from "react";
import { getContract, parseRevertReason } from "../utils/web3";
import TransactionStatus from "./TransactionStatus";

/**
 * Admin-only panel for registering and authorizing an institution on-chain.
 */
export default function RegisterInstitution({ signer }) {
  const [form, setForm] = useState({ address: "", name: "" });
  const [checkAddr, setCheckAddr] = useState("");
  const [isAuth,    setIsAuth]    = useState(null);
  const [txStatus,  setTxStatus]  = useState("idle");
  const [txHash,    setTxHash]    = useState("");
  const [txError,   setTxError]   = useState("");

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleRegister(e) {
    e.preventDefault();
    setTxStatus("loading");
    setTxHash("");
    setTxError("");

    try {
      const contract = getContract(signer);
      const tx = await contract.registerInstitution(
        form.address.trim(),
        form.name.trim()
      );
      setTxHash(tx.hash);
      await tx.wait();
      setTxStatus("success");
      setForm({ address: "", name: "" });
    } catch (err) {
      setTxStatus("error");
      setTxError(parseRevertReason(err));
    }
  }

  async function handleCheck(e) {
    e.preventDefault();
    setIsAuth(null);
    try {
      const contract = getContract(signer);
      const result   = await contract.isAuthorizedInstitution(checkAddr.trim());
      setIsAuth(result);
    } catch (err) {
      setIsAuth(null);
    }
  }

  return (
    <section className="panel">
      <h2 className="panel__title">
        <span className="panel__icon">🏛️</span> Register Institution
        <span className="badge badge--admin">Admin</span>
      </h2>
      <p className="panel__desc">
        Authorize an institution's wallet address to be recognized on-chain as a
        legitimate credential issuer.
      </p>

      <form className="form" onSubmit={handleRegister}>
        <div className="form__group">
          <label className="form__label">Institution Wallet Address</label>
          <input
            className="form__input"
            type="text"
            name="address"
            placeholder="0x…"
            value={form.address}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form__group">
          <label className="form__label">Institution Name</label>
          <input
            className="form__input"
            type="text"
            name="name"
            placeholder="e.g. Massachusetts Institute of Technology"
            value={form.name}
            onChange={handleChange}
            required
          />
        </div>

        <button
          className="btn btn--primary btn--full"
          type="submit"
          disabled={txStatus === "loading"}
        >
          {txStatus === "loading" ? (
            <><span className="spinner spinner--sm" /> Registering…</>
          ) : (
            "Register Institution"
          )}
        </button>
      </form>

      <TransactionStatus
        status={txStatus}
        txHash={txHash}
        error={txError}
        message="Institution registered successfully!"
      />

      <div className="divider" />

      <h3 className="panel__subtitle">Check Authorization Status</h3>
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

      {isAuth !== null && (
        <div className={`auth-result ${isAuth ? "auth-result--yes" : "auth-result--no"}`}>
          {isAuth
            ? "✓ This address is a registered institution."
            : "✕ This address is NOT a registered institution."}
        </div>
      )}
    </section>
  );
}
