# Verifiable Chain of Custody for Digital Forensic Evidence

This project implements a blockchain-based solution for maintaining a verifiable chain of custody for digital forensic evidence. Using Clarity smart contracts on the Stacks blockchain, it ensures the integrity, transparency, and immutability of evidence from acquisition to court presentation.

## Overview

The system tracks digital forensic evidence through its entire lifecycle using tamper-proof blockchain records. Each stage of evidence handling is cryptographically logged, creating an auditable trail that meets legal admissibility requirements.

Key features include:
- Tamper-proof evidence tracking using blockchain technology
- Role-based access control for different stakeholders
- Immutable chain of custody records
- Cross-jurisdictional evidence transfer capabilities
- Comprehensive audit trails for legal proceedings

## Project Structure

```
├── contracts/                 # Clarity smart contracts
├── docs/                      # Project documentation
├── rules/                     # Clarity development guidelines
│   ├── clarity-architecture-patterns.md
│   ├── clarity-best-practices.md
│   ├── clarity-language-rules.md
│   ├── clarity-security-rules.md
│   └── clarity-testing-deployment.md
├── settings/                  # Configuration files
│   └── Devnet.toml            # Development network configuration
├── tests/                     # Unit tests for smart contracts
├── Clarinet.toml              # Project configuration
├── package.json               # Node.js dependencies and scripts
├── tsconfig.json              # TypeScript configuration
└── vitest.config.js           # Testing framework configuration
```

## Core Contracts

1. **CaseRegistry** - Manages creation and lifecycle tracking of forensic cases
2. **EvidenceItem** - Registers and tracks digital evidence metadata
3. **ChainOfCustody** - Implements evidence transfer actions and records transactions
4. **RoleAccessControl** - Manages role-based access control for investigators and legal roles
5. **CaseTransfer** - Facilitates secure transfer of cases and evidence between custodians

## Technology Stack

- **Clarity**: Smart contract language for the Stacks blockchain
- **Stacks Blockchain**: Layer-2 blockchain anchored to Bitcoin
- **Clarinet**: Development tool suite for Clarity smart contracts
- **TypeScript**: For testing and development tooling
- **Vitest**: Testing framework with Clarinet integration

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- [Clarinet](https://github.com/hirosystems/clarinet)

## Setup

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd Verifiable-Chain-of-Custody-for-Digital-Forensic-Evidence
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

## Development Workflow

### Testing

Run all tests:
```bash
npm test
```

Run tests with coverage and cost reporting:
```bash
npm run test:report
```

Run tests in watch mode (automatically re-runs when files change):
```bash
npm run test:watch
```

### Smart Contract Development

1. Add new contracts to the `contracts/` directory
2. Update the `Clarinet.toml` file to include new contracts
3. Write unit tests in the `tests/` directory
4. Run tests to verify contract functionality

### Development Network

Start a local development network:
```bash
clarinet devnet start
```

This will launch a local Stacks network with pre-funded accounts for testing.

## Configuration Files

### Clarinet.toml

Main project configuration file that defines:
- Project metadata
- Contract paths and deployment settings
- Analysis passes for code quality checks

### settings/Devnet.toml

Development network configuration that defines:
- Account mnemonics and balances
- Network settings
- Stacking orders for proof-of-transfer

### package.json

Node.js configuration that defines:
- Development dependencies
- Test scripts
- Project metadata

## Clarity Development Guidelines

The `rules/` directory contains comprehensive guidelines for Clarity development:

- **clarity-architecture-patterns.md**: Recommended architectural patterns for Clarity contracts
- **clarity-best-practices.md**: Coding standards and best practices
- **clarity-language-rules.md**: Language-specific rules and restrictions
- **clarity-security-rules.md**: Security considerations and vulnerability prevention
- **clarity-testing-deployment.md**: Testing strategies and deployment guidelines

## Testing Framework

The project uses Vitest with a custom Clarinet environment for testing Clarity contracts:

- Tests are written in TypeScript
- The environment automatically initializes a simulated Stacks network
- Custom matchers are available for working with Clarity values
- Coverage and cost reporting can be generated

## Deployment

To deploy contracts to a Stacks network:

1. Configure deployment settings in `Clarinet.toml`
2. Use Clarinet to deploy:
   ```bash
   clarinet deploy
   ```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## References

- [Clarity Documentation](https://docs.stacks.co/clarity)
- [Stacks Blockchain Documentation](https://docs.stacks.co/)
- [Clarinet Documentation](https://docs.hiro.so/clarinet)