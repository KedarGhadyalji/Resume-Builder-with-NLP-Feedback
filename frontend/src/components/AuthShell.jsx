import React from "react";
import SiteLayout from "./site/SiteLayout";

export const buttonClass =
  "mt-6 w-full h-12 rounded-sm text-white font-semibold bg-pen hover:bg-pen-dark focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-60";

export const paperLink =
  "text-pen-dark font-semibold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-ink";

// Editor's desk: a large statement on the desk, the form on a sheet of paper.
const AuthShell = ({ headline, lead, title, onSubmit, children }) => (
  <SiteLayout>
    <div className="grid lg:grid-cols-[7fr_5fr] gap-8 lg:gap-16 items-start pt-6 pb-20">
      <div>
        <h1 className="font-display text-4xl sm:text-7xl font-semibold leading-tight">{headline}</h1>
        <p className="mt-6 text-lg max-w-prose opacity-85">{lead}</p>
      </div>
      <form onSubmit={onSubmit} className="bg-paper text-ink p-6 sm:p-8 shadow-2xl">
        <h2 className="font-display text-2xl font-semibold">{title}</h2>
        {children}
      </form>
    </div>
  </SiteLayout>
);

export default AuthShell;
