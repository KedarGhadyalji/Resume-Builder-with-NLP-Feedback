import React, { useId } from "react";

export const inputClass =
  "w-full h-12 rounded-sm bg-white border border-ink/30 px-3 text-base text-ink focus:outline-3 focus:outline-offset-1 focus:outline-ink";

const Field = ({ label, hint, ...props }) => {
  const id = useId();
  return (
    <div className="mt-4 text-left">
      <label htmlFor={id} className="block text-sm font-semibold text-ink mb-1">
        {label}
      </label>
      <input id={id} className={inputClass} required {...props} />
      {hint && <p className="text-xs text-ink/70 mt-1">{hint}</p>}
    </div>
  );
};

export default Field;
