import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { network } from "hardhat";
import { getAddress } from "viem";

interface Vector {
  chainId: string;
  polls: string;
  pollId: string;
  option: string;
  voter: string;
  nonce: string;
  expiry: string;
  text: string;
}

const vectors = (JSON.parse(readFileSync(new URL("../vectors/texts.json", import.meta.url), "utf8")) as {
  pollVote: Vector[];
}).pollVote;

describe("TextParts", async () => {
  const { viem } = await network.create();
  const harness = await viem.deployContract("PqcGateHarness");

  for (const v of vectors) {
    it(`builds ${v.text.slice(0, 48)}…`, async () => {
      const text = await harness.read.pollVote([
        BigInt(v.chainId),
        getAddress(v.polls.toLowerCase()),
        BigInt(v.pollId),
        BigInt(v.option),
        getAddress(v.voter.toLowerCase()),
        BigInt(v.nonce),
        BigInt(v.expiry),
      ]);
      assert.equal(text, v.text);
    });
  }
});
