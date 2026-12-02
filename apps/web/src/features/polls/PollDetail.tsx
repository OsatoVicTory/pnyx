import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { usePublicClient, useWalletClient } from "wagmi";

import { useNative } from "../../app/Layout";
import { POLLS_ADDRESS, pollsAbi } from "../../chain/generated/contracts";
import { AddressFull } from "../../ui/AddressFull";
import { Notice } from "../../ui/Notice";
import { refusalMessage } from "../../ui/refusals";
import { castPollVote } from "./castPollVote";
import { formatQor, pollResults, type VoterRow } from "./tally/pollResults";
import { stakeOf } from "./tally/stakeAtHeight";

interface PollView {
  question: string;
  options: string[];
  endTime: bigint;
  snapshotHeight: bigint;
  creator: string;
  rows: VoterRow[];
  allAtHeight: boolean;
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

export function PollDetail() {
  const id = BigInt(useParams().id ?? "0");
  const publicClient = usePublicClient();
  const { data: walletClient } = useWalletClient();
  const { address: nativeAddress, connect } = useNative();
  const [poll, setPoll] = useState<PollView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    if (!publicClient) return;
    const [creator, question, options, endTime, snapshotHeight] = await publicClient.readContract({
      address: POLLS_ADDRESS,
      abi: pollsAbi,
      functionName: "getPoll",
      args: [id],
    });
    const [voters, choices] = await publicClient.readContract({
      address: POLLS_ADDRESS,
      abi: pollsAbi,
      functionName: "votesOf",
      args: [id],
    });
    const stakes = await Promise.all(voters.map((v) => stakeOf(v, BigInt(snapshotHeight))));
    setPoll({
      question,
      options: [...options],
      endTime: BigInt(endTime),
      snapshotHeight: BigInt(snapshotHeight),
      creator,
      rows: voters.map((voter, i) => ({ voter, option: Number(choices[i]), stake: stakes[i].stake })),
      allAtHeight: stakes.every((s) => s.atHeight),
    });
  }, [publicClient, id]);

  useEffect(() => {
    load().catch((err) => setError(refusalMessage(err)));
  }, [load]);

  async function vote(option: number) {
    if (!publicClient || !walletClient) return setResult({ kind: "error", text: "Connect QoreX on the EVM side first." });
    setBusy(true);
    setResult(null);
    try {
      const native = nativeAddress ?? (await connect());
      if (!native) return;
      const hash = await castPollVote({ publicClient, walletClient, nativeAddress: native, pollId: id, option: BigInt(option) });
      setResult({ kind: "success", text: `Your vote is recorded (transaction ${hash}).` });
      await load();
    } catch (err) {
      setResult({ kind: "error", text: refusalMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  if (error) return <Notice kind="error">{error}</Notice>;
  if (!poll) return <p className="muted">Loading poll…</p>;
  const open = poll.endTime > BigInt(Math.floor(Date.now() / 1000));
  const results = pollResults(poll.options, poll.rows);

  return (
    <section>
      <h1>{poll.question}</h1>
      <p className="muted">
        {open ? `Open until ${new Date(Number(poll.endTime) * 1000).toLocaleString()}` : "This poll has ended."} · stake
        snapshot at block {poll.snapshotHeight.toString()}
      </p>
      <div className="card">
        <h2>Results</h2>
        {!poll.allAtHeight && <Notice>Stake now (the network doesn't keep that height).</Notice>}
        <table>
          <thead>
            <tr><th>Option</th><th>Stake</th><th>Share of stake</th><th>Accounts</th></tr>
          </thead>
          <tbody>
            {results.options.map((o) => (
              <tr key={o.option}>
                <td>{o.label}</td>
                <td>{formatQor(o.stake)} QOR</td>
                <td>{pct(o.stakeShare)}</td>
                <td>{o.accounts} ({pct(o.headShare)})</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted">{results.voters} accounts voted, holding {formatQor(results.totalStake)} QOR of bonded stake.</p>
      </div>
      {open && (
        <div className="card">
          <h2>Vote</h2>
          <div className="row">
            {poll.options.map((o, i) => (
              <button key={i} disabled={busy} onClick={() => void vote(i)}>
                {o}
              </button>
            ))}
          </div>
          <p className="muted">QoreX asks you to sign the vote text with your post-quantum key, then to send it.</p>
          {result && <Notice kind={result.kind}>{result.text}</Notice>}
        </div>
      )}
      <p className="muted">
        Created by <AddressFull address={poll.creator} />
      </p>
    </section>
  );
}
