import { useState, type FormEvent } from "react";

import { useNative } from "../../app/Layout";
import { MAX_SUMMARY_BYTES, MAX_TITLE_BYTES } from "../../chain/govMessages";
import { Notice } from "../../ui/Notice";
import { refusalMessage } from "../../ui/refusals";
import { submitTextProposal } from "./submitTextProposal";

export function ProposePage() {
  const { address, connect } = useNative();
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const proposer = address ?? (await connect());
      if (!proposer) return;
      const hash = await submitTextProposal(proposer, title, summary);
      setResult({ kind: "success", text: `Proposal submitted (transaction ${hash}). It appears in the list shortly.` });
    } catch (err) {
      setResult({ kind: "error", text: err instanceof Error && /title|summary/.test(err.message) ? err.message : refusalMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Submit a text proposal</h1>
      <p className="muted">
        A text proposal changes nothing on chain by itself; it records the network's opinion. It needs a 10 QOR deposit and
        votes for 4 hours on the testnet.
      </p>
      <form className="card" onSubmit={(e) => void submit(e)}>
        <label htmlFor="title">Title (up to {MAX_TITLE_BYTES} bytes)</label>
        <input id="title" value={title} maxLength={MAX_TITLE_BYTES} onChange={(e) => setTitle(e.target.value)} required />
        <label htmlFor="summary">Summary (up to {MAX_SUMMARY_BYTES} bytes)</label>
        <textarea
          id="summary"
          rows={6}
          value={summary}
          maxLength={MAX_SUMMARY_BYTES}
          onChange={(e) => setSummary(e.target.value)}
          required
        />
        <p>
          <button type="submit" disabled={busy}>
            Submit with QoreX
          </button>
        </p>
      </form>
      {result && <Notice kind={result.kind}>{result.text}</Notice>}
    </section>
  );
}
