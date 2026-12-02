import { ArrowLeft, LoaderCircle, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import type { Hex } from "viem";
import { useAccount, usePublicClient, useWalletClient } from "wagmi";

import { useNative } from "../../app/Layout";
import { POLLS_ADDRESS, pollsAbi } from "../../chain/generated/contracts";
import { isDemoAccount } from "../../config/demoAccounts";
import { AddressFull } from "../../ui/AddressFull";
import { DemoTag } from "../../ui/DemoTag";
import { localAndUtc, qorAmount, shareLabel } from "../../ui/format";
import { Notice } from "../../ui/Notice";
import { CONTRACT_MESSAGES, refusalMessage } from "../../ui/refusals";
import { StatusPill } from "../../ui/StatusPill";
import { StepStrip, type StepState } from "../../ui/StepStrip";
import { castPollVote } from "./castPollVote";
import { CHECKS, PollReceipt } from "./PollReceipt";
import { pollResults, type VoterRow } from "./tally/pollResults";
import { stakeOf } from "./tally/stakeAtHeight";

interface PollView {
  question: string;
  options: string[];
  endTime: bigint;
  snapshotHeight: bigint;
  creator: string;
  rows: VoterRow[];
  allAtHeight: boolean;
  /** Voters whose stake couldn't be read; they count as 0 by stake until it loads. */
  unread: string[];
}

type Phase = "idle" | "signing" | "sending";

export function PollDetail() {
  const rawId = useParams().id ?? "";
  const id = /^\d{1,19}$/.test(rawId) ? BigInt(rawId) : 0n;
  const [search, setSearch] = useSearchParams();
  const receiptHash = /^0x[0-9a-fA-F]{64}$/.test(search.get("receipt") ?? "") ? (search.get("receipt") as Hex) : null;
  const publicClient = usePublicClient();
  const { data: walletClient } = useWalletClient();
  const { address: evmAddress } = useAccount();
  const { address: nativeAddress, connect } = useNative();
  const [poll, setPoll] = useState<PollView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [choice, setChoice] = useState<number | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);
  const [previous, setPrevious] = useState<string | null>(null);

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
    const stakes = await Promise.all(
      voters.map((v) =>
        stakeOf(v, BigInt(snapshotHeight))
          .then((r) => ({ ...r, unread: false }))
          .catch(() => ({ stake: 0n, atHeight: true, unread: true })),
      ),
    );
    setPoll({
      question,
      options: [...options],
      endTime: BigInt(endTime),
      snapshotHeight: BigInt(snapshotHeight),
      creator,
      rows: voters.map((voter, i) => ({ voter, option: Number(choices[i]), stake: stakes[i].stake })),
      allAtHeight: stakes.every((s) => s.atHeight),
      unread: voters.filter((_, i) => stakes[i].unread),
    });
  }, [publicClient, id]);

  useEffect(() => {
    load().catch((err) => setError(refusalMessage(err)));
  }, [load]);

  const mineRow = poll?.rows.find((r) => evmAddress && r.voter.toLowerCase() === evmAddress.toLowerCase());

  async function vote() {
    if (choice === null) return;
    if (!publicClient || !walletClient) return setVoteError("Connect QoreX on the EVM side first.");
    setVoteError(null);
    setPhase("signing");
    try {
      const native = nativeAddress ?? (await connect());
      if (!native) return;
      const before = mineRow ? (poll?.options[mineRow.option] ?? null) : null;
      const hash = await castPollVote({
        publicClient,
        walletClient,
        nativeAddress: native,
        pollId: id,
        option: BigInt(choice),
        onSigned: () => setPhase("sending"),
      });
      setPrevious(before);
      setSearch({ receipt: hash }, { replace: false });
      await load();
    } catch (err) {
      setVoteError(refusalMessage(err));
    } finally {
      setPhase("idle");
    }
  }

  if (error) {
    return (
      <section className="page py-16">
        <Notice kind="error">{error === CONTRACT_MESSAGES.PollNotFound ? `There's no poll #${rawId} on this contract.` : error}</Notice>
        <Link to="/polls" className="btn btn-outline mt-6">
          See all polls
        </Link>
      </section>
    );
  }
  if (!poll) return <p className="page py-16 text-[14px] text-muted">Reading the poll from the Polls contract…</p>;

  const open = poll.endTime > BigInt(Math.floor(Date.now() / 1000));
  const results = pollResults(poll.options, poll.rows);
  const end = new Date(Number(poll.endTime) * 1000);
  const steps: { label: string; note: string; state: StepState }[] = [
    { label: "Sign your choice", note: "free", state: phase === "signing" ? "active" : phase === "sending" ? "done" : "todo" },
    { label: "Send it", note: "network fee", state: phase === "sending" ? "active" : "todo" },
  ];
  const noKey = voteError === CONTRACT_MESSAGES.KeyNotRegistered;

  return (
    <>
      <section className="page pt-8 pb-28 sm:pt-12 lg:pb-24">
        <Link to="/polls" className="inline-flex min-h-10 items-center gap-1.5 text-[13px] text-muted hover:text-ink">
          <ArrowLeft aria-hidden className="size-4" /> Polls
        </Link>
        <div className="mt-6 grid gap-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-16">
          <article className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
              <StatusPill status={open ? "pending" : "neutral"}>{open ? "Open" : "Ended"}</StatusPill>
              <span>
                {open ? "ends" : "This poll has ended:"} {localAndUtc(end)}
              </span>
              {isDemoAccount(poll.creator) && <DemoTag />}
            </div>
            <p className="mt-8 text-[13px] text-muted tnum">Poll #{id.toString()}</p>
            <h1 className="mt-2 text-[1.6rem] leading-[1.15] font-normal tracking-editorial [overflow-wrap:anywhere] sm:text-[2.5rem]">{poll.question}</h1>
            <p className="mt-4 text-[13px] text-muted">
              By <AddressFull address={poll.creator} /> · stake counted at block {poll.snapshotHeight.toLocaleString("en-US")}
            </p>

            {receiptHash && (
              <div className="mt-10 border border-ink p-6 sm:p-8">
                <PollReceipt hash={receiptHash} options={poll.options} previous={previous} />
              </div>
            )}

            <div className="mt-12 border-t border-hairline pt-8">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="label-caps">Results</h2>
                {!poll.allAtHeight && <StatusPill status="warning">stake now (the network doesn't keep that height)</StatusPill>}
              </div>
              {poll.unread.length > 0 && (
                <div className="mt-4">
                  <Notice
                    kind="warning"
                    action={
                      <button type="button" className="btn btn-small btn-outline" onClick={() => void load().catch(() => undefined)}>
                        Retry
                      </button>
                    }
                  >
                    Couldn't read stake for {poll.unread.map((v) => `${v.slice(0, 6)}…${v.slice(-4)}`).join(", ")}; counted as 0 by stake until it loads.
                  </Notice>
                </div>
              )}
              <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 text-[12px] text-muted">
                <span>By stake</span>
                <span className="text-right">By accounts</span>
              </div>
              <ul className="mt-2 grid gap-5">
                {results.options.map((o) => {
                  const mine = mineRow?.option === o.option;
                  return (
                    <li key={o.option} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-6">
                      <div className="min-w-0">
                        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[14px]">
                          <span className="[overflow-wrap:anywhere] text-ink">
                            {o.label}
                            {mine && <span className="ml-2 rounded-full bg-ink px-2 py-px text-[11px] text-white">You</span>}
                          </span>
                          <span className="tnum shrink-0 font-medium">{shareLabel(o.stakeShare, o.stake > 0n)}</span>
                        </div>
                        <div className="track h-2.5" aria-hidden>
                          <span className="seg seg-yes" style={{ width: `${o.stakeShare * 100}%`, minWidth: o.stake > 0n ? 2 : 0, background: "var(--color-ink)" }} />
                        </div>
                      </div>
                      <span className="tnum min-w-20 text-right text-[14px]">
                        {o.accounts} {o.accounts === 1 ? "account" : "accounts"}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-5 text-[13px] leading-[1.6] text-muted">
                Stake decides the binding vote, so stake comes first; accounts show how many people took part. {results.voters}{" "}
                {results.voters === 1 ? "account" : "accounts"} voted, holding {qorAmount(results.totalStake)} of bonded stake.
              </p>
            </div>

            {poll.rows.length > 0 && (
              <details className="group mt-10 border-t border-hairline pt-6">
                <summary className="label-caps inline-flex min-h-8 items-center">Voters ({poll.rows.length})</summary>
                <ul className="mt-4 grid gap-3">
                  {poll.rows.map((r) => (
                    <li key={r.voter} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-hairline pb-3 text-[13px]">
                      <AddressFull address={r.voter} />
                      <span className="text-ink">“{poll.options[r.option]}”</span>
                      <span className="text-muted">{qorAmount(r.stake)} staked</span>
                      {isDemoAccount(r.voter) && <DemoTag />}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </article>

          <aside className="grid content-start gap-6 lg:sticky lg:top-24 lg:self-start">
            {open ? (
              <div id="vote" className="card scroll-mt-24 p-6 sm:p-8">
                <h2 className="label-caps mb-5">Your vote</h2>
                {mineRow && phase === "idle" && (
                  <p className="mb-4 text-[13px] text-muted">You voted “{poll.options[mineRow.option]}” earlier. A new vote replaces it.</p>
                )}
                <fieldset className="grid gap-2" disabled={phase !== "idle"}>
                  <legend className="sr-only">Options</legend>
                  {poll.options.map((o, i) => (
                    <label
                      key={i}
                      className={`flex cursor-pointer items-start gap-3 border px-4 py-3 transition-colors ${choice === i ? "border-ink bg-mist" : "border-hairline hover:border-control"}`}
                    >
                      <input type="radio" name="poll-option" className="mt-1 size-4 accent-ink" checked={choice === i} onChange={() => setChoice(i)} />
                      <span className="text-[15px] [overflow-wrap:anywhere]">{o}</span>
                    </label>
                  ))}
                </fieldset>
                <div className="mt-5">
                  <StepStrip steps={steps} />
                </div>
                <button type="button" className="btn btn-primary mt-5 w-full" disabled={phase !== "idle" || choice === null} onClick={() => void vote()}>
                  {phase !== "idle" && <LoaderCircle aria-hidden className="spin size-4" />}
                  Vote
                </button>
                <p className="mt-2 text-[13px] text-muted" aria-live="polite">
                  {phase === "signing"
                    ? "Step 1 of 2: sign your choice in QoreX…"
                    : phase === "sending"
                      ? "Step 2 of 2: send it. QoreX will ask once more…"
                      : choice === null
                        ? "Pick an option to vote."
                        : "QoreX asks you to sign the vote text with your post-quantum key, then to send it."}
                </p>
                {voteError && (
                  <div className="mt-4">
                    <Notice kind="error">
                      {voteError}
                      {noKey && <span className="mt-1 block">Voting on any proposal from QoreX counts.</span>}
                    </Notice>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-stone p-6 text-[14px] text-muted">This poll has ended.</div>
            )}
            <div className="bg-stone p-6 sm:p-8">
              <h2 className="label-caps flex items-center gap-2">
                <ShieldCheck aria-hidden className="size-4 text-ink" /> How each vote is checked
              </h2>
              <ul className="mt-4 grid gap-2.5 text-[14px] leading-[1.5]">
                {CHECKS.map((c) => (
                  <li key={c} className="flex gap-2.5">
                    <span aria-hidden className="mt-[9px] size-1 shrink-0 rounded-full bg-ink" />
                    {c}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[12px] leading-[1.6] text-muted">The Polls contract runs these checks itself and refuses the vote if any fails.</p>
            </div>
          </aside>
        </div>
      </section>
      {open && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-white/95 p-3 backdrop-blur lg:hidden">
          <a href="#vote" className="btn btn-primary min-h-12 w-full">
            Vote
          </a>
        </div>
      )}
    </>
  );
}
