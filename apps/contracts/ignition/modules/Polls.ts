import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

/**
 * Deploys Polls. On QoreChain the deployer needs a registered ML-DSA-87 key
 * and a live EVM authorisation window first (pnpm window register, then open).
 */
export default buildModule("PollsModule", (m) => {
  const polls = m.contract("Polls");
  return { polls };
});
