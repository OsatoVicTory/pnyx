import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { Notice } from "../../ui/Notice";
import { refusalMessage } from "../../ui/refusals";
import { formatQor } from "../polls/tally/pollResults";
import { VoteButtons } from "../voting/VoteButtons";
import { bondedTokens, getProposal, liveTally, tallyParams, type Proposal, type Tally, type TallyParams } from "./govRest";
import { statusLabel } from "./ProposalsPage";
import { OUTCOME_TEXT, evaluateTally } from "./tallyRules";

function Countdown({ end }: { end: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, new Date(end).getTime() - now);
  const h = Math.floor(left / 3_600_000);
  const m = Math.floor((left % 3_600_000) / 60_000);
  const s = Math.floor((left % 60_000) / 1000);
  return <span>{left === 0 ? "Voting has ended" : `${h}h ${m}m ${s}s left`}</span>;
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

export function ProposalDetail() {
  const id = BigInt(useParams().id ?? "0");
  const [data, setData] = useState<{ p: Proposal; tally: Tally | null; bonded: bigint; params: TallyParams } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const p = await getProposal(id);
      const voting = p.status === "PROPOSAL_STATUS_VOTING_PERIOD";
      const [tally, bonded, params] = await Promise.all([
        voting ? liveTally(id) : Promise.resolve(p.finalTally),
        bondedTokens(),
        tallyParams(),
      ]);
      if (live) setData({ p, tally, bonded, params });
    })().catch((err) => live && setError(refusalMessage(err)));
    return () => {
      live = false;
    };
  }, [id]);

  if (error) return <Notice kind="error">{error}</Notice>;
  if (!data) return <p className="muted">Loading proposal…</p>;
  const { p, tally, bonded, params } = data;
  const voting = p.status === "PROPOSAL_STATUS_VOTING_PERIOD";
  const view = tally ? evaluateTally(tally, bonded, params, p.expedited) : null;

  return (
    <section>
      <h1>
        #{p.id.toString()} {p.title || "(untitled)"}
      </h1>
      <p className="muted">
        {statusLabel(p.status)}
        {p.expedited && " · expedited"}
        {voting && p.votingEndTime && (
          <>
            {" · "}
            <Countdown end={p.votingEndTime} />
          </>
        )}
      </p>
      <div className="card" style={{ whiteSpace: "pre-wrap" }}>
        {p.summary || "No summary."}
      </div>
      <p className="muted">Messages: {p.messageTypes.length ? p.messageTypes.join(", ") : "none (text proposal)"}</p>
      {p.failedReason && <Notice kind="error">{p.failedReason}</Notice>}
      {tally && view && (
        <div className="card">
          <h2>{voting ? "Live tally" : "Final tally"}</h2>
          <table>
            <tbody>
              <tr><td>Yes</td><td>{formatQor(tally.yes)} QOR</td></tr>
              <tr><td>No</td><td>{formatQor(tally.no)} QOR</td></tr>
              <tr><td>No with veto</td><td>{formatQor(tally.veto)} QOR</td></tr>
              <tr><td>Abstain</td><td>{formatQor(tally.abstain)} QOR</td></tr>
            </tbody>
          </table>
          <p>
            Turnout {pct(view.turnout)} of bonded stake (quorum {pct(params.quorum)})
          </p>
          <div className="bar" aria-label="turnout">
            <span style={{ width: `${Math.min(100, view.turnout * 100)}%` }} />
          </div>
          <p>
            Yes {pct(view.yesShare)} of non-abstain votes · veto {pct(view.vetoShare)} of all votes
          </p>
          {voting && <Notice>{OUTCOME_TEXT[view.outcome]}</Notice>}
        </div>
      )}
      {voting && <VoteButtons proposalId={p.id} />}
    </section>
  );
}
