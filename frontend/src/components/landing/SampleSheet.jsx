import React from "react";

const Marked = ({ children }) => <span className="underline decoration-wavy decoration-pen underline-offset-6">{children}</span>;

// The note is what the analyzer returns for the first line (first sentence of the finding).
const SampleSheet = () => (
  <div>
    <div className="bg-paper text-ink p-6 sm:p-12 shadow-sheet lg:rotate-2">
      <h2 className="font-display text-3xl">Sample resume</h2>
      <p className="opacity-75">Backend developer · sample</p>
      <h3 className="font-bold mt-8 mb-2">Experience</h3>
      <ul className="list-disc pl-5 space-y-3">
        <li><Marked>Responsible for</Marked> the checkout service</li>
        <li><Marked>Worked on</Marked> a dashboard used by 40 analysts</li>
        <li>Reduced page load time by 35% by lazy-loading images</li>
      </ul>
      <h3 className="font-bold mt-8 mb-2">Skills</h3>
      <p>Python, Node.js, MongoDB</p>
    </div>
    <div className="pin bg-pen-light p-6 mt-2 lg:-mt-4 lg:-ml-12 max-w-md -rotate-2">
      <p>
        <b>Line 1.</b> “Responsible for” describes a duty, not what you actually did or achieved. Consider: Led,
        Managed, Owned.
      </p>
    </div>
  </div>
);

export default SampleSheet;
