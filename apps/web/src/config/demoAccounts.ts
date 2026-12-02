/**
 * Accounts the Pnyx team used to show how the app works on the testnet.
 * Anything they created gets a "Demo" tag. Their transactions are real.
 */
const DEMO = [
  { evm: "0x0D333544693E335165A771ADa98c9Afac3860367", native: "qor1p5en23rf8ce4zed8wxk6nry6ltpcvqm8u5md8a" },
  { evm: "0xDDD30b7cD100c03cC4cDF9739E135890e2CBF75d", native: "qor1mhfsklx3qrqre3xdl9eeuy6cjr3vha6ap99g07" },
  { evm: "0x8a0F8383A4eAd56668a740bfc20d4dE818aD38F1", native: "qor13g8c8qayat2kv698gzluyr2daqv26w83lqtvg6" },
  { evm: "0xEc06091Cd9f50bA42366F25223a2C052a5035Fe1", native: "qor1asrqj8xe7596ggmx7ffz8gkq22jsxhlp7t7hwf" },
] as const;

const KNOWN = new Set(DEMO.flatMap((a) => [a.evm.toLowerCase(), a.native]));

export function isDemoAccount(address: string | null | undefined): boolean {
  return !!address && KNOWN.has(address.toLowerCase());
}

export const DEMO_EXPLANATION = "Created by the Pnyx team to show how this works. It is a real testnet transaction.";
