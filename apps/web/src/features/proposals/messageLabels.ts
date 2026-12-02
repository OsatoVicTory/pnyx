/**
 * Plain labels for the governance message types seen on QoreChain. The raw
 * type is always shown beside the label; unknown types get no label.
 */
const LABELS: Record<string, string> = {
  MsgUpdateParams: "Changes a module's settings",
  MsgStoreCode: "Stores a smart contract's code",
  MsgInstantiateContract2: "Creates a contract from stored code",
  MsgResetCircuitBreaker: "Turns a safety switch off",
  MsgTripCircuitBreaker: "Turns a safety switch on",
  MsgRegisterERC20: "Registers a token pair",
  MsgAddRateLimit: "Adds a transfer rate limit",
};

export interface MessageLabel {
  raw: string;
  short: string;
  label: string | null;
}

export function messageLabel(typeUrl: string): MessageLabel {
  const short = typeUrl.split(".").pop() ?? typeUrl;
  return { raw: typeUrl, short, label: LABELS[short] ?? null };
}

/** One line for a list row: the first message's label, or "Text only". */
export function messagesSummary(types: string[]): string {
  if (types.length === 0) return "Text only: no on-chain change";
  const labels = [...new Set(types.map((t) => messageLabel(t).label ?? messageLabel(t).short))];
  return labels.length <= 2 ? labels.join(" · ") : `${labels.slice(0, 2).join(" · ")} · ${labels.length - 2} more`;
}
