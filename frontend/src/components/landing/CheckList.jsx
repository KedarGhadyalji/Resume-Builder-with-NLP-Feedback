import React from "react";

const CHECKS = [
  ["Weak verbs", "Openers such as “responsible for” or “helped”, with alternatives to consider."],
  ["Passive voice", "Lines that hide who did the work."],
  ["Missing results", "Bullets with no measurable outcome. It asks questions; it never invents numbers."],
  ["Length and clarity", "Too short, too long, several sentences, long chains of clauses."],
  ["Keywords", "Terms from a pasted job posting that your resume does or does not contain."],
];

const CheckList = () => (
  <section id="checks" className="grid lg:grid-cols-[5fr_7fr] gap-10 lg:gap-16 py-20 border-t border-paper/15">
    <div>
      <h2 className="font-display text-4xl font-semibold">Inside the builder</h2>
      <p className="mt-4 max-w-prose opacity-85">
        Build with six templates and a live preview. The Feedback tab checks the current draft, including a job
        posting you paste in, and explains each finding in plain language. The checks are rules, so they have
        limits: treat them as a second reader, not a verdict.
      </p>
    </div>
    <dl>
      {CHECKS.map(([term, text]) => (
        <div key={term} className="grid sm:grid-cols-[12rem_1fr] gap-1 sm:gap-6 py-5 border-t border-paper/15">
          <dt className="font-display text-xl font-semibold">{term}</dt>
          <dd className="opacity-85">{text}</dd>
        </div>
      ))}
    </dl>
  </section>
);

export default CheckList;
