import React, { useState } from "react";
import { ListChecks, Loader2 } from "lucide-react";
import api from "../configs/api";
import { getErrorMessage } from "../utils/getErrorMessage";
import { useFeatures } from "../hooks/useFeatures";
import { Finding } from "./ResumeFeedback";

// Checks one piece of text with the NLP analyzer and lists the findings under it.
// `sections` is the part of the resume to send; results are hidden once the text changes.
const QuickCheck = ({ text = "", sections }) => {
  const features = useFeatures();
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState(null);
  const off = features.analyzer?.enabled === false;

  const run = async () => {
    setLoading(true);
    try {
      const { data } = await api.post("/api/analysis", { sections });
      const { summary_review, bullets } = data.analysis;
      const groups = sections.summary
        ? [{ text: "", findings: summary_review?.findings || [] }]
        : bullets;
      setChecked({ text, groups });
    } catch (error) {
      setChecked({ text, error: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  const result = checked?.text === text ? checked : null;

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={run}
        disabled={loading || off || !text.trim()}
        className="flex items-center gap-2 px-3 py-2 text-xs font-bold bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-600 hover:text-white transition disabled:opacity-40"
      >
        {loading ? <Loader2 className="size-3.5 animate-spin" /> : <ListChecks className="size-3.5" />}
        {loading ? "Checking..." : "Check wording"}
      </button>
      {off && <p className="text-xs text-slate-500">Resume feedback is not set up on this server.</p>}
      <div aria-live="polite" className="space-y-3">
        {result?.error && <p className="text-sm text-rose-700">{result.error}</p>}
        {result?.groups?.every((g) => !g.findings.length) && (
          <p className="text-sm text-emerald-700">No findings.</p>
        )}
        {result?.groups
          ?.filter((g) => g.findings.length)
          .map((g, i) => (
            <div key={i} className="space-y-2">
              {g.text && <p className="text-sm text-slate-800">{g.text}</p>}
              <ul className="space-y-2">
                {g.findings.map((f, j) => (
                  <Finding key={j} f={f} />
                ))}
              </ul>
            </div>
          ))}
      </div>
    </div>
  );
};

export default QuickCheck;
