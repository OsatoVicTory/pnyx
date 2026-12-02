import { LoaderCircle, Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { decodeEventLog } from "viem";
import { usePublicClient, useWalletClient } from "wagmi";

import { POLLS_ADDRESS, pollsAbi } from "../../chain/generated/contracts";
import { Notice } from "../../ui/Notice";
import { refusalMessage } from "../../ui/refusals";
import { MAX_OPTION, MAX_QUESTION, bytes, pollFormProblem } from "./pollForm";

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
    const problem = pollFormProblem(question, options);
    if (problem) return setError(problem);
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

  const qBytes = bytes(question);
  return (
    <section className="page py-14 sm:py-20">
      <div className="mx-auto max-w-[720px]">
        <p className="eyebrow">New poll</p>
        <h1 className="mt-2 text-[2.25rem] leading-[1.1] tracking-editorial sm:text-[3rem]">Create a poll</h1>
        <p className="mt-5 text-[15px] leading-[1.7] text-muted">
          Who can vote: accounts with a post-quantum key registered in QoreX. Results: by stake at the block the poll is created in, and by number
          of accounts.
        </p>
        <form className="mt-10 grid gap-7" onSubmit={(e) => void submit(e)}>
          <div>
            <label htmlFor="q" className="field-label">
              Question
              <span className={`tnum font-normal ${qBytes > MAX_QUESTION ? "text-bad" : "text-muted"}`}>
                {qBytes} / {MAX_QUESTION} bytes
              </span>
            </label>
            <input id="q" className="field" value={question} maxLength={MAX_QUESTION} onChange={(e) => setQuestion(e.target.value)} required />
          </div>
          <fieldset>
            <legend className="field-label w-full">
              Options (2–8)<span className="font-normal text-muted">each up to {MAX_OPTION} bytes</span>
            </legend>
            <ol className="grid gap-2">
              {options.map((o, i) => (
                <li key={i} className="flex items-center gap-2">
                  <label htmlFor={`o${i}`} className="w-6 shrink-0 text-[13px] text-muted tnum">
                    <span className="sr-only">Option </span>
                    {i + 1}
                  </label>
                  <input
                    id={`o${i}`}
                    className="field"
                    value={o}
                    maxLength={MAX_OPTION}
                    required
                    onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))}
                  />
                  <button
                    type="button"
                    className="inline-flex size-11 shrink-0 items-center justify-center text-muted hover:text-ink disabled:opacity-30"
                    disabled={options.length <= 2}
                    aria-label={`Remove option ${i + 1}`}
                    onClick={() => setOptions(options.filter((_, j) => j !== i))}
                  >
                    <X aria-hidden className="size-4" />
                  </button>
                </li>
              ))}
            </ol>
            <button
              type="button"
              className="btn btn-small btn-outline mt-3"
              disabled={options.length >= 8}
              onClick={() => setOptions([...options, ""])}
            >
              <Plus aria-hidden className="size-4" /> Add option
            </button>
          </fieldset>
          <div>
            <label htmlFor="d" className="field-label">
              Open for
            </label>
            <select id="d" className="field sm:max-w-[240px]" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
              {DURATIONS.map((d) => (
                <option key={d.seconds} value={d.seconds}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-4 border-t border-hairline pt-7">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy && <LoaderCircle aria-hidden className="spin size-4" />}
              {busy ? "Waiting for you in QoreX…" : "Create with QoreX"}
            </button>
            <span className="text-[13px] text-muted">QoreX will show a call to the Polls contract. You can create up to 5 polls a day.</span>
          </div>
        </form>
        {error && (
          <div className="mt-6">
            <Notice kind="error">{error}</Notice>
          </div>
        )}
      </div>
    </section>
  );
}
