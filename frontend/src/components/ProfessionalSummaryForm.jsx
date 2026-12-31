import { Sparkles } from "lucide-react";
import React from "react";
import QuickCheck from "./QuickCheck";

const ProfessionalSummaryForm = ({ data, onChange }) => {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-800 tracking-tight">
            Professional Summary
          </h3>
          <p className="text-xs text-slate-500">
            Pitch your career in a few powerful sentences
          </p>
        </div>

      </div>

      <div className="relative group">
        <textarea
          value={data || ""}
          onChange={(e) => onChange(e.target.value)}
          rows={8}
          className="w-full p-5 text-sm bg-slate-50/50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all resize-none placeholder:text-slate-300 leading-relaxed text-slate-700"
          placeholder="Write a compelling professional summary that highlights your key strengths and career objectives..."
        />

        {/* Subtle decorative glow for focus */}
        <div className="absolute top-0 right-0 p-3 opacity-20 pointer-events-none group-focus-within:opacity-100 transition-opacity">
          <Sparkles className="size-4 text-indigo-400" />
        </div>
      </div>

      <QuickCheck text={data || ""} sections={{ summary: data || "" }} />

      <div className="bg-indigo-50/30 border border-indigo-100/50 rounded-2xl p-4">
        <p className="text-[11px] text-indigo-600/80 font-medium text-center leading-relaxed">
          <span className="font-bold uppercase mr-1">Pro Tip:</span>
          Keep it concise (3-4 sentences) and focus on your most relevant
          achievements and high-impact skills.
        </p>
      </div>
    </div>
  );
};

export default ProfessionalSummaryForm;
