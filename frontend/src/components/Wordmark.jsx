import React from "react";

// Editor's desk mark: a proofreader's insertion caret. Text takes the surrounding colour.
const Wordmark = () => (
  <span className="flex items-center gap-2">
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path d="M4 20 L12 4 L20 20" fill="none" stroke="var(--color-pen)" strokeWidth="2.8" />
    </svg>
    <span className="flex flex-col leading-tight">
      <span className="font-display text-lg font-semibold">Resume Builder</span>
      <span className="font-mono text-[11px] opacity-70">with NLP Feedback</span>
    </span>
  </span>
);

export default Wordmark;
