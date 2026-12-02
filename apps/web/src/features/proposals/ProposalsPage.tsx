import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { Notice } from "../../ui/Notice";
import { refusalMessage } from "../../ui/refusals";
import { listProposals, type Proposal } from "./govRest";

const STATUS: Record<string, string> = {
  PROPOSAL_STATUS_VOTING_PERIOD: "Voting",
  PROPOSAL_STATUS_DEPOSIT_PERIOD: "Needs deposit",
  PROPOSAL_STATUS_PASSED: "Passed",
  PROPOSAL_STATUS_REJECTED: "Rejected",
  PROPOSAL_STATUS_FAILED: "Failed",
};

export function statusLabel(status: string): string {
  return STATUS[status] ?? status;
}

export function ProposalsPage() {
  const [votingOnly, setVotingOnly] = useState(false);
  const [proposals, setProposals] = useState<Proposal[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setProposals(null);
    setError(null);
    listProposals(votingOnly)
      .then((p) => live && setProposals(p))
      .catch((err) => live && setError(refusalMessage(err)));
    return () => {
      live = false;
    };
  }, [votingOnly]);

  return (
    <section>
      <h1>Governance proposals</h1>
      <label>
        <input
          type="checkbox"
          style={{ width: "auto", marginRight: 8 }}
          checked={votingOnly}
          onChange={(e) => setVotingOnly(e.target.checked)}
        />
        Only proposals open for voting
      </label>
      {error && <Notice kind="error">{error}</Notice>}
      {!proposals && !error && <p className="muted">Loading proposals…</p>}
      {proposals?.length === 0 && <p className="muted">No proposals to show.</p>}
      {proposals?.map((p) => (
        <Link key={p.id.toString()} to={`/proposals/${p.id}`} style={{ color: "inherit", textDecoration: "none" }}>
          <article className="card">
            <strong>
              #{p.id.toString()} {p.title || "(untitled)"}
            </strong>
            <div className="muted">
              {statusLabel(p.status)}
              {p.votingEndTime && ` · voting ends ${new Date(p.votingEndTime).toLocaleString()}`}
            </div>
          </article>
        </Link>
      ))}
    </section>
  );
}
