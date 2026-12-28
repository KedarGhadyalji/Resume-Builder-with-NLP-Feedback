import React from "react";

export const buttonClass =
  "mt-6 w-full h-12 rounded-xl text-white font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60";

const AuthShell = ({ title, text, onSubmit, children }) => (
  <div className="flex items-center justify-center min-h-screen bg-slate-50 px-4 py-8">
    <form onSubmit={onSubmit} className="sm:w-[400px] w-full text-center bg-white border border-slate-100 rounded-3xl px-8 py-10 shadow-lg">
      <h1 className="text-slate-900 text-2xl font-bold">{title}</h1>
      <p className="text-slate-500 text-sm mt-2">{text}</p>
      {children}
    </form>
  </div>
);

export default AuthShell;
