import { Check, LoaderCircle } from "lucide-react";

export type StepState = "todo" | "active" | "done";

/** Numbered steps shown before a multi-prompt action, so nothing comes as a surprise. */
export function StepStrip({ steps }: { steps: { label: string; note: string; state: StepState }[] }) {
  return (
    <ol className="grid gap-2" aria-label="Steps">
      {steps.map((s, i) => (
        <li key={s.label} className="flex items-center gap-3 text-[14px]">
          <span
            className={`flex size-6 shrink-0 items-center justify-center rounded-full border text-[12px] font-medium ${
              s.state === "done" ? "border-ink bg-ink text-white" : s.state === "active" ? "border-ink text-ink" : "border-control text-muted"
            }`}
            aria-hidden
          >
            {s.state === "done" ? <Check className="size-3.5" strokeWidth={2.25} /> : s.state === "active" ? <LoaderCircle className="spin size-3.5" /> : i + 1}
          </span>
          <span className={s.state === "todo" ? "text-muted" : "text-ink"}>
            <span className="font-medium">{s.label}</span> <span className="text-muted">({s.note})</span>
            <span className="sr-only">{s.state === "done" ? " — done" : s.state === "active" ? " — in progress" : ""}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
