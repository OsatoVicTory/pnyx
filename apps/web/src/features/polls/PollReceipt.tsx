import { CircleCheck, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import type { Hex } from "viem";
import { usePublicClient } from "wagmi";

import { CopyButton } from "../../ui/CopyButton";
import { localAndUtc, shortHash } from "../../ui/format";
import { Notice } from "../../ui/Notice";
import { pollReceiptFromTx, type PollReceiptData } from "./pollReceipt";

export const CHECKS = [
  "Your post-quantum key is registered and proven yours",
  "pqcVerify: the ML-DSA-87 signature matches this exact text",
  "This nonce was never used before (no replay)",
  "The poll was still open",
];

/** The receipt of a poll vote, rebuilt from its transaction, with the text that was signed and the checks that passed. */
export function PollReceipt({ hash, options, previous }: { hash: Hex; options: string[]; previous?: string | null }) {
  const client = usePublicClient();
  const [data, setData] = useState<{ r: PollReceiptData; block: bigint; time: Date } | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!client) return;
    let live = true;
    (async () => {
      const [tx, receipt] = await Promise.all([client.getTransaction({ hash }), client.getTransactionReceipt({ hash })]);
      const block = await client.getBlock({ blockNumber: receipt.blockNumber });
      const r = pollReceiptFromTx(tx.input, receipt.status === "success" ? receipt.logs : []);
      if (live) setData({ r, block: receipt.blockNumber, time: new Date(Number(block.timestamp) * 1000) });
    })().catch(() => live && setError(true));
    return () => {
      live = false;
    };
  }, [client, hash]);

  if (error) {
    return (
      <Notice kind="pending">
        Your vote was sent but we couldn't confirm it yet. Transaction <span className="font-mono">{shortHash(hash, 10, 6)}</span>.
      </Notice>
    );
  }
  if (!data) return <p className="text-[13px] text-muted">Reading the transaction…</p>;
  const { r } = data;
  const label = options[Number(r.option)] ?? `Option ${r.option}`;
  return (
    <div className="settle grid gap-6" role="status">
      <div>
        <p className="flex items-center gap-2 text-[20px] tracking-editorial text-ink">
          {r.voted ? <CircleCheck aria-hidden className="size-5 text-ok" /> : null}
          {r.voted ? "Your vote counted." : "This transaction holds no counted vote."}
        </p>
        <p className="mt-2 text-[13px] text-muted">
          Poll #{r.pollId.toString()} · You chose: <span className="text-ink">“{label}”</span> · {localAndUtc(data.time)} · block{" "}
          {data.block.toLocaleString("en-US")}
        </p>
        <div className="mt-2 flex flex-wrap gap-x-5">
          <span className="font-mono text-[12px] text-muted" title={hash}>
            {shortHash(hash, 10, 6)}
          </span>
          <CopyButton value={hash} label="Copy hash" />
          <CopyButton value={typeof window === "undefined" ? "" : window.location.href} label="Copy link" />
        </div>
      </div>

      <div>
        <p className="label-caps">What you signed (ML-DSA-87 in QoreX)</p>
        <div className="mt-3 overflow-x-auto border border-hairline">
          <table className="w-full text-left">
            <caption className="sr-only">The signed vote text, part by part</caption>
            <tbody>
              {r.parts.map((p) => (
                <tr key={p.label} className="border-b border-hairline last:border-b-0">
                  <th scope="row" className="w-24 bg-mist px-3 py-2 text-[12px] font-medium text-muted">
                    {p.label}
                  </th>
                  <td className="px-3 py-2 font-mono text-[12px] break-all text-ink">{p.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {r.voted && (
        <div>
          <p className="label-caps">How the contract checked it</p>
          <ul className="mt-3 grid gap-2 text-[14px]">
            {CHECKS.map((c) => (
              <li key={c} className="flex items-start gap-2.5">
                <ShieldCheck aria-hidden className="mt-[2px] size-4 shrink-0 text-ok" />
                <span>
                  <span className="sr-only">Passed: </span>
                  {c}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] text-muted">Shown because the contract emitted its Voted event; it refuses the whole vote if any check fails.</p>
          {previous && <p className="mt-2 text-[13px] text-muted">This replaced your earlier vote (“{previous}”).</p>}
        </div>
      )}
    </div>
  );
}
