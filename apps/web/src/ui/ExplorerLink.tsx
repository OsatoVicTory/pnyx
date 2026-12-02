import { ArrowUpRight } from "lucide-react";

import { explorerTx } from "../chain/explorer";

/** "View on explorer (testnet)" for a QoreChain transaction. */
export function ExplorerLink({ hash, children = "View on explorer (testnet)" }: { hash: string; children?: string }) {
  return (
    <a className="link inline-flex items-center gap-1 text-[13px]" href={explorerTx(hash)} target="_blank" rel="noreferrer">
      {children}
      <ArrowUpRight aria-hidden className="size-3.5" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
