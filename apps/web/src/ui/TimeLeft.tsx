import { duration, localAndUtc } from "./format";
import { useNow } from "./useNow";

const SOON_MS = 15 * 60_000;

/** "Closes in 2 h 14 min · 18:41 (17:41 UTC)"; adds "Closing soon" in the last 15 minutes. */
export function TimeLeft({ end, verb = "Closes" }: { end: string | Date; verb?: string }) {
  const now = useNow();
  const at = new Date(end);
  const left = at.getTime() - now.getTime();
  if (left <= 0) return <span>Voting closed at {localAndUtc(at, now)}</span>;
  return (
    <span>
      {left < SOON_MS && <span className="font-medium">Closing soon · </span>}
      {verb} in {duration(left)} · {localAndUtc(at, now)}
    </span>
  );
}
