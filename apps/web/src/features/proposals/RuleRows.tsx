import { ChevronDown, CircleCheck, CircleHelp, CircleX, Clock } from "lucide-react";

import { qorAmount, ruleLabel } from "../../ui/format";
import type { CheckState, RuleRowsView, Segment } from "./ruleRowsView";

const SEG_CLASS: Record<Segment["key"], string> = {
  yes: "seg-yes",
  no: "seg-no",
  veto: "seg-veto",
  abstain: "seg-abstain",
};

/** One bullet graph: stacked segments over a track, one rule tick. */
function Bar({ segs, tick, height }: { segs: Segment[]; tick: number; height: number }) {
  const shown = segs.filter((s) => s.amount > 0n);
  return (
    <div className="track flex" style={{ height }} aria-hidden>
      {shown.map((s, i) => (
        <span
          key={s.key}
          className={`seg ${SEG_CLASS[s.key]}`}
          style={{
            width: `${Math.min(100, s.share * 100)}%`,
            minWidth: 2,
            borderRight: i < shown.length - 1 ? "2px solid #fff" : undefined,
            boxSizing: "content-box",
          }}
          title={`${s.label} · ${qorAmount(s.amount)} · ${s.shareText}`}
        />
      ))}
      <span className="tick" style={{ left: `${tick * 100}%` }} />
    </div>
  );
}

function Legend({ segs, denominator }: { segs: Segment[]; denominator: string }) {
  const shown = segs.filter((s) => s.amount > 0n);
  if (shown.length === 0) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
      {shown.map((s) => (
        <li key={s.key} className="inline-flex items-center gap-1.5">
          <span className={`inline-block size-2.5 ${SEG_CLASS[s.key]}`} aria-hidden />
          <span className="text-ink">{s.label}</span> {qorAmount(s.amount)} · {s.shareText} of {denominator}
        </li>
      ))}
    </ul>
  );
}

const CHECK_ICON: Record<CheckState, { icon: typeof CircleCheck; cls: string; word: string }> = {
  ok: { icon: CircleCheck, cls: "text-ok", word: "Met" },
  bad: { icon: CircleX, cls: "text-bad", word: "Not met" },
  pending: { icon: Clock, cls: "text-wait", word: "Not yet" },
  unknown: { icon: CircleHelp, cls: "text-muted", word: "See the verdict" },
};

export function CheckLines({ view, size = "base" }: { view: RuleRowsView; size?: "base" | "large" }) {
  return (
    <ul className={`grid gap-2 ${size === "large" ? "text-[15px]" : "text-[14px]"}`}>
      {view.checks.map((c) => {
        const { icon: Icon, cls, word } = CHECK_ICON[c.state];
        return (
          <li key={c.question} className="flex items-start gap-2.5">
            <Icon aria-hidden className={`mt-[3px] size-4 shrink-0 ${cls}`} strokeWidth={2} />
            <span>
              <span className="sr-only">{word}: </span>
              <span className="font-medium">{c.question}</span> <span className="text-muted">{c.answer}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function RowHead({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <span className="label-caps">{label}</span>
      <span className="tnum text-right">
        <span className="text-[15px] font-medium text-ink">{value}</span>{" "}
        <span className="text-[12px] text-muted">{note}</span>
      </span>
    </div>
  );
}

/**
 * The key visual: a Turnout row (all votes over staked QOR, with the quorum
 * tick) and a Decision row (Yes over Yes/No votes, with the pass tick),
 * then the three checks in words.
 */
export function RuleRows({ view, size = "base", showHow = true }: { view: RuleRowsView; size?: "base" | "large"; showHow?: boolean }) {
  const h = size === "large" ? 14 : 10;
  const yesText = view.decision.find((s) => s.key === "yes")?.shareText ?? "0%";
  return (
    <figure aria-label={view.summary} className="m-0">
      <div className="grid gap-7">
        <div>
          <RowHead
            label="Turnout"
            value={view.turnoutText}
            note={view.open ? "of staked QOR" : "of today's staked QOR"}
          />
          <Bar segs={view.turnout} tick={view.quorum} height={h} />
          <div className="mt-2.5 flex justify-between text-[12px] text-muted">
            <span>{view.total === 0n ? "No votes" : `${qorAmount(view.total)} voted`}</span>
            <span>
              Quorum <span className="text-ink">{ruleLabel(view.quorum)}</span>
            </span>
          </div>
          <Legend segs={view.turnout} denominator="staked QOR" />
        </div>
        <div>
          <RowHead label="Decision" value={view.decisive === 0n ? "No Yes/No votes" : `Yes ${yesText}`} note={view.decisive === 0n ? "" : "of Yes/No votes"} />
          <Bar segs={view.decision} tick={view.threshold} height={h} />
          <div className="mt-2.5 flex justify-between text-[12px] text-muted">
            <span>Abstain is left out of this row</span>
            <span>
              Passes above <span className="text-ink">{ruleLabel(view.threshold)}</span>
            </span>
          </div>
        </div>
        <CheckLines view={view} size={size} />
      </div>
      <figcaption className="mt-5 text-[13px] leading-[1.6] text-muted">{view.summary}</figcaption>
      {showHow && (
        <details className="group mt-4 border-t border-hairline pt-3">
          <summary className="inline-flex min-h-8 items-center gap-1.5 text-[13px] font-medium">
            How is this counted?
            <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-3 grid gap-3 text-[13px] leading-[1.6] text-muted">
            <p>
              <span className="text-ink">Turnout:</span> every vote, including Abstain, over all staked QOR. Below{" "}
              {ruleLabel(view.quorum)} the proposal fails.
            </p>
            <p>
              <span className="text-ink">Decision:</span> Yes over Yes, No and No with veto. It passes above {ruleLabel(view.threshold)}.
            </p>
            <p>
              <span className="text-ink">Veto:</span> No with veto over every vote. Above {ruleLabel(view.vetoThreshold)} it fails and the
              deposit is burned.
            </p>
            <p>The rule numbers are read from the chain's governance settings, not written into this app.</p>
            <table className="w-full text-left text-[12px]">
              <caption className="sr-only">The tally as a table</caption>
              <thead>
                <tr className="border-b border-hairline text-ink">
                  <th className="py-1.5 font-medium">Option</th>
                  <th className="py-1.5 font-medium">QOR</th>
                  <th className="py-1.5 font-medium">Share of staked QOR</th>
                  <th className="py-1.5 font-medium">Share of Yes/No votes</th>
                </tr>
              </thead>
              <tbody className="tnum">
                {view.turnout.map((s) => (
                  <tr key={s.key} className="border-b border-hairline">
                    <td className="py-1.5 text-ink">{s.label}</td>
                    <td className="py-1.5">{qorAmount(s.amount)}</td>
                    <td className="py-1.5">{s.shareText}</td>
                    <td className="py-1.5">{view.decision.find((d) => d.key === s.key)?.shareText ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  );
}

/** The compact list version: the turnout row only. */
export function TurnoutMini({ view }: { view: RuleRowsView }) {
  return (
    <div className="w-full" aria-label={`Turnout ${view.turnoutText}, quorum ${ruleLabel(view.quorum)}`}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[12px]">
        <span className="text-muted">Turnout</span>
        <span className="tnum font-medium text-ink">
          {view.turnoutText}
          <span className="font-normal text-muted"> · quorum {ruleLabel(view.quorum)}</span>
        </span>
      </div>
      <Bar segs={view.turnout} tick={view.quorum} height={6} />
    </div>
  );
}
