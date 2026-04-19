import React, { useState } from "react";
import { getContract, parseRevertReason } from "../utils/web3";
import CertificateCard from "./CertificateCard";
import TransactionStatus from "./TransactionStatus";

/**
 * Public panel that lets anyone look up a certificate by token ID
 * and see its full details including validity status.
 */
export default function VerifyCertificate({ signer }) {
  const [tokenId,  setTokenId]  = useState("");
  const [cert,     setCert]     = useState(null);
  const [owner,    setOwner]    = useState("");
  const [txStatus, setTxStatus] = useState("idle");
  const [txError,  setTxError]  = useState("");

  async function handleVerify(e) {
    e.preventDefault();
    setCert(null);
    setOwner("");
    setTxStatus("loading");
    setTxError("");

    try {
      const contract = getContract(signer);
      const result   = await contract.verifyCertificate(BigInt(tokenId));
      const ownerAddr = await contract.ownerOf(BigInt(tokenId));

      setCert({
        tokenId:     result.tokenId,
        studentName: result.studentName,
        degree:      result.degree,
        institution: result.institution,
        issueDate:   result.issueDate,
        isValid:     result.isValid,
      });
      setOwner(ownerAddr);
      setTxStatus("idle");
    } catch (err) {
      setTxStatus("error");
      setTxError(parseRevertReason(err));
    }
  }

  return (
    <section className="panel">
      <h2 className="panel__title">
        <span className="panel__icon">🔍</span> Verify Certificate
      </h2>
      <p className="panel__desc">
        Enter a token ID to retrieve and display the on-chain credential details.
      </p>

      <form className="form form--inline" onSubmit={handleVerify}>
        <div className="form__group form__group--grow">
          <label className="form__label">Token ID</label>
          <input
            className="form__input"
            type="number"
            min="1"
            placeholder="e.g. 1"
            value={tokenId}
            onChange={(e) => setTokenId(e.target.value)}
            required
          />
        </div>
        <button
          className="btn btn--primary btn--verify"
          type="submit"
          disabled={txStatus === "loading"}
        >
          {txStatus === "loading" ? (
            <><span className="spinner spinner--sm" /> Looking up…</>
          ) : (
            "Verify"
          )}
        </button>
      </form>

      {txStatus === "error" && (
        <TransactionStatus status="error" error={txError} />
      )}

      {cert && <CertificateCard cert={cert} ownerAddress={owner} />}
    </section>
  );
}
