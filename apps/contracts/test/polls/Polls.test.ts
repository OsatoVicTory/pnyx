import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { network } from "hardhat";
import { bytesToHex, getAddress, hexToString, keccak256, type Address, type Hex } from "viem";

import { installPrecompiles, pqKey, type PqKey } from "../helpers/pqc.js";

const DAY = 86_400n;

describe("Polls", async () => {
  const conn = await network.create();
  const { viem, networkHelpers } = conn;
  const pq = await installPrecompiles(conn);
  const [creator, alice, bob, carol] = await viem.getWalletClients();
  const aliceKey = pqKey(11);
  const bobKey = pqKey(12);
  await pq.register(alice.account.address, aliceKey);
  await pq.register(bob.account.address, bobKey);

  const now = async () => BigInt(await networkHelpers.time.latest());

  async function freshPoll(options = ["Yes", "No", "Later"]) {
    const polls = await viem.deployContract("Polls");
    await polls.write.createPoll(["Fund the meetup?", options, (await now()) + DAY]);
    return polls;
  }

  type PollsContract = Awaited<ReturnType<typeof freshPoll>>;

  async function signedVote(
    polls: PollsContract,
    key: PqKey,
    voter: Address,
    pollId: bigint,
    option: bigint,
    nonce: bigint,
    expiry?: bigint,
  ): Promise<[bigint, bigint, Address, bigint, bigint, Hex]> {
    const exp = expiry ?? (await now()) + 600n;
    const text = hexToString(await polls.read.voteText([pollId, option, voter, nonce, exp]));
    const sig = await pq.sign(key, text);
    return [pollId, option, voter, nonce, exp, sig];
  }

  it("creates a poll with the snapshot at the creation block", async () => {
    const polls = await viem.deployContract("Polls");
    const end = (await now()) + DAY;
    const tx = await polls.write.createPoll(["Q?", ["A", "B"], end]);
    const receipt = await (await viem.getPublicClient()).getTransactionReceipt({ hash: tx });
    const [, question, options, endTime, snapshotHeight] = await polls.read.getPoll([1n]);
    assert.equal(question, "Q?");
    assert.deepEqual(options, ["A", "B"]);
    assert.equal(endTime, end);
    assert.equal(snapshotHeight, receipt.blockNumber);
  });

  it("refuses bad poll shapes", async () => {
    const polls = await viem.deployContract("Polls");
    const end = (await now()) + DAY;
    await viem.assertions.revertWithCustomError(polls.write.createPoll(["Q", ["A"], end]), polls, "TooFewOptions");
    await viem.assertions.revertWithCustomError(
      polls.write.createPoll(["Q", Array.from({ length: 9 }, (_, i) => `o${i}`), end]),
      polls,
      "TooManyOptions",
    );
    await viem.assertions.revertWithCustomError(polls.write.createPoll(["", ["A", "B"], end]), polls, "TextTooLong");
    await viem.assertions.revertWithCustomError(
      polls.write.createPoll(["q".repeat(201), ["A", "B"], end]),
      polls,
      "TextTooLong",
    );
    await viem.assertions.revertWithCustomError(
      polls.write.createPoll(["Q", ["A", "o".repeat(61)], end]),
      polls,
      "TextTooLong",
    );
    await viem.assertions.revertWithCustomError(
      polls.write.createPoll(["Q", ["A", "B"], await now()]),
      polls,
      "EndInPast",
    );
    await viem.assertions.revertWithCustomError(
      polls.write.createPoll(["Q", ["A", "B"], (await now()) + 31n * DAY]),
      polls,
      "EndTooFar",
    );
  });

  it("allows five polls per creator per UTC day", async () => {
    const polls = await viem.deployContract("Polls");
    const t = await now();
    await networkHelpers.time.setNextBlockTimestamp((t / DAY + 1n) * DAY + 60n);
    for (let i = 0; i < 5; i++) await polls.write.createPoll([`Q${i}`, ["A", "B"], (await now()) + DAY + 120n]);
    await viem.assertions.revertWithCustomError(
      polls.write.createPoll(["Q6", ["A", "B"], (await now()) + DAY]),
      polls,
      "DailyPollLimit",
    );
    await polls.write.createPoll(["other creator", ["A", "B"], (await now()) + DAY], { account: carol.account });
  });

  it("records a signed vote with the key hash", async () => {
    const polls = await freshPoll();
    const args = await signedVote(polls, aliceKey, alice.account.address, 1n, 2n, 1n);
    await viem.assertions.emitWithArgs(polls.write.castVote(args, { account: alice.account }), polls, "Voted", [
      1n,
      alice.account.address,
      2n,
      keccak256(bytesToHex(aliceKey.publicKey)),
    ]);
    const [voters, options] = await polls.read.votesOf([1n]);
    assert.deepEqual(voters, [getAddress(alice.account.address)]);
    assert.deepEqual(options, [2n]);
  });

  it("refuses a vote signed by someone else's key", async () => {
    const polls = await freshPoll();
    const [pollId, option, , nonce, expiry, bobSig] = await signedVote(polls, bobKey, alice.account.address, 1n, 0n, 1n);
    await viem.assertions.revertWithCustomError(
      polls.write.castVote([pollId, option, alice.account.address, nonce, expiry, bobSig]),
      polls,
      "BadSignature",
    );
  });

  it("refuses a signature reused for another option", async () => {
    const polls = await freshPoll();
    const [pollId, , voter, nonce, expiry, sig] = await signedVote(polls, aliceKey, alice.account.address, 1n, 0n, 5n);
    await viem.assertions.revertWithCustomError(
      polls.write.castVote([pollId, 1n, voter, nonce, expiry, sig]),
      polls,
      "BadSignature",
    );
  });

  it("refuses a replayed nonce", async () => {
    const polls = await freshPoll();
    const args = await signedVote(polls, aliceKey, alice.account.address, 1n, 0n, 7n);
    await polls.write.castVote(args);
    await viem.assertions.revertWithCustomError(polls.write.castVote(args), polls, "NonceUsed");
  });

  it("refuses an expired signature and one valid for too long", async () => {
    const polls = await freshPoll();
    const t = await now();
    const expired = await signedVote(polls, aliceKey, alice.account.address, 1n, 0n, 8n, t + 30n);
    await networkHelpers.time.increase(60);
    await viem.assertions.revertWithCustomError(polls.write.castVote(expired), polls, "Expired");
    const tooLong = await signedVote(polls, aliceKey, alice.account.address, 1n, 0n, 9n, (await now()) + 7200n);
    await viem.assertions.revertWithCustomError(polls.write.castVote(tooLong), polls, "ExpiryTooFar");
  });

  it("refuses a bad option, a missing poll and a closed poll", async () => {
    const polls = await freshPoll(["A", "B"]);
    const bad = await signedVote(polls, aliceKey, alice.account.address, 1n, 2n, 10n);
    await viem.assertions.revertWithCustomError(polls.write.castVote(bad), polls, "BadOption");
    const missing = await signedVote(polls, aliceKey, alice.account.address, 2n, 0n, 11n);
    await viem.assertions.revertWithCustomError(polls.write.castVote(missing), polls, "PollNotFound");
    await networkHelpers.time.increase(Number(DAY));
    const late = await signedVote(polls, aliceKey, alice.account.address, 1n, 0n, 12n);
    await viem.assertions.revertWithCustomError(polls.write.castVote(late), polls, "PollClosed");
  });

  it("replaces an earlier vote without counting the voter twice", async () => {
    const polls = await freshPoll();
    await polls.write.castVote(await signedVote(polls, aliceKey, alice.account.address, 1n, 0n, 20n));
    await polls.write.castVote(await signedVote(polls, bobKey, bob.account.address, 1n, 1n, 1n));
    await polls.write.castVote(await signedVote(polls, aliceKey, alice.account.address, 1n, 2n, 21n));
    const [voters, options] = await polls.read.votesOf([1n]);
    assert.deepEqual(voters, [getAddress(alice.account.address), getAddress(bob.account.address)]);
    assert.deepEqual(options, [2n, 1n]);
  });

  it("refuses votes from an account without a possession-proven key", async () => {
    const polls = await freshPoll();
    const key = pqKey(13);
    await pq.register(carol.account.address, key, { proven: false });
    const args = await signedVote(polls, key, carol.account.address, 1n, 0n, 1n);
    await viem.assertions.revertWithCustomError(polls.write.castVote(args), polls, "PossessionNotProven");
  });
});
