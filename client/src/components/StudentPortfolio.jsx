import React, { useState } from "react";
import { getContract, parseRevertReason } from "../utils/web3";
import CertificateCard from "./CertificateCard";
import TransactionStatus from "./TransactionStatus";

/**
 * Panel for viewing all credentials held by a given student wallet address.
 * Calls getStudentTokens and then resolves each certificate's details.
 */
export default function StudentPortfolio({ signer, walletAddress }) {
  const [address,  setAddress]  = useState(walletAddress || "");
  const [certs,    setCerts]    = useState([]);
  const [txStatus, setTxStatus] = useState("idle");
  const [txError,  setTxError]  = useState("");

  async function handleLookup(e) {
    e.preventDefault();
    setCerts([]);
    setTxStatus("loading");
    setTxError("");

    try {
      const contract = getContract(signer);
      const tokenIds = await contract.getStudentTokens(address.trim());

      if (tokenIds.length === 0) {
        setTxStatus("idle");
        setCerts([]);
        return;
      }

      const resolved = await Promise.all(
        tokenIds.map(async (id) => {
          const cert = await contract.verifyCertificate(id);
          return {
            tokenId:     cert.tokenId,
            studentName: cert.studentName,
            degree:      cert.degree,
            institution: cert.institution,
            issueDate:   cert.issueDate,
            isValid:     cert.isValid,
          };
        })
      );

      setCerts(resolved);
      setTxStatus("idle");
    } catch (err) {
      setTxStatus("error");
      setTxError(parseRevertReason(err));
    }
  }

  function loadMyTokens() {
    if (walletAddress) setAddress(walletAddress);
  }

  return (
    <section className="panel">
      <h2 className="panel__title">
        <span className="panel__icon">🎒</span> Student Portfolio
      </h2>
      <p className="panel__desc">
        Enter a wallet address to view all Soulbound certificates bound to that
        account.
      </p>

      <form className="form form--inline" onSubmit={handleLookup}>
        <div className="form__group form__group--grow">
          <label className="form__label">Student Wallet Address</label>
          <input
            className="form__input"
            type="text"
            placeholder="0x…"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
          />
        </div>
        <button
          className="btn btn--primary btn--verify"
          type="submit"
          disabled={txStatus === "loading"}
        >
          {txStatus === "loading" ? (
            <><span className="spinner spinner--sm" /> Loading…</>
          ) : (
            "Load Portfolio"
          )}
        </button>
      </form>

      {walletAddress && address !== walletAddress && (
        <button
          className="btn btn--ghost btn--sm"
          type="button"
          onClick={loadMyTokens}
        >
          Use my wallet address
        </button>
      )}

      {txStatus === "error" && (
        <TransactionStatus status="error" error={txError} />
      )}

      {txStatus === "idle" && certs.length === 0 && address && (
        <p className="empty-msg">No certificates found for this address.</p>
      )}

      {certs.length > 0 && (
        <div className="portfolio-grid">
          <p className="portfolio-count">
            {certs.length} certificate{certs.length !== 1 ? "s" : ""} found
          </p>
          {certs.map((cert) => (
            <CertificateCard key={cert.tokenId?.toString()} cert={cert} />
          ))}
        </div>
      )}
    </section>
  );
}
