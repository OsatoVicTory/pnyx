import { Link } from "react-router-dom";

import { isDemoAccount } from "../../config/demoAccounts";
import { DemoTag } from "../../ui/DemoTag";
import { localAndUtc } from "../../ui/format";
import { StatusPill } from "../../ui/StatusPill";
import type { PollRow } from "./usePolls";

export function PollRowItem({ p, now }: { p: PollRow; now: bigint }) {
  const open = p.endTime > now;
  const end = new Date(Number(p.endTime) * 1000);
  return (
    <li className="border-b border-hairline">
      <Link to={`/polls/${p.id}`} className="group grid gap-2 py-6 transition-colors hover:bg-mist sm:px-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-10">
        <div className="min-w-0">
          <p className="text-[17px] leading-[1.4] tracking-[-0.01em] text-ink [overflow-wrap:anywhere] group-hover:underline group-hover:underline-offset-4">
            <span className="text-muted tnum">#{p.id.toString()}</span> {p.question}
          </p>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px] text-muted">
            {p.leadingByAccounts !== null ? `Most accounts chose “${p.options[p.leadingByAccounts]}”` : "No votes yet"}
            {isDemoAccount(p.creator) && <DemoTag />}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted md:justify-end">
          <StatusPill status={open ? "pending" : "neutral"}>{open ? "Open" : "Ended"}</StatusPill>
          <span className="tnum">
            {open ? "ends" : "ended"} {localAndUtc(end)} · {p.voters} {p.voters === 1 ? "vote" : "votes"}
          </span>
        </div>
      </Link>
    </li>
  );
}
