import React, { useState } from "react";
import { getContract, parseRevertReason } from "../utils/web3";
import TransactionStatus from "./TransactionStatus";

/**
 * Admin-only panel for issuing a new Soulbound Certificate.
 * Visible only when the connected wallet matches the contract admin address.
 */
export default function IssueCertificate({ signer }) {
  const [form, setForm] = useState({
    student:     "",
    studentName: "",
    degree:      "",
    institution: "",
  });
  const [txStatus, setTxStatus] = useState("idle");
  const [txHash,   setTxHash]   = useState("");
  const [txError,  setTxError]  = useState("");

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setTxStatus("loading");
    setTxHash("");
    setTxError("");

    try {
      const contract = getContract(signer);
      const tx = await contract.issueCertificate(
        form.student.trim(),
        form.studentName.trim(),
        form.degree.trim(),
        form.institution.trim()
      );
      setTxHash(tx.hash);
      await tx.wait();
      setTxStatus("success");
      setForm({ student: "", studentName: "", degree: "", institution: "" });
    } catch (err) {
      setTxStatus("error");
      setTxError(parseRevertReason(err));
    }
  }

  return (
    <section className="panel">
      <h2 className="panel__title">
        <span className="panel__icon">🎓</span> Issue Certificate
        <span className="badge badge--admin">Admin</span>
      </h2>
      <p className="panel__desc">
        Mint a Soulbound Token credential and bind it permanently to a student's
        wallet address.
      </p>

      <form className="form" onSubmit={handleSubmit}>
        <div className="form__group">
          <label className="form__label">Student Wallet Address</label>
          <input
            className="form__input"
            type="text"
            name="student"
            placeholder="0x…"
            value={form.student}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form__group">
          <label className="form__label">Student Full Name</label>
          <input
            className="form__input"
            type="text"
            name="studentName"
            placeholder="e.g. Alice Johnson"
            value={form.studentName}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form__group">
          <label className="form__label">Degree / Qualification</label>
          <input
            className="form__input"
            type="text"
            name="degree"
            placeholder="e.g. B.Sc. Computer Science"
            value={form.degree}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form__group">
          <label className="form__label">Issuing Institution</label>
          <input
            className="form__input"
            type="text"
            name="institution"
            placeholder="e.g. MIT"
            value={form.institution}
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
            <><span className="spinner spinner--sm" /> Minting SBT…</>
          ) : (
            "Issue Certificate"
          )}
        </button>
      </form>

      <TransactionStatus
        status={txStatus}
        txHash={txHash}
        error={txError}
        message="Certificate issued successfully!"
      />
    </section>
  );
}
