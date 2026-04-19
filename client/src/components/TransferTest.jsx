import React, { useState } from "react";
import { getContract, parseRevertReason } from "../utils/web3";

/**
 * Soulbound Transfer Test panel — attempts to call transfer() on the contract,
 * which always reverts with the SBT message. The UI displays the revert reason
 * as a visible error alert to demonstrate the soulbound property.
 */
export default function TransferTest({ signer, walletAddress }) {
  const [toAddress, setToAddress] = useState("");
  const [tokenId,   setTokenId]   = useState("");
  const [status,    setStatus]    = useState("idle"); // idle | loading | reverted
  const [revertMsg, setRevertMsg] = useState("");

  async function handleTransferAttempt(e) {
    e.preventDefault();
    setStatus("loading");
    setRevertMsg("");

    try {
      const contract = getContract(signer);
      await contract.transfer(toAddress.trim(), BigInt(tokenId));
      // Should never reach here — contract always reverts
      setStatus("idle");
    } catch (err) {
      const reason = parseRevertReason(err);
      setRevertMsg(reason);
      setStatus("reverted");
    }
  }

  function reset() {
    setStatus("idle");
    setRevertMsg("");
    setToAddress("");
    setTokenId("");
  }

  return (
    <section className="panel panel--warning">
      <h2 className="panel__title">
        <span className="panel__icon">🔒</span> Transfer Test
        <span className="badge badge--warn">SBT Enforcement</span>
      </h2>
      <p className="panel__desc">
        Attempt to transfer a Soulbound Token to confirm that the contract
        enforces non-transferability. The transaction will always revert.
      </p>

      <form className="form" onSubmit={handleTransferAttempt}>
        <div className="form__group">
          <label className="form__label">Recipient Address</label>
          <input
            className="form__input"
            type="text"
            placeholder="0x… (any valid address)"
            value={toAddress}
            onChange={(e) => setToAddress(e.target.value)}
            required
          />
        </div>

        <div className="form__group">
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
          className="btn btn--danger btn--full"
          type="submit"
          disabled={status === "loading"}
        >
          {status === "loading" ? (
            <><span className="spinner spinner--sm" /> Attempting Transfer…</>
          ) : (
            "Attempt Transfer (Will Revert)"
          )}
        </button>
      </form>

      {status === "reverted" && (
        <div className="sbt-revert-alert" role="alert">
          <div className="sbt-revert-alert__icon">⛔</div>
          <div className="sbt-revert-alert__body">
            <strong>Transaction Reverted — Soulbound Token Enforced</strong>
            <p className="sbt-revert-alert__reason">
              {revertMsg || "SBT: Transfers are not allowed. This is a Soulbound Token."}
            </p>
          </div>
          <button
            className="btn btn--ghost btn--sm"
            type="button"
            onClick={reset}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="sbt-info-box">
        <span className="sbt-info-box__icon">ℹ️</span>
        <span>
          Per EIP-5192, Soulbound Tokens are permanently bound to the recipient
          wallet. The <code>transfer()</code> function is intentionally hardcoded
          to revert on every call, making the token non-transferable at the
          protocol level.
        </span>
      </div>
    </section>
  );
}
