import { ArrowLeft, ChevronDown } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { RestError } from "../../chain/rest";
import { isDemoAccount } from "../../config/demoAccounts";
import { AddressFull } from "../../ui/AddressFull";
import { DemoTag } from "../../ui/DemoTag";
import { localAndUtc, ruleLabel } from "../../ui/format";
import { Notice } from "../../ui/Notice";
import { ProposalStatusPill } from "../../ui/StatusPill";
import { TimeLeft } from "../../ui/TimeLeft";
import { useNow } from "../../ui/useNow";
import { refusalMessage } from "../../ui/refusals";
import { VoteButtons } from "../voting/VoteButtons";
import { bondedTokens, getProposal, liveTally, tallyParams, type Proposal, type Tally, type TallyParams } from "./govRest";
import { messageLabel } from "./messageLabels";
import { RuleRows } from "./RuleRows";
import { ruleRowsView } from "./ruleRowsView";
import { REFRESH_MS } from "./useGovOverview";

interface Loaded {
  p: Proposal;
  tally: Tally | null;
  bonded: bigint;
  params: TallyParams;
  readAt: Date;
}

function parseId(raw: string | undefined): bigint | null {
  return raw && /^\d{1,19}$/.test(raw) ? BigInt(raw) : null;
}

/** A thin line from the start of voting to its end, with now marked. */
function Window({ start, end }: { start: string | null; end: string | null }) {
  const now = useNow();
  if (!start || !end) return null;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  const at = Math.min(1, Math.max(0, (now.getTime() - s) / (e - s)));
  return (
    <div className="mt-8" aria-hidden>
      <div className="relative h-px bg-control">
        <span className="absolute top-0 left-0 h-px bg-ink" style={{ width: `${at * 100}%` }} />
        <span className="absolute -top-[5px] size-[11px] -translate-x-1/2 rounded-full border-2 border-white bg-ink" style={{ left: `${at * 100}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-[12px] text-muted">
        <span>Voting opened {localAndUtc(new Date(start), now)}</span>
        <span>Closes {localAndUtc(new Date(end), now)}</span>
      </div>
    </div>
  );
}

function Summary({ text }: { text: string }) {
  const long = text.length > 700;
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p className={`text-[15px] leading-[1.75] whitespace-pre-wrap text-ink/90 ${long && !open ? "line-clamp-[8]" : ""}`}>{text || "No summary."}</p>
      {long && (
        <button type="button" className="link mt-2 inline-flex items-center gap-1 text-[13px]" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Show less" : "Show all"} <ChevronDown aria-hidden className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      )}
    </div>
  );
}

export function ProposalDetail() {
  const rawId = useParams().id;
  const id = parseId(rawId);
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    if (id === null) return setMissing(true);
    try {
      const p = await getProposal(id);
      const voting = p.status === "PROPOSAL_STATUS_VOTING_PERIOD";
      const [tally, bonded, params] = await Promise.all([voting ? liveTally(id) : Promise.resolve(p.finalTally), bondedTokens(), tallyParams()]);
      setData({ p, tally, bonded, params, readAt: new Date() });
      setError(null);
    } catch (err) {
      if (err instanceof RestError && err.status === 404) setMissing(true);
      else setError(refusalMessage(err));
    }
  }, [id]);

  useEffect(() => {
    setData(null);
    setMissing(false);
    void load();
  }, [load]);

  const voting = data?.p.status === "PROPOSAL_STATUS_VOTING_PERIOD";
  useEffect(() => {
    if (!voting) return;
    const t = setInterval(() => document.visibilityState === "visible" && void load(), REFRESH_MS);
    return () => clearInterval(t);
  }, [voting, load]);

  if (missing) {
    return (
      <section className="page py-24 text-center">
        <h1 className="text-[2rem] tracking-editorial">There's no proposal #{rawId} on QoreChain testnet.</h1>
        <Link to="/#proposals" className="btn btn-primary mt-8">
          See all proposals
        </Link>
      </section>
    );
  }
  if (!data) {
    return (
      <section className="page py-16">
        {error ? (
          <Notice
            kind="error"
            action={
              <button type="button" className="btn btn-small btn-outline" onClick={() => void load()}>
                Try again
              </button>
            }
          >
            {error}
          </Notice>
        ) : (
          <p className="text-[14px] text-muted">Reading the proposal from QoreChain…</p>
        )}
      </section>
    );
  }

  const { p, tally, bonded, params } = data;
  const view = tally ? ruleRowsView({ tally, bonded, params, expedited: p.expedited, status: p.status }) : null;
  const deposit = p.status === "PROPOSAL_STATUS_DEPOSIT_PERIOD";

  return (
    <>
      <section className="page pt-8 pb-28 sm:pt-12 lg:pb-24">
        <Link to="/#proposals" className="inline-flex min-h-10 items-center gap-1.5 text-[13px] text-muted hover:text-ink">
          <ArrowLeft aria-hidden className="size-4" /> Proposals
        </Link>
        {error && (
          <div className="mt-4">
            <Notice kind="error">Couldn't reach QoreChain to refresh the tally. Showing {data.readAt.toLocaleTimeString()}.</Notice>
          </div>
        )}
        <div className="mt-6 grid gap-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-x-16 lg:gap-y-0">
          <header className="min-w-0 lg:col-start-1 lg:row-start-1">
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
              <ProposalStatusPill status={p.status} />
              {voting && p.votingEndTime && <TimeLeft end={p.votingEndTime} />}
              {!voting && p.votingEndTime && !deposit && <span>Voting closed at {localAndUtc(new Date(p.votingEndTime))}</span>}
              {p.expedited && <span>· Expedited · needs {ruleLabel(params.expeditedThreshold)} Yes</span>}
              {isDemoAccount(p.proposer) && <DemoTag />}
            </div>
            <p className="mt-8 text-[13px] text-muted tnum">Proposal #{p.id.toString()}</p>
            <h1 className="mt-2 text-[1.6rem] leading-[1.15] font-normal tracking-editorial [overflow-wrap:anywhere] sm:text-[2.5rem]">
              {p.title || "(untitled)"}
            </h1>
            {p.proposer && (
              <p className="mt-4 text-[13px] text-muted">
                Submitted{p.submitTime ? ` ${localAndUtc(new Date(p.submitTime))}` : ""} by <AddressFull address={p.proposer} />
              </p>
            )}
            {voting && <Window start={p.votingStartTime} end={p.votingEndTime} />}
          </header>

          <aside className="grid content-start gap-6 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
            <div className="card p-6 sm:p-8">
              <h2 className="label-caps mb-6">{voting ? "Live tally" : "Result"}</h2>
              {deposit || !view ? <p className="text-[14px] text-muted">Waiting for its deposit. Voting hasn't started.</p> : <RuleRows view={view} />}
            </div>
            {voting && (
              <div id="vote" className="card scroll-mt-24 p-6 sm:p-8">
                <h2 className="label-caps mb-5">Your vote</h2>
                <VoteButtons proposalId={p.id} closesAt={p.votingEndTime} />
              </div>
            )}
            {!voting && !deposit && p.votingEndTime && (
              <div className="bg-stone p-6 text-[14px] text-muted">Voting closed at {localAndUtc(new Date(p.votingEndTime))}. The result above is the chain's own.</div>
            )}
          </aside>

          <article className="min-w-0 lg:col-start-1 lg:row-start-2">
            <div className="border-t border-hairline pt-8 lg:mt-12">
              <h2 className="label-caps">Summary</h2>
              <div className="mt-4 [overflow-wrap:anywhere]">
                <Summary text={p.summary} />
              </div>
            </div>

            <div className="mt-12 border-t border-hairline pt-8">
              <h2 className="label-caps">What it changes</h2>
              {p.messageTypes.length === 0 ? (
                <p className="mt-4 text-[15px]">Text only: no on-chain change.</p>
              ) : (
                <ul className="mt-4 grid gap-3">
                  {p.messageTypes.map((t, i) => {
                    const m = messageLabel(t);
                    return (
                      <li key={`${t}-${i}`} className="border border-hairline px-4 py-3">
                        {m.label && <span className="block text-[15px] text-ink">{m.label}</span>}
                        <code className="block text-[12px] break-all text-muted">{m.raw}</code>
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="mt-3 text-[12px] text-muted">Plain labels are ours; the raw message type is what the chain runs.</p>
            </div>

            {p.failedReason && (
              <div className="mt-8">
                <Notice kind="error">
                  <span className="font-medium">The chain's reason:</span> {p.failedReason}
                </Notice>
              </div>
            )}
          </article>

        </div>
      </section>
      {voting && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-white/95 p-3 backdrop-blur lg:hidden">
          <a href="#vote" className="btn btn-primary min-h-12 w-full">
            Vote
          </a>
        </div>
      )}
    </>
  );
}
