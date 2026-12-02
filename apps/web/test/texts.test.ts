import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { assertSignable, pollVoteText, randomNonce } from "../src/pq/texts";

const vectors = JSON.parse(
  readFileSync(new URL("../../contracts/test/vectors/texts.json", import.meta.url), "utf8"),
) as { pollVote: Record<string, string>[] };

describe("poll vote texts", () => {
  for (const v of vectors.pollVote) {
    it(`matches the shared vector ${v.text.slice(0, 40)}…`, () => {
      expect(
        pollVoteText({
          chainId: BigInt(v.chainId),
          polls: v.polls,
          pollId: BigInt(v.pollId),
          option: BigInt(v.option),
          voter: v.voter,
          nonce: BigInt(v.nonce),
          expiry: BigInt(v.expiry),
        }),
      ).toBe(v.text);
    });
  }

  it("refuses a malformed address and a negative number", () => {
    const base = { chainId: 9800n, polls: "0x" + "1".repeat(40), pollId: 1n, option: 0n, voter: "0x" + "2".repeat(40), nonce: 1n, expiry: 1n };
    expect(() => pollVoteText({ ...base, voter: "0x1234" })).toThrow(/Not an address/);
    expect(() => pollVoteText({ ...base, option: -1n })).toThrow(/negative/);
  });

  it("refuses texts QoreX would not sign", () => {
    expect(() => assertSignable("")).toThrow();
    expect(() => assertSignable("a".repeat(4097))).toThrow();
    expect(() => assertSignable("qorechain-msg-v1|x")).toThrow();
    expect(() => assertSignable("a".repeat(4096))).not.toThrow();
  });

  it("draws different nonces", () => {
    expect(randomNonce()).not.toBe(randomNonce());
  });
});
