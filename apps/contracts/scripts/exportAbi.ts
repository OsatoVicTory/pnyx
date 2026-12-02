/**
 * Writes the Polls ABI and its deployed address into the web app.
 *   pnpm export:abi
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";

const CHAIN = "chain-9800";
const artifact = JSON.parse(readFileSync("artifacts/contracts/polls/Polls.sol/Polls.json", "utf8")) as { abi: unknown };
const deployedFile = `ignition/deployments/${CHAIN}/deployed_addresses.json`;
const address = existsSync(deployedFile)
  ? (JSON.parse(readFileSync(deployedFile, "utf8")) as Record<string, string>)["PollsModule#Polls"]
  : undefined;
if (!address) throw new Error(`No Polls address in ${deployedFile}: deploy first (pnpm deploy).`);

const out = "../web/src/chain/generated";
mkdirSync(out, { recursive: true });
writeFileSync(
  `${out}/contracts.ts`,
  `// Written by apps/contracts/scripts/exportAbi.ts. Do not edit.\n` +
    `export const POLLS_ADDRESS = "${address}" as const;\n` +
    `export const pollsAbi = ${JSON.stringify(artifact.abi, null, 2)} as const;\n`,
);
console.log(`Polls ${address} written to ${out}/contracts.ts`);
