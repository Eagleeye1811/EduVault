import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("EduVaultSBT", function () {
  let contract;
  let admin, student, employer, institution, other;

  beforeEach(async function () {
    [admin, student, employer, institution, other] = await ethers.getSigners();
    contract = await ethers.deployContract("EduVaultSBT");
  });

  // ─────────────────────────────────────────────
  // Deployment
  // ─────────────────────────────────────────────

  describe("Deployment", function () {
    it("sets the deployer as admin", async function () {
      expect(await contract.admin()).to.equal(admin.address);
    });

    it("marks the deployer as an admin and sets adminCount to 1", async function () {
      expect(await contract.isAdmin(admin.address)).to.be.true;
      expect(await contract.adminCount()).to.equal(1);
    });

    it("initializes tokenCounter to 0", async function () {
      expect(await contract.getTotalCertificates()).to.equal(0);
    });
  });

  // ─────────────────────────────────────────────
  // issueCertificate
  // ─────────────────────────────────────────────

  describe("issueCertificate", function () {
    it("mints an SBT to a student and increments tokenCounter", async function () {
      await contract.issueCertificate(
        student.address,
        "Alice",
        "B.Sc Computer Science",
        "MIT"
      );
      expect(await contract.getTotalCertificates()).to.equal(1);
      expect(await contract.ownerOf(1)).to.equal(student.address);
    });

    it("stores the correct certificate data", async function () {
      await contract.issueCertificate(
        student.address,
        "Alice",
        "B.Sc Computer Science",
        "MIT"
      );
      const cert = await contract.verifyCertificate(1);
      expect(cert.tokenId).to.equal(1);
      expect(cert.studentName).to.equal("Alice");
      expect(cert.degree).to.equal("B.Sc Computer Science");
      expect(cert.institution).to.equal("MIT");
      expect(cert.isValid).to.be.true;
    });

    it("emits CertificateIssued event", async function () {
      await expect(
        contract.issueCertificate(
          student.address,
          "Alice",
          "B.Sc Computer Science",
          "MIT"
        )
      )
        .to.emit(contract, "CertificateIssued")
        .withArgs(1, student.address, "B.Sc Computer Science", "MIT");
    });

    it("reverts if called by non-admin", async function () {
      await expect(
        contract
          .connect(other)
          .issueCertificate(student.address, "Alice", "B.Sc CS", "MIT")
      ).to.be.revertedWith("EduVault: caller is not the admin");
    });

    it("reverts for zero address student", async function () {
      await expect(
        contract.issueCertificate(ethers.ZeroAddress, "Alice", "B.Sc CS", "MIT")
      ).to.be.revertedWith("EduVault: invalid student address");
    });

    it("reverts if studentName is empty", async function () {
      await expect(
        contract.issueCertificate(student.address, "", "B.Sc CS", "MIT")
      ).to.be.revertedWith("EduVault: student name required");
    });
  });

  // ─────────────────────────────────────────────
  // revokeCertificate
  // ─────────────────────────────────────────────

  describe("revokeCertificate", function () {
    beforeEach(async function () {
      await contract.issueCertificate(student.address, "Alice", "B.Sc CS", "MIT");
    });

    it("sets isValid to false", async function () {
      await contract.revokeCertificate(1);
      const cert = await contract.verifyCertificate(1);
      expect(cert.isValid).to.be.false;
    });

    it("emits CertificateRevoked event", async function () {
      await expect(contract.revokeCertificate(1))
        .to.emit(contract, "CertificateRevoked")
        .withArgs(1);
    });

    it("reverts if already revoked", async function () {
      await contract.revokeCertificate(1);
      await expect(contract.revokeCertificate(1)).to.be.revertedWith(
        "EduVault: certificate already revoked"
      );
    });

    it("reverts if token does not exist", async function () {
      await expect(contract.revokeCertificate(999)).to.be.revertedWith(
        "EduVault: token does not exist"
      );
    });

    it("reverts if called by non-admin", async function () {
      await expect(
        contract.connect(other).revokeCertificate(1)
      ).to.be.revertedWith("EduVault: caller is not the admin");
    });
  });

  // ─────────────────────────────────────────────
  // transfer (soulbound)
  // ─────────────────────────────────────────────

  describe("transfer (soulbound enforcement)", function () {
    it("always reverts", async function () {
      await expect(
        contract.connect(student).transfer(other.address, 1)
      ).to.be.revertedWith(
        "SBT: Transfers are not allowed. This is a Soulbound Token."
      );
    });
  });

  // ─────────────────────────────────────────────
  // employerVerify
  // ─────────────────────────────────────────────

  describe("employerVerify", function () {
    beforeEach(async function () {
      await contract.issueCertificate(student.address, "Alice", "B.Sc CS", "MIT");
    });

    it("logs timestamp in verificationLog", async function () {
      await contract.connect(employer).employerVerify(1);
      const ts = await contract.verificationLog(employer.address, 1);
      expect(ts).to.be.gt(0);
    });

    it("emits CertificateVerified event", async function () {
      await expect(contract.connect(employer).employerVerify(1))
        .to.emit(contract, "CertificateVerified")
        .withArgs(employer.address, 1, (v) => v > 0n);
    });

    it("reverts for non-existent token", async function () {
      await expect(
        contract.connect(employer).employerVerify(999)
      ).to.be.revertedWith("EduVault: token does not exist");
    });
  });

  // ─────────────────────────────────────────────
  // registerInstitution
  // ─────────────────────────────────────────────

  describe("registerInstitution", function () {
    it("registers an institution and marks it authorized", async function () {
      await contract.registerInstitution(institution.address, "MIT");
      expect(await contract.isAuthorizedInstitution(institution.address)).to.be.true;
    });

    it("emits InstitutionRegistered event", async function () {
      await expect(contract.registerInstitution(institution.address, "MIT"))
        .to.emit(contract, "InstitutionRegistered")
        .withArgs(institution.address, "MIT");
    });

    it("reverts for zero address", async function () {
      await expect(
        contract.registerInstitution(ethers.ZeroAddress, "MIT")
      ).to.be.revertedWith("EduVault: invalid address");
    });

    it("reverts for empty name", async function () {
      await expect(
        contract.registerInstitution(institution.address, "")
      ).to.be.revertedWith("EduVault: name required");
    });

    it("reverts if called by non-admin", async function () {
      await expect(
        contract.connect(other).registerInstitution(institution.address, "MIT")
      ).to.be.revertedWith("EduVault: caller is not the admin");
    });
  });

  // ─────────────────────────────────────────────
  // Admin management
  // ─────────────────────────────────────────────

  describe("Admin management", function () {
    it("grants admin privileges via addAdmin", async function () {
      await contract.addAdmin(other.address);
      expect(await contract.isAdmin(other.address)).to.be.true;
      expect(await contract.adminCount()).to.equal(2);
    });

    it("emits AdminAdded event", async function () {
      await expect(contract.addAdmin(other.address))
        .to.emit(contract, "AdminAdded")
        .withArgs(other.address);
    });

    it("allows a newly added admin to call admin-only functions", async function () {
      await contract.addAdmin(other.address);
      await contract
        .connect(other)
        .issueCertificate(student.address, "Alice", "B.Sc CS", "MIT");
      expect(await contract.getTotalCertificates()).to.equal(1);
    });

    it("reverts addAdmin if called by non-admin", async function () {
      await expect(
        contract.connect(other).addAdmin(student.address)
      ).to.be.revertedWith("EduVault: caller is not the admin");
    });

    it("reverts addAdmin for zero address", async function () {
      await expect(
        contract.addAdmin(ethers.ZeroAddress)
      ).to.be.revertedWith("EduVault: invalid address");
    });

    it("reverts addAdmin if account is already an admin", async function () {
      await expect(contract.addAdmin(admin.address)).to.be.revertedWith(
        "EduVault: already an admin"
      );
    });

    it("revokes admin privileges via removeAdmin", async function () {
      await contract.addAdmin(other.address);
      await contract.removeAdmin(other.address);
      expect(await contract.isAdmin(other.address)).to.be.false;
      expect(await contract.adminCount()).to.equal(1);
    });

    it("emits AdminRemoved event", async function () {
      await contract.addAdmin(other.address);
      await expect(contract.removeAdmin(other.address))
        .to.emit(contract, "AdminRemoved")
        .withArgs(other.address);
    });

    it("reverts removeAdmin if account is not an admin", async function () {
      await expect(contract.removeAdmin(other.address)).to.be.revertedWith(
        "EduVault: not an admin"
      );
    });

    it("reverts removeAdmin when removing the last admin", async function () {
      await expect(contract.removeAdmin(admin.address)).to.be.revertedWith(
        "EduVault: cannot remove the last admin"
      );
    });

    it("reverts removeAdmin if called by non-admin", async function () {
      await contract.addAdmin(other.address);
      await expect(
        contract.connect(student).removeAdmin(other.address)
      ).to.be.revertedWith("EduVault: caller is not the admin");
    });
  });

  // ─────────────────────────────────────────────
  // getStudentTokens
  // ─────────────────────────────────────────────

  describe("getStudentTokens", function () {
    it("returns all token IDs for a student", async function () {
      await contract.issueCertificate(student.address, "Alice", "B.Sc CS", "MIT");
      await contract.issueCertificate(student.address, "Alice", "M.Sc AI", "Stanford");
      const tokens = await contract.getStudentTokens(student.address);
      expect(tokens.map((t) => Number(t))).to.deep.equal([1, 2]);
    });

    it("returns empty array for unknown address", async function () {
      const tokens = await contract.getStudentTokens(other.address);
      expect(tokens.length).to.equal(0);
    });
  });
});
