/**
 * The exact texts voters sign in QoreX. `TextParts.sol` builds the same bytes
 * on chain; both are tested against the shared vectors.
 */

export const MAX_TEXT_BYTES = 4096;
export const RESERVED_PREFIX = "qorechain-";

export interface PollVote {
  chainId: bigint | number;
  polls: string;
  pollId: bigint;
  option: bigint;
  voter: string;
  nonce: bigint;
  expiry: bigint;
}

function hexAddress(address: string): string {
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) throw new Error(`Not an address: ${address}`);
  return address.toLowerCase();
}

function decimal(value: bigint | number): string {
  const v = BigInt(value);
  if (v < 0n) throw new Error("Numbers in signed texts are never negative");
  return v.toString(10);
}

/** `pnyx-v1|poll|<chainId>|<polls>|<pollId>|<option>|<voter>|<nonce>|<expiry>` */
export function pollVoteText(v: PollVote): string {
  return [
    "pnyx-v1",
    "poll",
    decimal(v.chainId),
    hexAddress(v.polls),
    decimal(v.pollId),
    decimal(v.option),
    hexAddress(v.voter),
    decimal(v.nonce),
    decimal(v.expiry),
  ].join("|");
}

/** Throws unless QoreX will sign `text` and the contract will accept it. */
export function assertSignable(text: string): void {
  const bytes = new TextEncoder().encode(text).length;
  if (bytes === 0 || bytes > MAX_TEXT_BYTES) throw new Error(`A signed text must be 1 to ${MAX_TEXT_BYTES} bytes`);
  if (text.startsWith(RESERVED_PREFIX)) throw new Error("A signed text can't start with the QoreChain signing prefix");
}

/** A random nonce the voter has almost certainly never used. */
export function randomNonce(): bigint {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return BigInt(`0x${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`);
}
