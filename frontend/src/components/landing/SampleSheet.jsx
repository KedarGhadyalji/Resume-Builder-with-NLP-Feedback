import React from "react";

// These notes are what the analyzer returns for these three lines (first sentence of each finding).
const ROWS = [
  {
    text: ["Responsible for", " the checkout service"],
    notes: [
      ["Weak verb.", "“Responsible for” describes a duty, not what you actually did or achieved. Consider: Led, Managed, Owned."],
      ["Missing result.", "No measurable result or outcome stated."],
      ["Too short.", "Only 5 words."],
    ],
  },
  {
    text: ["Worked on", " a dashboard used by 40 analysts"],
    notes: [["Weak verb.", "“Worked on” does not say what your part was. Consider: Built, Designed, Implemented."]],
  },
  { text: ["", "Reduced page load time by 35% by lazy-loading images"], notes: [] },
];

const SampleSheet = () => (
  <div id="sample" className="bg-paper text-ink p-5 sm:p-10 shadow-2xl lg:-rotate-1">
    <h2 className="font-display text-2xl font-semibold">Sample resume</h2>
    <p className="font-mono text-xs opacity-70 mb-6">Backend developer · Acme (sample)</p>
    {ROWS.map(({ text: [marked, rest], notes }) => (
      <div key={rest} className="grid sm:grid-cols-[3fr_2fr] gap-3 sm:gap-7 py-4 border-t border-ink/15">
        <p className="font-display text-lg">
          {marked && <span className="underline decoration-wavy decoration-pen underline-offset-4">{marked}</span>}
          {rest}
        </p>
        {notes.length ? (
          <ul className="font-mono text-xs space-y-2 border-l-2 border-pen pl-3 text-pen-dark">
            {notes.map(([label, message]) => (
              <li key={label}>
                <b className="text-ink">{label}</b> {message}
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-mono text-xs border-l-2 border-emerald-800 pl-3 text-emerald-800">
            <b className="text-ink">No findings.</b>
          </p>
        )}
      </div>
    ))}
  </div>
);

export default SampleSheet;
