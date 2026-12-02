/** Display helpers for amounts, shares and times. */

const UQOR_PER_QOR = 1_000_000n;

function grouped(n: number, decimals = 2): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: decimals });
}

/** uqor as a readable QOR amount: "338.17 billion QOR", "1 QOR", "0.15 QOR". */
export function qorAmount(uqor: bigint): string {
  const qor = Number(uqor / UQOR_PER_QOR) + Number(uqor % UQOR_PER_QOR) / 1e6;
  if (qor >= 1e9) return `${grouped(qor / 1e9)} billion QOR`;
  if (qor >= 1e6) return `${grouped(qor / 1e6)} million QOR`;
  return `${grouped(qor, qor < 1 ? 6 : 2)} QOR`;
}

/**
 * A share as a percentage that never rounds a non-zero value to "0%":
 * tiny shares read "< 0.01%".
 */
export function shareLabel(share: number, nonZero = share > 0): string {
  if (!nonZero) return "0%";
  const pct = share * 100;
  if (pct < 0.01) return "< 0.01%";
  if (pct < 1) return `${pct.toFixed(2)}%`;
  if (pct >= 99.95 && share < 1) return "99.9%";
  return `${pct.toFixed(1)}%`;
}

/** A rule number from params, such as 0.334 → "33.4%". */
export function ruleLabel(x: number): string {
  return `${Number((x * 100).toFixed(1))}%`;
}

function hm(d: Date, utc = false): string {
  const h = utc ? d.getUTCHours() : d.getHours();
  const m = utc ? d.getUTCMinutes() : d.getMinutes();
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "18:41 (17:41 UTC)", with the day when it isn't today: "1 Dec 21:41 (21:41 UTC)". */
export function localAndUtc(d: Date, now = new Date()): string {
  const sameDay = d.toDateString() === now.toDateString();
  const day = sameDay ? "" : `${d.getDate()} ${MONTHS[d.getMonth()]} `;
  return `${day}${hm(d)} (${hm(d, true)} UTC)`;
}

/** "2 h 14 min", "14 min", "under a minute". */
export function duration(ms: number): string {
  if (ms < 60_000) return "under a minute";
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  if (h >= 48) return `${Math.floor(h / 24)} days`;
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}

/** "4 h 12 min ago", "3 days ago". */
export function ago(d: Date, now = new Date()): string {
  return `${duration(Math.max(0, now.getTime() - d.getTime()))} ago`;
}

/** Clock time with seconds, for "read at" stamps. */
export function clock(d: Date): string {
  return `${hm(d)}:${String(d.getSeconds()).padStart(2, "0")}`;
}

/** Shortens a long hash or address for a label; the full value goes in a title or copy button. */
export function shortHash(h: string, head = 6, tail = 4): string {
  return h.length <= head + tail + 1 ? h : `${h.slice(0, head)}…${h.slice(-tail)}`;
}
