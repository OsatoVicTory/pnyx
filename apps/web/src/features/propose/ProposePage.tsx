import * as Dialog from "@radix-ui/react-dialog";
import { LoaderCircle } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { useNative } from "../../app/Layout";
import { MAX_SUMMARY_BYTES, MAX_TITLE_BYTES, TEXT_PROPOSAL_DEPOSIT_UQOR } from "../../chain/govMessages";
import { CopyButton } from "../../ui/CopyButton";
import { ExplorerLink } from "../../ui/ExplorerLink";
import { localAndUtc, qorAmount, ruleLabel } from "../../ui/format";
import { Notice } from "../../ui/Notice";
import { refusalMessage } from "../../ui/refusals";
import { tallyParams, votingPeriods, type TallyParams, type VotingPeriods } from "../proposals/govRest";
import { submitTextProposal } from "./submitTextProposal";

const bytes = (s: string) => new TextEncoder().encode(s.trim()).length;

function Counter({ used, max }: { used: number; max: number }) {
  return (
    <span className={`tnum font-normal ${used > max ? "text-bad" : "text-muted"}`}>
      {used.toLocaleString("en-US")} / {max.toLocaleString("en-US")} bytes
    </span>
  );
}

export function ProposePage() {
  const { address, connect } = useNative();
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<{ kind: "success" | "error"; text: string; hash?: string } | null>(null);
  const [rules, setRules] = useState<{ params: TallyParams; periods: VotingPeriods } | null>(null);

  useEffect(() => {
    Promise.all([tallyParams(), votingPeriods()])
      .then(([params, periods]) => setRules({ params, periods }))
      .catch(() => setRules(null));
  }, []);

  const deposit = qorAmount(BigInt(TEXT_PROPOSAL_DEPOSIT_UQOR));
  const hours = rules?.periods.votingSeconds ? Math.round(rules.periods.votingSeconds / 3600) : null;
  const titleBytes = bytes(title);
  const summaryBytes = bytes(summary);
  const tooLong = titleBytes > MAX_TITLE_BYTES ? `Shorten the title to ${MAX_TITLE_BYTES} bytes (now ${titleBytes}).` : summaryBytes > MAX_SUMMARY_BYTES ? `Shorten the summary to ${MAX_SUMMARY_BYTES.toLocaleString("en-US")} bytes (now ${summaryBytes}).` : null;
  const ready = titleBytes > 0 && summaryBytes > 0 && !tooLong;
  const endsAt = rules?.periods.votingSeconds ? new Date(Date.now() + rules.periods.votingSeconds * 1000) : null;

  function review(e: FormEvent) {
    e.preventDefault();
    if (ready) setConfirming(true);
  }

  async function submit() {
    setConfirming(false);
    setBusy(true);
    setResult(null);
    try {
      const proposer = address ?? (await connect());
      if (!proposer) return;
      const hash = await submitTextProposal(proposer, title, summary);
      setResult({ kind: "success", text: `Proposal submitted (transaction ${hash}). It appears in the list shortly.`, hash });
    } catch (err) {
      setResult({ kind: "error", text: err instanceof Error && /title|summary/.test(err.message) ? err.message : refusalMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="page py-14 sm:py-20">
      <div className="mx-auto max-w-[720px]">
        <p className="eyebrow">New text proposal</p>
        <h1 className="mt-2 text-[2.25rem] leading-[1.1] tracking-editorial sm:text-[3rem]">Ask the network a question</h1>
        <p className="mt-5 text-[15px] leading-[1.7] text-muted">
          A text proposal changes nothing on chain by itself; it records the network's opinion.
          {rules && hours
            ? ` Voting runs ${hours} hours. It passes with ${ruleLabel(rules.params.quorum)} of staked QOR voting and more than ${ruleLabel(rules.params.threshold)} Yes.`
            : ""}
        </p>

        <form className="mt-10 grid gap-7" onSubmit={review}>
          <div>
            <label htmlFor="title" className="field-label">
              Title <Counter used={titleBytes} max={MAX_TITLE_BYTES} />
            </label>
            <input id="title" className="field" value={title} maxLength={MAX_TITLE_BYTES} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div>
            <label htmlFor="summary" className="field-label">
              Summary <Counter used={summaryBytes} max={MAX_SUMMARY_BYTES} />
            </label>
            <textarea
              id="summary"
              className="field resize-y"
              rows={8}
              value={summary}
              maxLength={MAX_SUMMARY_BYTES}
              onChange={(e) => setSummary(e.target.value)}
              required
            />
          </div>
          {tooLong && <Notice kind="warning">{tooLong}</Notice>}

          {title.trim() && (
            <div>
              <p className="label-caps">Preview in the list</p>
              <p className="mt-3 border-y border-hairline py-4 text-[16px] [overflow-wrap:anywhere]">
                <span className="text-muted">#?</span> {title.trim()}
              </p>
            </div>
          )}

          <div className="bg-stone p-6 sm:p-8">
            <p className="label-caps">Costs</p>
            <dl className="mt-4 grid gap-4 text-[14px] sm:grid-cols-[140px_1fr]">
              <dt className="font-medium">Deposit</dt>
              <dd className="text-muted">
                <span className="text-ink">{deposit}</span>, returned when voting ends — unless more than{" "}
                {rules ? ruleLabel(rules.params.vetoThreshold) : "a third"} of votes are No with veto, which burns it.
              </dd>
              <dt className="font-medium">Network fee</dt>
              <dd className="text-muted">Shown in QoreX before you sign (a recent proposal paid 0.15 QOR).</dd>
            </dl>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" className="btn btn-primary" disabled={busy || !ready}>
              {busy && <LoaderCircle aria-hidden className="spin size-4" />}
              {busy ? "Waiting for you in QoreX…" : "Review and submit"}
            </button>
            {!address && <span className="text-[13px] text-muted">Connect QoreX to submit a proposal. You'll be asked when you submit.</span>}
          </div>
        </form>

        {result && (
          <div className="mt-8 grid gap-3">
            <Notice kind={result.kind}>{result.text}</Notice>
            {result.hash && (
              <div className="flex flex-wrap gap-5">
                <ExplorerLink hash={result.hash} />
                <CopyButton value={result.hash} label="Copy hash" />
              </div>
            )}
            {result.kind === "error" && (title || summary) && <p className="text-[13px] text-muted">Your title and summary are kept above to copy.</p>}
          </div>
        )}
      </div>

      <Dialog.Root open={confirming} onOpenChange={setConfirming}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/50" />
          <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 max-h-[90vh] overflow-auto bg-white p-6 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:w-[min(560px,92vw)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:p-10">
            <Dialog.Title className="text-[22px] leading-[1.25] tracking-editorial [overflow-wrap:anywhere]">Submit “{title.trim()}”?</Dialog.Title>
            <Dialog.Description className="mt-4 text-[15px] leading-[1.65] text-muted">
              {deposit} leaves your account now as the deposit. Voting opens at once
              {endsAt ? ` and ends at ${localAndUtc(endsAt)}` : ""}.
            </Dialog.Description>
            <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Dialog.Close className="btn btn-outline">Back</Dialog.Close>
              <button type="button" className="btn btn-primary" onClick={() => void submit()}>
                Submit in QoreX
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}
