import { FlaskConical } from "lucide-react";

import { DEMO_EXPLANATION } from "../config/demoAccounts";

/** Marks something the Pnyx team made to show how the app works. */
export function DemoTag() {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-demo-tint px-2.5 py-[3px] text-[12px] font-medium leading-4 text-demo"
      title={DEMO_EXPLANATION}
    >
      <FlaskConical aria-hidden className="size-3.5" strokeWidth={2} />
      Demo
      <span className="sr-only">: {DEMO_EXPLANATION}</span>
    </span>
  );
}
