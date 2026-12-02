/** Poll results: stake-weighted shares beside a plain headcount. */

export interface VoterRow {
  voter: string;
  option: number;
  stake: bigint;
}

export interface OptionResult {
  option: number;
  label: string;
  accounts: number;
  stake: bigint;
  /** Share of the stake that voted, 0 to 1. */
  stakeShare: number;
  /** Share of the accounts that voted, 0 to 1. */
  headShare: number;
}

export function pollResults(labels: string[], rows: VoterRow[]): { options: OptionResult[]; totalStake: bigint; voters: number } {
  const totalStake = rows.reduce((s, r) => s + r.stake, 0n);
  const options = labels.map((label, option) => {
    const mine = rows.filter((r) => r.option === option);
    const stake = mine.reduce((s, r) => s + r.stake, 0n);
    return {
      option,
      label,
      accounts: mine.length,
      stake,
      stakeShare: totalStake === 0n ? 0 : Number((stake * 1_000_000n) / totalStake) / 1_000_000,
      headShare: rows.length === 0 ? 0 : mine.length / rows.length,
    };
  });
  return { options, totalStake, voters: rows.length };
}

/** uqor as QOR with up to six decimals. */
export function formatQor(uqor: bigint): string {
  const whole = uqor / 1_000_000n;
  const frac = (uqor % 1_000_000n).toString().padStart(6, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole.toString();
}
