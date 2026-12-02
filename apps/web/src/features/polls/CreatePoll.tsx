import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { decodeEventLog } from "viem";
import { usePublicClient, useWalletClient } from "wagmi";

import { POLLS_ADDRESS, pollsAbi } from "../../chain/generated/contracts";
import { Notice } from "../../ui/Notice";
import { refusalMessage } from "../../ui/refusals";

const DURATIONS = [
  { label: "1 hour", seconds: 3600 },
  { label: "1 day", seconds: 86_400 },
  { label: "7 days", seconds: 7 * 86_400 },
];

export function CreatePoll() {
  const publicClient = usePublicClient();
  const { data: walletClient } = useWalletClient();
  const navigate = useNavigate();
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["Yes", "No"]);
  const [duration, setDuration] = useState(DURATIONS[1].seconds);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!publicClient || !walletClient) return setError("Connect QoreX on the EVM side first.");
    setBusy(true);
    setError(null);
    try {
      const block = await publicClient.getBlock();
      const endTime = block.timestamp + BigInt(duration);
      const cleaned = options.map((o) => o.trim());
      const { request } = await publicClient.simulateContract({
        address: POLLS_ADDRESS,
        abi: pollsAbi,
        functionName: "createPoll",
        args: [question.trim(), cleaned, endTime],
        account: walletClient.account,
      });
      const hash = await walletClient.writeContract(request);
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      const created = receipt.logs
        .map((l) => {
          try {
            return decodeEventLog({ abi: pollsAbi, data: l.data, topics: l.topics });
          } catch {
            return null;
          }
        })
        .find((ev) => ev?.eventName === "PollCreated");
      const id = created && "id" in created.args ? (created.args as { id: bigint }).id : null;
      navigate(id ? `/polls/${id}` : "/polls");
    } catch (err) {
      setError(refusalMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Create a poll</h1>
      <form className="card" onSubmit={(e) => void submit(e)}>
        <label htmlFor="q">Question (up to 200 bytes)</label>
        <input id="q" value={question} maxLength={200} onChange={(e) => setQuestion(e.target.value)} required />
        {options.map((o, i) => (
          <div key={i}>
            <label htmlFor={`o${i}`}>Option {i + 1} (up to 60 bytes)</label>
            <input
              id={`o${i}`}
              value={o}
              maxLength={60}
              required
              onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))}
            />
          </div>
        ))}
        <div className="row" style={{ marginTop: 8 }}>
          <button type="button" className="secondary" disabled={options.length >= 8} onClick={() => setOptions([...options, ""])}>
            Add option
          </button>
          <button
            type="button"
            className="secondary"
            disabled={options.length <= 2}
            onClick={() => setOptions(options.slice(0, -1))}
          >
            Remove last option
          </button>
        </div>
        <label htmlFor="d">Open for</label>
        <select id="d" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
          {DURATIONS.map((d) => (
            <option key={d.seconds} value={d.seconds}>
              {d.label}
            </option>
          ))}
        </select>
        <p>
          <button type="submit" disabled={busy}>
            Create with QoreX
          </button>
        </p>
        <p className="muted">The stake snapshot is the block your poll is created in. You can create up to 5 polls a day.</p>
      </form>
      {error && <Notice kind="error">{error}</Notice>}
    </section>
  );
}
