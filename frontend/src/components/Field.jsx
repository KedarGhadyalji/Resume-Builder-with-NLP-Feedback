import React, { useId } from "react";

export const inputClass =
  "w-full h-12 rounded-xl bg-slate-50 border border-slate-200 px-4 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10";

const Field = ({ label, hint, ...props }) => {
  const id = useId();
  return (
    <div className="mt-4 text-left">
      <label htmlFor={id} className="block text-xs font-semibold text-slate-600 mb-1">
        {label}
      </label>
      <input id={id} className={inputClass} required {...props} />
      {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
    </div>
  );
};

export default Field;
