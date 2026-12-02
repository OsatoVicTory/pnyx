import { CircleCheck, CircleX, Clock, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

export type NoticeKind = "info" | "success" | "pending" | "warning" | "error";

const LOOK: Record<NoticeKind, { icon: typeof Info; cls: string }> = {
  info: { icon: Info, cls: "border-hairline bg-mist text-ink" },
  success: { icon: CircleCheck, cls: "border-ok/30 bg-ok-tint text-ok" },
  pending: { icon: Clock, cls: "border-wait/30 bg-wait-tint text-wait" },
  warning: { icon: TriangleAlert, cls: "border-wait/30 bg-wait-tint text-wait" },
  error: { icon: CircleX, cls: "border-bad/30 bg-bad-tint text-bad" },
};

/** A plain-English status or refusal message: always an icon and words, never colour alone. */
export function Notice({ kind = "info", children, action }: { kind?: NoticeKind; children: ReactNode; action?: ReactNode }) {
  const { icon: Icon, cls } = LOOK[kind];
  return (
    <div className={`flex items-start gap-3 border px-4 py-3 text-[14px] leading-[1.55] ${cls}`} role={kind === "error" ? "alert" : "status"}>
      <Icon aria-hidden className="mt-[2px] size-4 shrink-0" strokeWidth={1.75} />
      <div className="min-w-0 flex-1">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
