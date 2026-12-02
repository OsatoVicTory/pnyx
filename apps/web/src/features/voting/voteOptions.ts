/**
 * The order people see vote options in (Yes, No, No with veto, Abstain),
 * mapped to the chain's own option numbers (1 Yes, 2 Abstain, 3 No, 4 No with veto).
 */
import { VOTE_OPTIONS, type VoteOption } from "../../chain/govMessages";

export interface DisplayOption {
  value: VoteOption;
  label: string;
  meaning: string;
}

const MEANING: Record<VoteOption, string> = {
  1: "Approve it.",
  3: "Reject it.",
  4: "Reject it and burn the deposit — for spam or harmful proposals.",
  2: "Counts toward turnout, not toward Yes or No.",
};

const ORDER: VoteOption[] = [1, 3, 4, 2];

export const DISPLAY_OPTIONS: DisplayOption[] = ORDER.map((value) => ({
  value,
  label: VOTE_OPTIONS.find((o) => o.value === value)!.label,
  meaning: MEANING[value],
}));
