import { LoaderCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useNative } from "../../app/Layout";
import type { VoteOption } from "../../chain/govMessages";
import { Notice } from "../../ui/Notice";
import { refusalMessage } from "../../ui/refusals";
import { castGovVote } from "./castGovVote";
import { myVote } from "./myVote";
import { DISPLAY_OPTIONS } from "./voteOptions";
import { VoteReceipt, type GovReceipt } from "./VoteReceipt";

/** The vote panel: four options in a fixed order, nothing pre-selected, then a receipt. */
export function VoteButtons({ proposalId, closesAt }: { proposalId: bigint; closesAt: string | null }) {
  const { address, connect } = useNative();
  const [choice, setChoice] = useState<VoteOption | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mine, setMine] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<GovReceipt | null>(null);

  useEffect(() => {
    if (!address) return;
    myVote(proposalId, address).then(setMine).catch(() => setMine(null));
  }, [address, proposalId]);

  const recheck = useCallback(async () => {
    if (!receipt || !address) return;
    const now = await myVote(proposalId, address).catch(() => null);
    setMine(now);
    if (now === receipt.option) setReceipt({ ...receipt, counted: true });
  }, [receipt, address, proposalId]);

  async function vote() {
    if (choice === null) return;
    setBusy(true);
    setError(null);
    try {
      const voter = address ?? (await connect());
      if (!voter) return;
      const hash = await castGovVote(proposalId, voter, choice);
      const label = DISPLAY_OPTIONS.find((o) => o.value === choice)!.label;
      const now = await myVote(proposalId, voter).catch(() => null);
      setMine(now ?? label);
      setReceipt({ proposalId, option: label, hash, sentAt: new Date(), counted: now === label });
    } catch (err) {
      setError(refusalMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (receipt) {
    return <VoteReceipt r={receipt} closesAt={closesAt} onCheck={() => void recheck()} onChange={() => setReceipt(null)} />;
  }

  const chosen = DISPLAY_OPTIONS.find((o) => o.value === choice);
  return (
    <div className="grid gap-5">
      {mine && <Notice kind="success">You voted {mine}. You can change it while voting is open.</Notice>}
      <fieldset className="grid gap-2" disabled={busy}>
        <legend className="sr-only">Your vote on proposal #{proposalId.toString()}</legend>
        {DISPLAY_OPTIONS.map((o) => (
          <label
            key={o.value}
            className={`flex cursor-pointer items-start gap-3 border px-4 py-3 transition-colors ${
              choice === o.value ? "border-ink bg-mist" : "border-hairline hover:border-control"
            }`}
          >
            <input
              type="radio"
              name={`vote-${proposalId}`}
              value={o.value}
              checked={choice === o.value}
              onChange={() => setChoice(o.value)}
              className="mt-1 size-4 accent-ink"
            />
            <span>
              <span className="block text-[15px] font-medium">{o.label}</span>
              <span className="block text-[13px] text-muted">{o.meaning}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="grid gap-2">
        <button type="button" className="btn btn-primary w-full" disabled={busy || choice === null} onClick={() => void vote()}>
          {busy && <LoaderCircle aria-hidden className="spin size-4" />}
          {address ? "Vote" : "Connect QoreX and vote"}
        </button>
        <p className="text-[13px] text-muted" aria-live="polite">
          {busy && chosen
            ? `Waiting for you in QoreX… It will show: Vote ${chosen.label} on proposal #${proposalId}.`
            : choice === null
              ? "Pick an option to vote."
              : "QoreX shows the decoded vote before you sign. Your vote replaces your validator's for your stake."}
        </p>
      </div>
      {error && <Notice kind="error">{error}</Notice>}
    </div>
  );
}
