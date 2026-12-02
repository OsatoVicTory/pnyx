/** Poll form checks, matching the Polls contract's limits. */
import { CONTRACT_MESSAGES } from "../../ui/refusals";

export const MAX_QUESTION = 200;
export const MAX_OPTION = 60;
export const bytes = (s: string) => new TextEncoder().encode(s.trim()).length;

/** Checks the form against the contract's limits before anything is sent; the contract stays the backstop. */
export function pollFormProblem(question: string, options: string[]): string | null {
  if (options.length < 2) return CONTRACT_MESSAGES.TooFewOptions;
  if (options.length > 8) return CONTRACT_MESSAGES.TooManyOptions;
  const q = bytes(question);
  if (q === 0 || q > MAX_QUESTION || options.some((o) => bytes(o) === 0 || bytes(o) > MAX_OPTION)) return CONTRACT_MESSAGES.TextTooLong;
  return null;
}

