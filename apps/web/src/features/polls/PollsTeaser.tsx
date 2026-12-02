import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

import { PollRowItem } from "./PollRowItem";
import { usePolls } from "./usePolls";

/** The landing's polls band: the newest polls and a way in. */
export function PollsTeaser() {
  const { polls } = usePolls(3);
  const now = BigInt(Math.floor(Date.now() / 1000));
  return (
    <section className="border-t border-hairline bg-stone py-20 sm:py-24">
      <div className="page grid gap-y-8 lg:grid-cols-12 lg:gap-x-8">
        <div className="lg:col-span-3">
          <p className="eyebrow">Polls</p>
          <p className="mt-2 text-[20px] leading-[1.3] tracking-editorial text-ink">Temperature checks, open whenever you are.</p>
          <p className="mt-3 text-[14px] leading-[1.65] text-muted">No deposit. Every vote is checked on chain with a post-quantum signature.</p>
          <Link to="/polls" className="btn btn-outline mt-6">
            All polls <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        <div className="lg:col-span-9">
          {polls === null ? (
            <p className="text-[14px] text-muted">Reading polls from the Polls contract…</p>
          ) : polls.length === 0 ? (
            <p className="text-[14px] text-muted">No polls yet. Ask the network a quick question — it's free apart from the network fee.</p>
          ) : (
            <ul className="border-t border-hairline bg-white px-4 sm:px-2">
              {polls.map((p) => (
                <PollRowItem key={p.id.toString()} p={p} now={now} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
