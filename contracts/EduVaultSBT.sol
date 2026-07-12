// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title EduVaultSBT
 * @notice Soulbound Token (SBT) contract for academic credential management.
 *         Tokens are non-transferable by design — they are permanently bound
 *         to the recipient's wallet address.
 * @dev Deploy via Remix IDE + MetaMask Injected Provider on Sepolia Testnet.
 *      Deployed at: 0x8Ac08b558854449DAfd1c77BC12a015Ab9B739F1 (Sepolia)
 */
contract EduVaultSBT {
    // ─────────────────────────────────────────────
    // State Variables
    // ─────────────────────────────────────────────

    address public admin;
    uint256 public tokenCounter;
    uint256 public adminCount;

    // ─────────────────────────────────────────────
    // Structs
    // ─────────────────────────────────────────────

    struct Certificate {
        uint256 tokenId;
        string  studentName;
        string  degree;
        string  institution;
        uint256 issueDate;
        bool    isValid;
    }

    struct Institution {
        string  name;
        bool    isAuthorized;
        uint256 registeredAt;
    }

    // ─────────────────────────────────────────────
    // Mappings
    // ─────────────────────────────────────────────

    mapping(uint256 => Certificate)              public certificates;
    mapping(uint256 => address)                  public ownerOf;
    mapping(address => uint256[])                public studentTokens;
    mapping(address => Institution)              public institutions;
    mapping(address => bool)                     public admins;
    /// @dev verificationLog[employer][tokenId] = timestamp of last verification
    mapping(address => mapping(uint256 => uint256)) public verificationLog;

    // ─────────────────────────────────────────────
    // Events
    // ─────────────────────────────────────────────

    event CertificateIssued(
        uint256 indexed tokenId,
        address indexed student,
        string  degree,
        string  institution
    );

    event CertificateRevoked(uint256 indexed tokenId);

    event CertificateVerified(
        address indexed verifier,
        uint256 indexed tokenId,
        uint256         timestamp
    );

    event InstitutionRegistered(
        address indexed institutionAddr,
        string          name
    );

    event AdminAdded(address indexed account);
    event AdminRemoved(address indexed account);

    // ─────────────────────────────────────────────
    // Modifiers
    // ─────────────────────────────────────────────

    modifier onlyAdmin() {
        require(admins[msg.sender], "EduVault: caller is not the admin");
        _;
    }

    // ─────────────────────────────────────────────
    // Constructor
    // ─────────────────────────────────────────────

    constructor() {
        admin = msg.sender;
        admins[msg.sender] = true;
        adminCount = 1;
        tokenCounter = 0;
    }

    // ─────────────────────────────────────────────
    // Admin Management
    // ─────────────────────────────────────────────

    /**
     * @notice Grants admin privileges to another wallet address.
     * @dev Only callable by an existing admin.
     */
    function addAdmin(address account) external onlyAdmin {
        require(account != address(0), "EduVault: invalid address");
        require(!admins[account], "EduVault: already an admin");

        admins[account] = true;
        adminCount++;

        emit AdminAdded(account);
    }

    /**
     * @notice Revokes admin privileges from a wallet address.
     * @dev Only callable by an existing admin. The last remaining admin
     *      cannot be removed, to prevent the contract from being left
     *      without any admin.
     */
    function removeAdmin(address account) external onlyAdmin {
        require(admins[account], "EduVault: not an admin");
        require(adminCount > 1, "EduVault: cannot remove the last admin");

        admins[account] = false;
        adminCount--;

        emit AdminRemoved(account);
    }

    /**
     * @notice Returns whether an address currently holds admin privileges.
     */
    function isAdmin(address account) external view returns (bool) {
        return admins[account];
    }

    // ─────────────────────────────────────────────
    // Core SBT Functions
    // ─────────────────────────────────────────────

    /**
     * @notice Issues a new Soulbound Certificate to a student wallet.
     * @dev Only callable by admin. tokenCounter is used as the token ID.
     */
    function issueCertificate(
        address student,
        string  memory studentName,
        string  memory degree,
        string  memory institution
    ) external onlyAdmin {
        require(student != address(0), "EduVault: invalid student address");
        require(bytes(studentName).length > 0, "EduVault: student name required");
        require(bytes(degree).length > 0, "EduVault: degree required");
        require(bytes(institution).length > 0, "EduVault: institution required");

        tokenCounter++;
        uint256 newTokenId = tokenCounter;

        certificates[newTokenId] = Certificate({
            tokenId:     newTokenId,
            studentName: studentName,
            degree:      degree,
            institution: institution,
            issueDate:   block.timestamp,
            isValid:     true
        });

        ownerOf[newTokenId]          = student;
        studentTokens[student].push(newTokenId);

        emit CertificateIssued(newTokenId, student, degree, institution);
    }

    /**
     * @notice Reverts unconditionally — SBTs cannot be transferred.
     * @dev Satisfies the soulbound property: tokens are permanently bound
     *      to the original recipient and may not be moved.
     */
    function transfer(address, uint256) external pure {
        revert("SBT: Transfers are not allowed. This is a Soulbound Token.");
    }

    /**
     * @notice Revokes a certificate, marking it as invalid.
     * @dev Only callable by admin. The token record is preserved on-chain.
     */
    function revokeCertificate(uint256 tokenId) external onlyAdmin {
        require(ownerOf[tokenId] != address(0), "EduVault: token does not exist");
        require(certificates[tokenId].isValid, "EduVault: certificate already revoked");

        certificates[tokenId].isValid = false;

        emit CertificateRevoked(tokenId);
    }

    // ─────────────────────────────────────────────
    // View / Query Functions
    // ─────────────────────────────────────────────

    /**
     * @notice Returns the full Certificate struct for a given token ID.
     */
    function verifyCertificate(uint256 tokenId)
        external
        view
        returns (Certificate memory)
    {
        require(ownerOf[tokenId] != address(0), "EduVault: token does not exist");
        return certificates[tokenId];
    }

    /**
     * @notice Logs an employer's on-chain verification of a credential.
     * @dev Records block.timestamp in verificationLog and emits an event.
     */
    function employerVerify(uint256 tokenId) external {
        require(ownerOf[tokenId] != address(0), "EduVault: token does not exist");

        uint256 ts = block.timestamp;
        verificationLog[msg.sender][tokenId] = ts;

        emit CertificateVerified(msg.sender, tokenId, ts);
    }

    /**
     * @notice Authorizes an institution address on-chain.
     * @dev Only callable by admin.
     */
    function registerInstitution(
        address institutionAddr,
        string  memory name
    ) external onlyAdmin {
        require(institutionAddr != address(0), "EduVault: invalid address");
        require(bytes(name).length > 0, "EduVault: name required");

        institutions[institutionAddr] = Institution({
            name:         name,
            isAuthorized: true,
            registeredAt: block.timestamp
        });

        emit InstitutionRegistered(institutionAddr, name);
    }

    /**
     * @notice Returns whether an address is a registered/authorized institution.
     */
    function isAuthorizedInstitution(address addr) external view returns (bool) {
        return institutions[addr].isAuthorized;
    }

    /**
     * @notice Returns all token IDs owned by a student wallet.
     */
    function getStudentTokens(address student)
        external
        view
        returns (uint256[] memory)
    {
        return studentTokens[student];
    }

    /**
     * @notice Returns the total number of certificates ever issued.
     */
    function getTotalCertificates() external view returns (uint256) {
        return tokenCounter;
    }
}
