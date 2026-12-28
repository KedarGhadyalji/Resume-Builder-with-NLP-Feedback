import React from "react";
import SiteLayout from "./SiteLayout";

// A sheet of paper on the desk, for plain text pages.
const TextPage = ({ title, updated, sections }) => (
  <SiteLayout>
    <article className="bg-paper text-ink max-w-3xl mx-auto mb-16 p-6 sm:p-12 shadow-2xl">
      <h1 className="font-display text-4xl font-semibold">{title}</h1>
      {updated && <p className="font-mono text-xs mt-2 opacity-70">Last updated {updated}</p>}
      {sections.map(([heading, body]) => (
        <section key={heading} className="mt-8 border-t border-ink/15 pt-5">
          <h2 className="font-display text-xl font-semibold">{heading}</h2>
          <div className="mt-2 space-y-2 [&_a]:underline [&_a]:text-pen-dark">{body}</div>
        </section>
      ))}
    </article>
  </SiteLayout>
);

export default TextPage;
