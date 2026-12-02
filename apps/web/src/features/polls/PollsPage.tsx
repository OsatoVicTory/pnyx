import { Plus } from "lucide-react";
import { Link } from "react-router-dom";

import { Notice } from "../../ui/Notice";
import { PollRowItem } from "./PollRowItem";
import { usePolls } from "./usePolls";

export function PollsPage() {
  const { polls, error } = usePolls(20);
  const now = BigInt(Math.floor(Date.now() / 1000));
  return (
    <section className="page py-14 sm:py-20">
      <div className="flex flex-col gap-6 border-b border-ink pb-8 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow">Polls · temperature checks</p>
          <h1 className="mt-2 text-[2.25rem] leading-[1.1] tracking-editorial sm:text-[3rem]">Community polls</h1>
          <p className="mt-4 text-[15px] leading-[1.65] text-muted">
            Each vote is signed with the voter's post-quantum key and checked on chain. Results are weighted by bonded stake at the block the
            poll was created, with a plain headcount beside them.
          </p>
        </div>
        <Link className="btn btn-primary self-start md:self-auto" to="/polls/new">
          <Plus aria-hidden className="size-4" /> Create a poll
        </Link>
      </div>
      {error && (
        <div className="mt-6">
          <Notice kind="error">{error}</Notice>
        </div>
      )}
      {!polls && !error && <p className="mt-8 text-[14px] text-muted">Reading polls from the Polls contract…</p>}
      {polls?.length === 0 && (
        <div className="mt-8 bg-stone p-8 sm:p-12">
          <p className="text-[18px] text-ink">No polls yet. Ask the network a quick question — it's free apart from the network fee.</p>
          <Link className="btn btn-primary mt-6" to="/polls/new">
            Create the first poll
          </Link>
        </div>
      )}
      {polls && polls.length > 0 && (
        <ul className="mt-2">
          {polls.map((p) => (
            <PollRowItem key={p.id.toString()} p={p} now={now} />
          ))}
        </ul>
      )}
    </section>
  );
}
