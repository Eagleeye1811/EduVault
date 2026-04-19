import React, { useState } from "react";
import { getContract, parseRevertReason, formatTimestamp } from "../utils/web3";
import TransactionStatus from "./TransactionStatus";

/**
 * Panel that lets an employer submit an on-chain verification event
 * for a credential, permanently logging it to the blockchain.
 */
export default function EmployerVerify({ signer, walletAddress }) {
  const [tokenId,  setTokenId]  = useState("");
  const [txStatus, setTxStatus] = useState("idle");
  const [txHash,   setTxHash]   = useState("");
  const [txError,  setTxError]  = useState("");
  const [eventLog, setEventLog] = useState(null);

  async function handleVerify(e) {
    e.preventDefault();
    setTxStatus("loading");
    setTxHash("");
    setTxError("");
    setEventLog(null);

    try {
      const contract = getContract(signer);
      const tx = await contract.employerVerify(BigInt(tokenId));
      setTxHash(tx.hash);
      const receipt = await tx.wait();

      // Parse the CertificateVerified event from the receipt logs
      const iface    = contract.interface;
      let parsedEvent = null;
      for (const log of receipt.logs) {
        try {
          const parsed = iface.parseLog(log);
          if (parsed?.name === "CertificateVerified") {
            parsedEvent = parsed;
            break;
          }
        } catch {
          // not a matching log
        }
      }

      if (parsedEvent) {
        setEventLog({
          verifier:  parsedEvent.args.verifier,
          tokenId:   parsedEvent.args.tokenId?.toString(),
          timestamp: formatTimestamp(parsedEvent.args.timestamp),
        });
      }

      setTxStatus("success");
    } catch (err) {
      setTxStatus("error");
      setTxError(parseRevertReason(err));
    }
  }

  return (
    <section className="panel">
      <h2 className="panel__title">
        <span className="panel__icon">🏢</span> Employer Verification
      </h2>
      <p className="panel__desc">
        Employers can log an on-chain verification event to permanently record
        that they have reviewed a candidate's credential.
      </p>

      <form className="form form--inline" onSubmit={handleVerify}>
        <div className="form__group form__group--grow">
          <label className="form__label">Token ID to Verify</label>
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
          className="btn btn--secondary btn--verify"
          type="submit"
          disabled={txStatus === "loading"}
        >
          {txStatus === "loading" ? (
            <><span className="spinner spinner--sm" /> Logging…</>
          ) : (
            "Log Verification"
          )}
        </button>
      </form>

      <TransactionStatus
        status={txStatus}
        txHash={txHash}
        error={txError}
        message="Verification logged on-chain!"
      />

      {eventLog && (
        <div className="event-log">
          <h3 className="event-log__title">CertificateVerified Event</h3>
          <div className="event-log__row">
            <span className="event-log__key">Verifier</span>
            <span className="event-log__val event-log__val--mono">{eventLog.verifier}</span>
          </div>
          <div className="event-log__row">
            <span className="event-log__key">Token ID</span>
            <span className="event-log__val">#{eventLog.tokenId}</span>
          </div>
          <div className="event-log__row">
            <span className="event-log__key">Timestamp</span>
            <span className="event-log__val">{eventLog.timestamp}</span>
          </div>
        </div>
      )}
    </section>
  );
}
