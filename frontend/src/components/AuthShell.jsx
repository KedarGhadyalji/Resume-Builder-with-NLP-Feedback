import React from "react";
import SiteLayout from "./site/SiteLayout";

export const buttonClass =
  "mt-6 w-full min-h-14 border-2 border-ink bg-sun text-ink font-bold hover:brightness-95 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-60";

export const paperLink =
  "text-pen-dark font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-ink";

// Shows what the app does beside the form. Hidden on phones, where the form comes first.
const MarkedLine = () => (
  <div className="hidden lg:block mt-12">
    <p className="bg-paper text-ink text-xl p-8 shadow-sheet">
      <span className="underline decoration-wavy decoration-pen underline-offset-6">Responsible for</span> the checkout
      service
    </p>
    <p className="pin bg-pen-light p-6 mt-2 ml-12 max-w-md -rotate-2">
      “Responsible for” describes a duty, not what you actually did or achieved. Consider: Led, Managed, Owned.
    </p>
  </div>
);

// Cutting mat: a statement on the mat, the form on a straight white sheet.
const AuthShell = ({ headline, lead, title, aside = <MarkedLine />, onSubmit, children }) => (
  <SiteLayout>
    <div className="mat grid lg:grid-cols-2 gap-10 lg:gap-16 p-4 sm:p-12 lg:p-16 items-start">
      <div>
        <h1 className="font-display text-4xl sm:text-6xl leading-tight">{headline}</h1>
        <p className="mt-6 text-xl max-w-prose">{lead}</p>
        {aside}
      </div>
      <form onSubmit={onSubmit} className="bg-paper text-ink text-base p-6 sm:p-10 shadow-sheet">
        <h2 className="font-display text-3xl">{title}</h2>
        {children}
      </form>
    </div>
  </SiteLayout>
);

export default AuthShell;
