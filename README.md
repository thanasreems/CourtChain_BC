# JusticeChain

JusticeChain is a blockchain-based legal evidence platform for secure case and evidence management.

It includes:

- a frontend for registration, login, and dashboard pages
- a backend API for users, evidence, FIRs, and cases
- a blockchain project for storing evidence data on-chain

## Folder Layout

```text
frontend/   Web pages and browser scripts
backend/    Express API server
blockchain/ Hardhat smart contract project
```

## Quick Start

### Backend

```bash
cd backend
npm install
npm run dev
```

The backend runs at `http://localhost:5000`.

### Frontend

Open `frontend/index.html` in your browser.

If needed, update these values in `frontend/script.js`:

- `API_BASE_URL`
- `CONTRACT_ADDRESS`

### Blockchain

```bash
cd blockchain
npm install
npx hardhat compile
```

To deploy to Sepolia:

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

After deployment, copy the contract address into `frontend/script.js`.

## Main Features

- MetaMask wallet connection
- Role-based dashboard for Citizen, Police, Lawyer, Judge, and Admin
- Evidence upload with optional files
- Smart contract support for blockchain evidence storage
- Backend APIs for authentication and case tracking

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
