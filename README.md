# EduVault — Blockchain Academic Credential DApp

> Experiment 8 · Soulbound Token (SBT) Credential Management on Ethereum Sepolia Testnet

EduVault is a full-stack Web3 decentralised application that issues, manages, and verifies academic credentials as **Soulbound Tokens (SBTs)** — non-transferable NFTs permanently bound to a student's wallet address. The contract is deployed on the **Sepolia Testnet** and the frontend is built with React + ethers.js v6.

---

## Deployment Details

| Field | Value |
|---|---|
| **Contract Address** | `0x8Ac08b558854449DAfd1c77BC12a015Ab9B739F1` |
| **Deployer Address** | `0xE896A460b10f93FF1b8A512E7f54092c85bA3f4e` |
| **Deployment Tx Hash** | `0xcf359c5ad635e462251eb8b8e6757ad9fb59b252fe0315fc9515b30909459d10` |
| **Network** | Sepolia Testnet (chainId `11155111`) |
| **Deployed Block** | `10594434` |
| **Gas Used** | ~0.003 SepoliaETH |
| **Solidity Version** | `^0.8.19` |
| **ethers.js** | v6 |

**Etherscan Links**
- Contract: https://sepolia.etherscan.io/address/0x8Ac08b558854449DAfd1c77BC12a015Ab9B739F1
- Deployment Tx: https://sepolia.etherscan.io/tx/0xcf359c5ad635e462251eb8b8e6757ad9fb59b252fe0315fc9515b30909459d10

---

## Project Structure

```
EduVault/
├── contracts/
│   └── EduVaultSBT.sol          # Solidity smart contract (Remix IDE)
│
├── client/                       # React frontend (CRA)
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── contracts/
│   │   │   └── EduVaultSBT.json  # ABI + deployment metadata
│   │   ├── utils/
│   │   │   └── web3.js           # connectWallet, getContract, switchToSepolia
│   │   ├── components/
│   │   │   ├── WalletConnect.jsx
│   │   │   ├── CertificateCard.jsx
│   │   │   ├── TransactionStatus.jsx
│   │   │   ├── IssueCertificate.jsx
│   │   │   ├── VerifyCertificate.jsx
│   │   │   ├── EmployerVerify.jsx
│   │   │   ├── StudentPortfolio.jsx
│   │   │   ├── RegisterInstitution.jsx
│   │   │   └── TransferTest.jsx
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── index.js
│   ├── .env
│   └── package.json
│
└── README.md
```

---

## Smart Contract Overview

**`EduVaultSBT.sol`** — a unified Solidity contract combining certificate issuance and verification:

### State Variables
| Variable | Type | Purpose |
|---|---|---|
| `admin` | `address` | Set to `msg.sender` in constructor; has privileged access |
| `tokenCounter` | `uint256` | Auto-incrementing token ID counter |

### Structs
- **`Certificate`** — `tokenId`, `studentName`, `degree`, `institution`, `issueDate` (block timestamp), `isValid`
- **`Institution`** — `name`, `isAuthorized`, `registeredAt`

### Key Functions
| Function | Access | Description |
|---|---|---|
| `issueCertificate(student, studentName, degree, institution)` | Admin only | Mints SBT, emits `CertificateIssued` |
| `transfer(to, tokenId)` | Public | Always reverts — SBTs cannot be transferred |
| `revokeCertificate(tokenId)` | Admin only | Sets `isValid = false`, emits `CertificateRevoked` |
| `verifyCertificate(tokenId)` | View | Returns full `Certificate` struct |
| `employerVerify(tokenId)` | Public | Logs timestamp in `verificationLog`, emits `CertificateVerified` |
| `registerInstitution(addr, name)` | Admin only | Authorizes an institution, emits `InstitutionRegistered` |
| `isAuthorizedInstitution(addr)` | View | Returns `bool` |
| `getStudentTokens(student)` | View | Returns `uint256[]` of all token IDs for a wallet |
| `getTotalCertificates()` | View | Returns `tokenCounter` |

### Events
```solidity
event CertificateIssued(uint256 indexed tokenId, address indexed student, string degree, string institution);
event CertificateRevoked(uint256 indexed tokenId);
event CertificateVerified(address indexed verifier, uint256 indexed tokenId, uint256 timestamp);
event InstitutionRegistered(address indexed institutionAddr, string name);
```

---

## Frontend Features

| Panel | Description | Admin Only |
|---|---|---|
| **Wallet Connect** | MetaMask connection, address, SepoliaETH balance | No |
| **Verify Certificate** | Look up any token ID, view all fields + validity badge | No |
| **Student Portfolio** | View all SBTs held by any wallet address | No |
| **Employer Verify** | Log an on-chain verification event, view emitted event args | No |
| **Transfer Test** | Attempt transfer → contract reverts with SBT message | No |
| **Issue Certificate** | Mint new SBT to a student wallet | Yes |
| **Register Institution** | Authorize an institution address on-chain | Yes |

---

## Workflow: Remix + MetaMask Deployment (Experiment 8)

1. **Open Remix IDE** → https://remix.ethereum.org
2. Create `EduVaultSBT.sol` under the `contracts/` folder and paste the contract code.
3. **Compile** with Solidity `v0.8.19` (Compiler tab → enable "Auto compile" or click Compile).
4. **Deploy**:
   - Environment: `Injected Provider - MetaMask`
   - Ensure MetaMask is on **Sepolia Testnet**
   - Click **Deploy** and confirm in MetaMask
5. **Copy** the deployed contract address and ABI into `client/src/contracts/EduVaultSBT.json`
6. **Verify** the transaction on https://sepolia.etherscan.io

---

## Local Development

### Prerequisites
- Node.js ≥ 18
- MetaMask browser extension
- Sepolia testnet ETH (get from https://sepoliafaucet.com)

### Setup & Run

```bash
# Clone / open the project
cd EduVault/client

# Install dependencies
npm install

# Start the development server
npm start
```

The app will open at `http://localhost:3000`. Connect MetaMask — it will automatically prompt to switch to Sepolia if you are on the wrong network.

### Environment Variables

The `.env` file in `client/` pre-configures the deployed contract:

```
REACT_APP_CONTRACT_ADDRESS=0x8Ac08b558854449DAfd1c77BC12a015Ab9B739F1
REACT_APP_CHAIN_ID=11155111
```

---

## Soulbound Token Property

The contract enforces the soulbound property at the protocol level:

```solidity
function transfer(address, uint256) external pure {
    revert("SBT: Transfers are not allowed. This is a Soulbound Token.");
}
```

This ensures that academic credentials **cannot be transferred, sold, or delegated**. They are permanently linked to the recipient's wallet and can only be revoked by the admin.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Smart Contract | Solidity 0.8.19, Remix IDE |
| Blockchain | Ethereum Sepolia Testnet |
| Wallet | MetaMask (Injected Provider) |
| Frontend | React 18, ethers.js v6 |
| Styling | Pure CSS (dark theme) |
| Explorer | Sepolia Etherscan |
