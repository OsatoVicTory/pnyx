import { ArrowRight, ArrowUpRight, FileText, ShieldCheck, Timer, Vote } from "lucide-react";
import { Link } from "react-router-dom";

import { isDemoAccount } from "../../config/demoAccounts";
import { DemoTag } from "../../ui/DemoTag";
import { ago, clock, duration, ruleLabel } from "../../ui/format";
import { ProposalStatusPill } from "../../ui/StatusPill";
import { TimeLeft } from "../../ui/TimeLeft";
import type { Proposal, Tally } from "./govRest";
import type { LandingStats } from "./landingStats";
import { messagesSummary } from "./messageLabels";
import { RuleRows } from "./RuleRows";
import { ruleRowsView } from "./ruleRowsView";
import type { GovOverview } from "./useGovOverview";

function isZero(t: Tally | null | undefined) {
  return !t || t.yes + t.no + t.veto + t.abstain === 0n;
}

/** K7: the last 20 proposals in one line, by the chain's verdict. */
function VerdictStrip({ overview }: { overview: GovOverview }) {
  const items = [...overview.proposals].reverse();
  return (
    <div>
      <ol className="flex h-24 items-end gap-[3px] sm:h-28 sm:gap-1.5" aria-hidden>
        {items.map((p) => {
          const t = overview.tallies.get(p.id.toString());
          const cls =
            p.status === "PROPOSAL_STATUS_PASSED"
              ? "bg-ok"
              : p.status === "PROPOSAL_STATUS_VOTING_PERIOD"
                ? "bg-wait"
                : isZero(t)
                  ? "border border-dashed border-bad bg-white"
                  : "border border-bad bg-bad-tint";
          const h = p.status === "PROPOSAL_STATUS_VOTING_PERIOD" ? "60%" : p.status === "PROPOSAL_STATUS_PASSED" ? "100%" : "38%";
          return (
            <li key={p.id.toString()} className="flex h-full flex-1 flex-col justify-end">
              <Link to={`/proposals/${p.id}`} tabIndex={-1} className={`block w-full ${cls}`} style={{ height: h }} title={`#${p.id}`} />
            </li>
          );
        })}
      </ol>
      <div className="mt-2 flex justify-between text-[11px] text-muted tnum" aria-hidden>
        <span>#{items[0]?.id.toString()}</span>
        <span>#{items[items.length - 1]?.id.toString()}</span>
      </div>
    </div>
  );
}

function FeaturedCard({ p, overview }: { p: Proposal; overview: GovOverview }) {
  const tally = overview.tallies.get(p.id.toString()) ?? p.finalTally;
  const view = tally
    ? ruleRowsView({ tally, bonded: overview.bonded, params: overview.params, expedited: p.expedited, status: p.status })
    : null;
  const open = p.status === "PROPOSAL_STATUS_VOTING_PERIOD";
  return (
    <div className="grid gap-10 bg-white p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-16 lg:p-12">
      <div className="flex flex-col">
        <div className="flex flex-wrap items-center gap-2">
          <ProposalStatusPill status={p.status} />
          {p.expedited && <span className="text-[12px] text-muted">Expedited</span>}
          {isDemoAccount(p.proposer) && <DemoTag />}
        </div>
        <p className="mt-3 text-[13px] text-muted">
          {open && p.votingEndTime ? <TimeLeft end={p.votingEndTime} /> : p.votingEndTime ? `Closed ${ago(new Date(p.votingEndTime))}` : ""}
        </p>
        <p className="mt-8 text-[13px] text-muted tnum">Proposal #{p.id.toString()}</p>
        <h2 className="mt-2 text-[24px] leading-[1.2] font-normal tracking-editorial text-ink [overflow-wrap:anywhere] sm:text-[30px]">{p.title || "(untitled)"}</h2>
        <p className="mt-4 text-[14px] text-muted">{messagesSummary(p.messageTypes)}</p>
        <div className="mt-auto pt-8">
          <Link to={`/proposals/${p.id}`} className="btn btn-outline">
            {open ? "Read and vote" : "See the result"} <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      </div>
      <div>{view ? <RuleRows view={view} size="large" showHow={false} /> : <p className="text-muted">Waiting for its deposit. Voting hasn't started.</p>}</div>
    </div>
  );
}

/** The hero: the name and the idea, centred, then the live key visual cut by the fold. */
export function Hero({
  overview,
  stats,
  error,
}: {
  overview: GovOverview | null;
  stats: LandingStats | null;
  error: boolean;
}) {
  const openCount = stats?.open.length ?? 0;
  const primary = openCount > 0 ? { to: "/?filter=open#proposals", label: `See open proposals (${openCount})` } : { to: "/#proposals", label: "See recent results" };
  return (
    <section className="bg-stone pt-9 pb-16 sm:pt-24 sm:pb-24 lg:pt-28">
      <div className="page">
        <div className="mx-auto max-w-[880px] text-center">
          <p className="eyebrow">Governance for QoreChain, signed with post-quantum keys</p>
          <h1 className="mt-3 text-[4rem] sm:mt-5 leading-[0.94] font-normal tracking-[-0.045em] text-ink sm:text-[6.5rem] lg:text-[8rem]">Pnyx</h1>
          <p className="mx-auto mt-4 max-w-[640px] text-[16px] leading-[1.5] sm:mt-7 sm:leading-[1.55] text-muted sm:text-[19px]">
            <span className="text-ink">QoreChain proposals fail when no one votes.</span> See every proposal's turnout against the chain's own
            rules, and vote with QoreX: every vote carries a post-quantum signature.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-1 sm:mt-9 sm:flex-row sm:gap-5">
            <Link to={primary.to} className="btn btn-primary w-full sm:w-auto">
              {primary.label}
            </Link>
            <Link to="/polls" className="btn btn-quiet">
              Run a poll <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
          <p className="mt-3 inline-flex items-center gap-2 text-[13px] text-muted sm:mt-7" role="status">
            <span className={`size-2 rounded-full ${openCount > 0 ? "bg-wait" : "bg-faint"}`} aria-hidden />
            {!stats
              ? error
                ? "We can't reach QoreChain right now."
                : "Reading proposals from QoreChain…"
              : openCount > 0 && stats.open[0].votingEndTime
                ? `${openCount} open now · the next closes in ${duration(new Date(stats.open[0].votingEndTime).getTime() - Date.now())}`
                : stats.lastClosed?.votingEndTime
                  ? `No proposal is open right now. The last one closed ${ago(new Date(stats.lastClosed.votingEndTime))}.`
                  : "No proposal is open right now."}
          </p>
        </div>

        {/* The key visual, wide, starting inside the first screen. */}
        <figure className="mx-auto mt-7 max-w-[1280px] bg-panel p-3 sm:mt-16 sm:p-8 lg:p-12" aria-label="Live from the chain">
          <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-4 text-[12px] text-muted sm:px-0 sm:pb-6">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-ink" aria-hidden />
              Live from QoreChain testnet{overview ? ` · read at ${clock(overview.readAt)}` : ""}
            </span>
            <span>{stats?.open.length ? "The open proposal closing soonest" : "The most recently closed proposal"}</span>
          </div>
          {stats?.featured && overview ? (
            <FeaturedCard p={stats.featured} overview={overview} />
          ) : (
            <div className="grid min-h-[420px] place-items-center bg-white p-10 text-center text-[14px] text-muted">
              {error ? "We couldn't load proposals from QoreChain. Reload the page to try again." : "Reading the tally from QoreChain…"}
            </div>
          )}
          {overview && stats && (
            <div className="mt-3 grid gap-6 bg-white p-6 sm:mt-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-end lg:gap-16 lg:p-12">
              <div>
                <p className="label-caps">The last {stats.count} proposals</p>
                <p className="mt-3 text-[22px] leading-[1.25] tracking-editorial text-ink sm:text-[26px]">
                  {stats.rejected} rejected, {stats.rejectedNoVotes} of them with no votes at all.
                </p>
                <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[12px] text-muted">
                  <li className="inline-flex items-center gap-1.5">
                    <span className="inline-block size-2.5 bg-ok" aria-hidden /> Passed ({stats.passed})
                  </li>
                  <li className="inline-flex items-center gap-1.5">
                    <span className="inline-block size-2.5 border border-bad bg-bad-tint" aria-hidden /> Rejected with votes (
                    {stats.rejected - stats.rejectedNoVotes})
                  </li>
                  <li className="inline-flex items-center gap-1.5">
                    <span className="inline-block size-2.5 border border-dashed border-bad" aria-hidden /> Rejected, no votes ({stats.rejectedNoVotes})
                  </li>
                  {stats.open.length > 0 && (
                    <li className="inline-flex items-center gap-1.5">
                      <span className="inline-block size-2.5 bg-wait" aria-hidden /> Open ({stats.open.length})
                    </li>
                  )}
                </ul>
              </div>
              <VerdictStrip overview={overview} />
            </div>
          )}
        </figure>
      </div>
    </section>
  );
}

/** Why this exists, and how it works: three live tiles and three steps. */
export function WhyAndHow({ stats, overview }: { stats: LandingStats | null; overview: GovOverview | null }) {
  const hours = (s: number) => (s >= 3600 ? `${Number((s / 3600).toFixed(1))} hour${s === 3600 ? "" : "s"}` : `${Math.round(s / 60)} minutes`);
  const periods = overview?.periods;
  const tiles = [
    {
      icon: FileText,
      title: stats ? `${stats.rejected} of ${stats.count} rejected` : "Reading…",
      body: stats ? `${stats.rejectedNoVotes} of them had no votes at all. Most proposals fail for want of turnout, not for want of support.` : "",
      link: { to: "/#proposals", label: "See them" },
    },
    {
      icon: Timer,
      title: periods?.votingSeconds ? `${hours(periods.votingSeconds)} to vote` : "A short window",
      body: periods?.expeditedSeconds
        ? `${hours(periods.expeditedSeconds)} if a proposal is expedited. Read from the chain's governance settings.`
        : "Read from the chain's governance settings.",
      link: null,
    },
    {
      icon: ShieldCheck,
      title: "Signed for the quantum era",
      body: "Poll votes carry an ML-DSA-87 signature from QoreX, and the Polls contract checks it on chain before it counts.",
      link: { to: "/polls", label: "See the polls" },
    },
  ];
  const steps = [
    { icon: FileText, title: "Read the proposal", body: "Its messages in plain words, its window and the rules it must meet." },
    { icon: Vote, title: "Vote in QoreX", body: "QoreX shows exactly what you sign. Pnyx never holds keys." },
    { icon: ShieldCheck, title: "See it counted", body: "A receipt from the transaction, with a link to the testnet explorer." },
  ];
  return (
    <>
      <section className="bg-white py-20 sm:py-28 lg:py-32">
        <div className="page grid gap-y-8 lg:grid-cols-12 lg:gap-x-8">
          <div className="lg:col-span-3">
            <p className="eyebrow">Why this exists</p>
          </div>
          <div className="lg:col-span-9">
            <h2 className="max-w-4xl text-[1.65rem] leading-[1.22] font-normal tracking-editorial sm:text-[2.1rem] lg:text-[2.5rem]">
              A proposal on QoreChain needs {overview ? ruleLabel(overview.params.quorum) : "a set share"} of all staked QOR to vote within its window. When too few show up, it fails, whatever
              its merits.
            </h2>
            <p className="mt-4 text-[13px] text-muted">The numbers below are computed live from the last {stats?.count ?? 20} proposals.</p>
            <ul className="mt-12 grid border-y border-hairline sm:grid-cols-3">
              {tiles.map((t, i) => (
                <li key={t.title} className={`py-8 sm:px-8 ${i > 0 ? "border-t border-hairline sm:border-t-0 sm:border-l" : "sm:pl-0"}`}>
                  <t.icon aria-hidden className="size-5 text-ink" strokeWidth={1.5} />
                  <p className="mt-6 text-[20px] leading-[1.3] tracking-editorial text-ink tnum">{t.title}</p>
                  <p className="mt-2 text-[14px] leading-[1.65] text-muted">{t.body}</p>
                  {t.link && (
                    <Link to={t.link.to} className="link mt-4 inline-flex items-center gap-1 text-[13px]">
                      {t.link.label} <ArrowUpRight aria-hidden className="size-3.5" />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <section className="border-t border-hairline bg-mist py-16 sm:py-20">
        <div className="page grid gap-y-8 lg:grid-cols-12 lg:gap-x-8">
          <div className="lg:col-span-3">
            <p className="eyebrow">How it works</p>
            <p className="mt-2 text-[20px] tracking-editorial text-ink">Read it. Vote with QoreX. See it count.</p>
          </div>
          <ol className="grid gap-8 sm:grid-cols-3 lg:col-span-9">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-ink text-[13px] font-medium tnum" aria-hidden>
                  {i + 1}
                </span>
                <div>
                  <p className="text-[15px] font-medium text-ink">{s.title}</p>
                  <p className="mt-1 text-[14px] leading-[1.6] text-muted">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
