import { CircleCheck, CircleX, Clock, TriangleAlert } from "lucide-react";

export type Status = "success" | "pending" | "warning" | "danger" | "neutral";

const LOOK: Record<Status, { icon: typeof Clock | null; cls: string }> = {
  success: { icon: CircleCheck, cls: "text-ok bg-ok-tint" },
  pending: { icon: Clock, cls: "text-wait bg-wait-tint" },
  warning: { icon: TriangleAlert, cls: "text-wait bg-wait-tint" },
  danger: { icon: CircleX, cls: "text-bad bg-bad-tint" },
  neutral: { icon: null, cls: "text-ink bg-stone" },
};

/** A status as icon + word on a pale tint. */
export function StatusPill({ status, children }: { status: Status; children: string }) {
  const { icon: Icon, cls } = LOOK[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[12px] font-medium leading-4 ${cls}`}>
      {Icon && <Icon aria-hidden className="size-3.5" strokeWidth={2} />}
      {children}
    </span>
  );
}

const PROPOSAL: Record<string, { status: Status; label: string }> = {
  PROPOSAL_STATUS_VOTING_PERIOD: { status: "pending", label: "Open" },
  PROPOSAL_STATUS_DEPOSIT_PERIOD: { status: "neutral", label: "Needs deposit" },
  PROPOSAL_STATUS_PASSED: { status: "success", label: "Passed" },
  PROPOSAL_STATUS_REJECTED: { status: "danger", label: "Rejected" },
  PROPOSAL_STATUS_FAILED: { status: "danger", label: "Failed" },
};

export function proposalStatus(status: string): { status: Status; label: string } {
  return PROPOSAL[status] ?? { status: "neutral", label: status.replace("PROPOSAL_STATUS_", "").toLowerCase() };
}

export function ProposalStatusPill({ status }: { status: string }) {
  const s = proposalStatus(status);
  return <StatusPill status={s.status}>{s.label}</StatusPill>;
}
