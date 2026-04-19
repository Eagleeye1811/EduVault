import React from "react";
import { formatTimestamp } from "../utils/web3";

/**
 * Renders a styled card for a single Certificate struct returned from
 * the EduVaultSBT contract.
 */
export default function CertificateCard({ cert, ownerAddress }) {
  if (!cert) return null;

  const tokenId     = cert.tokenId?.toString();
  const issueDate   = formatTimestamp(cert.issueDate);
  const isValid     = cert.isValid;

  return (
    <div className={`cert-card ${isValid ? "cert-card--valid" : "cert-card--revoked"}`}>
      <div className="cert-card__header">
        <span className="cert-card__token-id">Token #{tokenId}</span>
        <span className={`cert-card__badge ${isValid ? "badge--valid" : "badge--revoked"}`}>
          {isValid ? "✓ Valid" : "✕ Revoked"}
        </span>
      </div>

      <div className="cert-card__body">
        <div className="cert-card__row">
          <span className="cert-card__label">Student</span>
          <span className="cert-card__value">{cert.studentName}</span>
        </div>
        <div className="cert-card__row">
          <span className="cert-card__label">Degree</span>
          <span className="cert-card__value">{cert.degree}</span>
        </div>
        <div className="cert-card__row">
          <span className="cert-card__label">Institution</span>
          <span className="cert-card__value">{cert.institution}</span>
        </div>
        <div className="cert-card__row">
          <span className="cert-card__label">Issued</span>
          <span className="cert-card__value">{issueDate}</span>
        </div>
        {ownerAddress && (
          <div className="cert-card__row">
            <span className="cert-card__label">Owner</span>
            <span className="cert-card__value cert-card__value--mono">{ownerAddress}</span>
          </div>
        )}
      </div>

      <div className="cert-card__footer">
        <span className="cert-card__chain-label">Sepolia Testnet · EduVaultSBT</span>
        <span className="cert-card__sbt-label">⛓ Soulbound Token</span>
      </div>
    </div>
  );
}
