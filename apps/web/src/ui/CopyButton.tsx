import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** Copies a value and says so for two seconds. */
export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex min-h-8 items-center gap-1.5 text-[13px] text-ink underline decoration-control underline-offset-4 hover:decoration-ink"
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        });
      }}
    >
      {done ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
      {done ? "Copied" : label}
    </button>
  );
}
