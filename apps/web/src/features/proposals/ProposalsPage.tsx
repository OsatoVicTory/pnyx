import { ArrowRight } from "lucide-react";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { isDemoAccount } from "../../config/demoAccounts";
import { PollsTeaser } from "../polls/PollsTeaser";
import { DemoTag } from "../../ui/DemoTag";
import { ago, localAndUtc, ruleLabel } from "../../ui/format";
import { Notice } from "../../ui/Notice";
import { ProposalStatusPill, proposalStatus } from "../../ui/StatusPill";
import { TimeLeft } from "../../ui/TimeLeft";
import type { Proposal } from "./govRest";
import { Hero, WhyAndHow } from "./LandingBand";
import { landingStats } from "./landingStats";
import { messagesSummary } from "./messageLabels";
import { TurnoutMini } from "./RuleRows";
import { ruleRowsView } from "./ruleRowsView";
import { isOpen, useGovOverview, type GovOverview } from "./useGovOverview";

/** Kept for other pages: the plain word for a proposal status. */
export function statusLabel(status: string): string {
  return proposalStatus(status).label;
}

function ProposalRow({ p, overview }: { p: Proposal; overview: GovOverview }) {
  const tally = overview.tallies.get(p.id.toString()) ?? p.finalTally;
  const view = tally ? ruleRowsView({ tally, bonded: overview.bonded, params: overview.params, expedited: p.expedited, status: p.status }) : null;
  const end = p.votingEndTime ? new Date(p.votingEndTime) : null;
  const noVotes = view && view.total === 0n;
  return (
    <li className="border-b border-hairline">
      <Link
        to={`/proposals/${p.id}`}
        className="group grid gap-4 py-6 transition-colors hover:bg-mist sm:px-4 md:grid-cols-[minmax(0,1fr)_320px] md:items-center md:gap-10"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
            <ProposalStatusPill status={p.status} />
            <span>
              {isOpen(p) && end ? <TimeLeft end={end} /> : end ? localAndUtc(end) : "Voting hasn't started"}
            </span>
            {p.expedited && <span>· Expedited</span>}
          </div>
          <p className="mt-2.5 line-clamp-2 text-[17px] [overflow-wrap:anywhere] leading-[1.4] tracking-[-0.01em] text-ink group-hover:underline group-hover:underline-offset-4">
            <span className="text-muted tnum">#{p.id.toString()}</span> {p.title || "(untitled)"}
          </p>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px] text-muted">
            {messagesSummary(p.messageTypes)}
            {isDemoAccount(p.proposer) && <DemoTag />}
          </p>
          {!isOpen(p) && p.status === "PROPOSAL_STATUS_REJECTED" && noVotes && (
            <p className="mt-1.5 text-[13px] text-bad">Not enough stake voted: no votes were cast (needed {ruleLabel(overview.params.quorum)}).</p>
          )}
        </div>
        {view ? <TurnoutMini view={view} /> : <span className="text-[13px] text-muted">Waiting for its deposit.</span>}
      </Link>
    </li>
  );
}

export function ProposalsPage() {
  const [params, setParams] = useSearchParams();
  const filter = params.get("filter") === "open" ? "open" : "all";
  const { data, error, reload } = useGovOverview();
  const stats = useMemo(() => (data ? landingStats(data.proposals, data.tallies) : null), [data]);
  const shown = data ? (filter === "open" ? data.proposals.filter(isOpen) : data.proposals) : [];
  const last = stats?.lastClosed;

  const tab = (value: "open" | "all", label: string) => (
    <button
      type="button"
      aria-pressed={filter === value}
      onClick={() => setParams(value === "open" ? { filter: "open" } : {}, { replace: true, preventScrollReset: true })}
      className={`btn btn-small ${filter === value ? "btn-primary" : "btn-outline"}`}
    >
      {label}
    </button>
  );

  return (
    <>
      <Hero overview={data} stats={stats} error={error && !data} />
      <WhyAndHow stats={stats} overview={data} />

      <section id="proposals" className="scroll-mt-20 bg-white py-20 sm:py-24">
        <div className="page">
          <div className="flex flex-col gap-6 border-b border-ink pb-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow">Proposals</p>
              <h2 className="mt-2 text-[1.75rem] leading-[1.2] tracking-editorial sm:text-[2rem]">Every proposal, its window and its turnout</h2>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
              {tab("open", `Open now (${stats?.open.length ?? 0})`)}
              {tab("all", `All recent (${stats?.count ?? 0})`)}
            </div>
          </div>

          {error && (
            <div className="mt-6">
              <Notice
                kind="error"
                action={
                  <button type="button" className="btn btn-small btn-outline" onClick={() => void reload()}>
                    Try again
                  </button>
                }
              >
                {data
                  ? `We can't reach QoreChain right now. Numbers shown are from ${data.readAt.toLocaleTimeString()}.`
                  : "We couldn't load proposals from QoreChain."}
              </Notice>
            </div>
          )}

          {!data && !error && (
            <ul aria-label="Reading proposals from QoreChain…" className="mt-2">
              {[0, 1, 2, 3, 4].map((i) => (
                <li key={i} className="grid gap-3 border-b border-hairline py-6">
                  <span className="h-4 w-40 bg-stone" />
                  <span className="h-5 w-3/4 bg-stone" />
                </li>
              ))}
              <li className="sr-only">Reading proposals from QoreChain…</li>
            </ul>
          )}

          {data && filter === "open" && shown.length === 0 && (
            <div className="mt-8 bg-stone p-8 sm:p-12">
              <p className="max-w-2xl text-[20px] leading-[1.4] tracking-editorial text-ink">No proposal is open right now.</p>
              <p className="mt-3 max-w-2xl text-[15px] leading-[1.65] text-muted">
                {data.periods?.votingSeconds ? `Proposals here are open for ${Math.round(data.periods.votingSeconds / 3600)} hours. ` : ""}
                {last?.votingEndTime
                  ? `The last one, #${last.id}, closed ${ago(new Date(last.votingEndTime))} and ${statusLabel(last.status).toLowerCase()}.`
                  : ""}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <button type="button" className="btn btn-primary" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>
                  See recent results
                </button>
                <Link to="/polls" className="btn btn-quiet">
                  Run a poll <ArrowRight aria-hidden className="size-4" />
                </Link>
              </div>
            </div>
          )}

          {data && shown.length > 0 && (
            <ul className="mt-2">
              {shown.map((p) => (
                <ProposalRow key={p.id.toString()} p={p} overview={data} />
              ))}
            </ul>
          )}
          {data && (
            <p className="mt-6 text-[12px] text-muted">
              Turnout of closed proposals is shown against today's staked QOR; the verdict is the chain's own. Open proposals refresh every 15 seconds.
            </p>
          )}
        </div>
      </section>

      <PollsTeaser />
    </>
  );
}
