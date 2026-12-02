/**
 * The only place explorer links are built. The QoreChain explorer opens on
 * mainnet unless told otherwise, so every link names the testnet.
 */
export const EXPLORER_URL = "https://explore.qore.network";

/** A QoreChain (Cosmos) transaction on the testnet explorer. */
export function explorerTx(hash: string): string {
  const clean = hash.replace(/^0x/i, "").toUpperCase();
  if (!/^[0-9A-F]{64}$/.test(clean)) throw new Error("Not a transaction hash");
  return `${EXPLORER_URL}/tx/${clean}?network=testnet`;
}
