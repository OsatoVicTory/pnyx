import { CircleCheck, Clock } from "lucide-react";

import { CopyButton } from "../../ui/CopyButton";
import { ExplorerLink } from "../../ui/ExplorerLink";
import { localAndUtc, shortHash } from "../../ui/format";

export interface GovReceipt {
  proposalId: bigint;
  option: string;
  hash: string;
  sentAt: Date;
  /** True once the chain's vote record shows this vote. */
  counted: boolean;
}

/** The end of a governance vote: what was sent, where to check it, and whether it counts. */
export function VoteReceipt({ r, closesAt, onCheck, onChange }: { r: GovReceipt; closesAt: string | null; onCheck: () => void; onChange: () => void }) {
  return (
    <div className="settle grid gap-4" role="status">
      <p className="flex items-center gap-2 text-[18px] tracking-editorial text-ink">
        {r.counted ? <CircleCheck aria-hidden className="size-5 text-ok" /> : <Clock aria-hidden className="size-5 text-wait" />}
        {r.counted ? "Your vote counted." : "Sent. Waiting for a block…"}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px]">
        <dt className="text-muted">You voted</dt>
        <dd className="font-medium">
          {r.option} on #{r.proposalId.toString()}
        </dd>
        <dt className="text-muted">Sent</dt>
        <dd>{localAndUtc(r.sentAt)}</dd>
        <dt className="text-muted">Transaction</dt>
        <dd className="font-mono text-[12px]" title={r.hash}>
          {shortHash(r.hash, 10, 6)}
        </dd>
        <dt className="text-muted">Signed</dt>
        <dd>In QoreX</dd>
      </dl>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <ExplorerLink hash={r.hash} />
        <CopyButton value={r.hash} label="Copy hash" />
        {!r.counted && (
          <button type="button" className="link text-[13px]" onClick={onCheck}>
            Check again
          </button>
        )}
      </div>
      {closesAt && (
        <p className="border-t border-hairline pt-3 text-[13px] text-muted">
          You can change your vote until {localAndUtc(new Date(closesAt))}.{" "}
          <button type="button" className="link text-ink" onClick={onChange}>
            Change vote
          </button>
        </p>
      )}
    </div>
  );
}
