/**
 * Every error the app can meet, mapped to one plain-English sentence.
 * Contract errors arrive as viem errors carrying the custom error's name.
 */
import { QorexError } from "../pq/qorex";

const CONTRACT: Record<string, string> = {
  KeyNotRegistered: "Only accounts with a post-quantum key can vote in polls. Send one transaction from QoreX first.",
  PossessionNotProven: "Only accounts with a post-quantum key can vote in polls. Send one transaction from QoreX first.",
  UnsupportedAlgorithm: "This account's post-quantum key isn't ML-DSA-87, so it can't vote in polls.",
  PollClosed: "This poll has ended.",
  PollNotFound: "This poll doesn't exist.",
  BadOption: "Pick one of the poll's options.",
  DailyPollLimit: "You've created 5 polls today. Try again tomorrow.",
  Expired: "This signed vote has expired. Sign it again.",
  ExpiryTooFar: "This signed vote has expired. Sign it again.",
  BadSignature: "This vote isn't signed by the voter's post-quantum key.",
  BadSignatureLength: "This vote isn't signed by the voter's post-quantum key.",
  NonceUsed: "This signed vote was already used. Sign it again.",
  TooFewOptions: "A poll needs at least 2 options.",
  TooManyOptions: "A poll can have at most 8 options.",
  TextTooLong: "The question must be 1 to 200 bytes and each option 1 to 60 bytes.",
  EndInPast: "The end time must be in the future.",
  EndTooFar: "A poll can run for at most 30 days.",
  PrecompileInactive: "The post-quantum check isn't available on this network, so nothing was recorded.",
  PrecompileCallFailed: "The post-quantum check failed on the network, so nothing was recorded.",
  ReservedPrefix: "This text can't be signed.",
  TextTooLarge: "This text can't be signed.",
};

const QOREX: Record<QorexError["kind"], string> = {
  missing: "Install QoreX to vote and sign. It holds your post-quantum key.",
  outdated: "Update QoreX: this version can't do that yet.",
  declined: "You declined in QoreX. Your vote wasn't sent.",
  refused: "QoreX wouldn't send this proposal from a website. Open QoreX to submit it.",
  failed: "QoreX couldn't finish. Try again.",
  badSignature: "QoreX didn't return a post-quantum signature. Update QoreX and try again.",
};

function errorName(err: unknown): string | undefined {
  let e = err as { name?: string; data?: { errorName?: string }; cause?: unknown; walk?: unknown } | undefined;
  for (let i = 0; e && i < 8; i++) {
    if (e.data?.errorName) return e.data.errorName;
    e = e.cause as typeof e;
  }
  return undefined;
}

export function refusalMessage(err: unknown): string {
  if (err instanceof QorexError) return QOREX[err.kind];
  // Eligibility checks already speak plain English.
  if ((err as Error)?.name === "NotEligibleError") return (err as Error).message;
  const name = errorName(err);
  if (name && CONTRACT[name]) return CONTRACT[name];
  const msg = (err as { shortMessage?: string; message?: string })?.shortMessage ?? (err as Error)?.message ?? "";
  if (/user rejected|denied|4001/i.test(msg)) return QOREX.declined;
  if (/insufficient funds/i.test(msg)) return "This account doesn't have enough QOR for the fee.";
  return "Something went wrong. Nothing was recorded. Try again.";
}

export const CONTRACT_MESSAGES = CONTRACT;
export const QOREX_MESSAGES = QOREX;
