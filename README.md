# Pnyx

**Governance for QoreChain, signed with post-quantum keys.** Pnyx shows QoreChain's on-chain proposals with a live tally against the chain's own rules, lets you vote and propose through QoreX, and adds community polls where every vote is signed with the voter's ML-DSA-87 key and checked on chain.

Built for the QoreChain “Build Before Q-Day” fest, **Quantum Pass** category. Testnet only (`qorechain-diana`, EVM chain 9800).

**Live demo:** [pnyx-six.vercel.app](https://pnyx-six.vercel.app) · **Network:** QoreChain testnet (`qorechain-diana`, EVM chain id 9800) · **Licence:** MIT

## 1. What's at stake

On the QoreChain testnet, proposals 52 and 54 were rejected with a final tally of zero for every option: nobody voted. A proposal votes for only 4 hours (1 hour if expedited), so people miss it. And a quick community question has no home at all: off-chain polls are cheap to fake, while a poll that counts one vote per account is only as honest as the check on who signed it.

## 2. The design

| Part | What it does |
|---|---|
| **Proposals** | Lists the 20 latest proposals from QoreChain REST, with a countdown, the live tally, turnout against bonded stake, and whether the proposal is on track under the chain's quorum (33.4%), threshold (50%, 66.7% expedited) and veto (33.4%) rules. |
| **Vote and propose** | Builds `MsgVote` and a text `MsgSubmitProposal` (10 QOR deposit) with `@qorechain/sdk` and sends them through QoreX `signAndBroadcast`, which shows the decoded message and signs hybrid (secp256k1 + ML-DSA-87). |
| **Polls** | `Polls.sol` on the QoreChain EVM. Anyone can open a poll (2–8 options, up to 30 days, 5 a day per account). Voting is a text the voter signs in QoreX with `signArbitrary`; the contract rebuilds that text and checks the ML-DSA-87 signature with the `pqcVerify` precompile against the key `pqcKeyStatus` reports for the voter. |
| **Results** | Each voter's bonded stake at the block the poll was created (REST with `x-cosmos-block-height`), shown as stake-weighted shares beside a plain headcount. |

### What a poll vote signs

```
pnyx-v1|poll|<chainId>|<polls contract>|<pollId>|<option>|<voter>|<nonce>|<expiry>
```

QoreX signs `qorechain-msg-v1|qorechain-diana|` followed by that text, so a signature is bound to the Cosmos chain id, the EVM chain id, this contract, the poll, the option, the voter, a single-use nonce and an expiry at most one hour ahead.

### What the contract checks (`contracts/pq/PqcGate.sol`)

1. The signature is 4,627 bytes; the text is 1–4,096 bytes and doesn't start with `qorechain-`.
2. `pqcKeyStatus(voter)` at `0x…0a02`: the voter has a registered key, it is ML-DSA-87 (algorithm 1), and it was registered **with proof of possession** (otherwise anyone could register someone else's public key).
3. `pqcVerify(pubkey, signature, "qorechain-msg-v1|qorechain-diana|" + text)` at `0x…0a01` returns true.
4. Every precompile call **fails closed**: a revert, or the empty answer an inactive precompile gives, refuses the vote.
5. The nonce was never used by that voter, the expiry hasn't passed, the poll is open and the option exists.

`Voted` records the hash of the key that checked the vote. If a voter rotates their key, signatures from the old key are refused from then on; votes already counted keep the key hash recorded at the time, and a new vote with the new key replaces the old one.

## 3. Live on testnet

| | |
|---|---|
| `Polls` | `0x8F15D24510481a8c88acc782f3Df3B30c9c23D8e` (`qor13u2ay3gsfqdgez9vc7p08hemxryuy0vwzj8vfl`) |
| Deploy transaction | `0x16842135c96dfaa016b7d14687ef2f3eb48ff0d168ad1a5351416bd6c2d92bbc` (block 11,127,320) |
| ABI | `apps/web/src/chain/generated/contracts.ts` (written by `pnpm --filter contracts export:abi`) |

A first poll and three ML-DSA-signed votes were cast on this deployment from test accounts; each `castVote` used about 326,000–343,000 gas.

## 4. Run your own copy

Requirements: Node.js 22 or later, pnpm 11.

```
pnpm install
pnpm --filter contracts test     # contract tests on Hardhat's simulated network
pnpm --filter web test           # web unit tests
pnpm --filter web dev            # http://localhost:5173
```

The web app talks to the public testnet endpoints directly (they send `Access-Control-Allow-Origin: *`). Set `VITE_QORE_REST` to use another REST endpoint.

To vote you need QoreX (extension 0.4.0+ or app 1.2.1+) on the testnet, with a post-quantum key registered: QoreX registers it with your first transaction. Poll votes use QoreX's EVM lane too, which signs only for accounts imported from MetaMask (coin type 60).

### Deploy your own `Polls`

In `apps/contracts`, copy `.env.example` to `.env` and set `PRIVATE_KEY` and `QORE_MNEMONIC` for a funded testnet account (never commit them). Then:

```
pnpm window register    # once: register the account's ML-DSA-87 key
pnpm window open        # open an EVM window before deploying
pnpm run deploy         # Ignition deploy of Polls to the testnet (confirm with y)
pnpm check:precompiles  # live pqcKeyStatus / pqcVerify answers, no state override
pnpm export:abi         # writes the ABI and address into apps/web
```

### Settings

| Name | Where | Meaning |
|---|---|---|
| `PRIVATE_KEY`, `QORE_MNEMONIC` | `apps/contracts/.env` | Deployer account (secret) |
| `QORE_NETWORK`, `QORE_WINDOW_BLOCKS`, `QORE_WINDOW_TXS` | `apps/contracts/.env` | Window helper options |
| `VITE_QORE_REST` | `apps/web` | Optional REST endpoint |
| `VITE_WALLETCONNECT_PROJECT_ID` | `apps/web` | Only if you add a WalletConnect wallet |

## 5. Building blocks

```
apps/contracts   create-qorechain-dapp hardhat template (Hardhat 3 + viem): Polls, PqcGate, TextParts, tests
apps/web         create-qorechain-dapp viem-wagmi template (Vite + React + wagmi + RainbowKit with QoreX)
```

Both apps were generated with the official scaffolder and keep its structure:

```
npx create-qorechain-dapp@0.14.0 contracts --template hardhat --network testnet --package-manager pnpm --yes --no-install
npx create-qorechain-dapp@0.14.0 web --template viem-wagmi --network testnet --package-manager pnpm --yes --no-install
```

QoreChain kits used: `@qorechain/sdk` (governance messages, address conversion, the window helper), `@qorechain/evm` and `@qorechain/qorex-rainbowkit` (from the template), and `@qorechain/pqc` (real ML-DSA-87 signatures in the contract tests).

## 6. Checks we ran

- **Contracts (29 tests, plus the template's 2 for Counter):** every rule of `PqcGate` (length, size, reserved prefix, no key, key without proof of possession, wrong algorithm, a rotated key, a forged signature, a reverting or inactive precompile), the signed texts against shared vectors, and every rule of `Polls` (shape, limits, replay, expiry, closed poll, bad option, replacement). The precompiles are replaced on Hardhat by test doubles installed at `0x…0a01`/`0x…0a02`; the verify double answers true only for inputs a real ML-DSA-87 verification (`@qorechain/pqc`) accepted first.
- **Web (51 tests):** the rule rows (each row's own denominator, tiny votes never shown as 0%, expedited threshold, the chain's verdict for closed proposals), the poll receipt rebuilt from a transaction, explorer links, the landing numbers, the poll form limits, the same text vectors, the QoreX wrapper against a fake provider, governance message encoding round trips, the tally rules, stake-at-height reads (including the fallback when the node no longer keeps that height), poll results and every refusal message.

## 7. What it doesn't do yet

- The post-quantum precompiles exist on the QoreChain testnet only; mainnet needs a chain upgrade and a governance vote first.
- Poll votes need a QoreX account imported from MetaMask (coin type 60) for the EVM lane.
- Stake weights are computed in the browser from REST: QoreChain has no staking precompile, so the contract counts accounts, not stake. When the node no longer keeps the snapshot height, results say so and use the current stake.
- The web bundle is large (about 860 kB gzip) because the SDK ships every QoreChain message type.

## 8. Sources and credits

- QoreChain: `create-qorechain-dapp` templates, `@qorechain/sdk`, `@qorechain/evm`, `@qorechain/qorex-rainbowkit`, `@qorechain/pqc`, and the precompile interface documented in `qorechain-core`.
- Hardhat, viem, wagmi, RainbowKit, React, React Router, Vite, Vitest, TanStack Query.
- Tally rules follow the Cosmos SDK `x/gov` module.

### Look

The interface is built with Tailwind CSS (through its Vite plugin) on a calm, architectural look: near-black ink on white and soft greys, hairline rules and pill buttons. The look is adapted from “Handshake — Residential Architects”, a reference design. No content, imagery or layout was taken from it.

| What | Licence |
|---|---|
| Inter, self-hosted through `@fontsource-variable/inter` | SIL Open Font License 1.1 (fonts); MIT (packaging) |
| Lucide icons (`lucide-react`) | ISC |
| Tailwind CSS (`tailwindcss`, `@tailwindcss/vite`) | MIT |
| Radix Primitives (`@radix-ui/react-dialog`, for the proposal confirmation) | MIT |

Every text and interface colour pair was checked against WCAG 2.2 AA with a script. The reference design's light grey `#9a9a9a` and `#6b6b6b` on the darker panel fail as text, so text uses `#666666`; the lighter grey is kept for decoration only. Status is always an icon plus words, never colour alone, and the vote colours carry a gap, a hatch for “No with veto” and a text label.

## 9. Licence

MIT. See [LICENSE](LICENSE).
