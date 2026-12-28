import React from "react";
import { PencilIcon, TrashIcon } from "lucide-react";

const action = "p-2 text-ink/70 hover:text-pen-dark focus-visible:outline-3 focus-visible:outline-ink";

// Resumes as ruled lines on a page. Actions are always visible, so touch screens can use them.
const ResumeRows = ({ resumes, onOpen, onRename, onDelete }) => (
  <ul className="border-b border-ink/15">
    {resumes.map((resume) => (
      <li key={resume._id} className="flex items-center gap-2 border-t border-ink/15">
        <button type="button" onClick={() => onOpen(resume)} className="flex-1 min-w-0 text-left py-4 group focus-visible:outline-3 focus-visible:outline-ink">
          <span className="block font-display text-xl font-semibold truncate group-hover:underline decoration-pen decoration-2 underline-offset-4">
            {resume.title}
          </span>
          <span className="block font-mono text-xs text-ink/60">
            Edited {new Date(resume.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
          </span>
        </button>
        <button type="button" onClick={() => onRename(resume)} aria-label={`Rename ${resume.title}`} className={action}>
          <PencilIcon size={18} />
        </button>
        <button type="button" onClick={() => onDelete(resume._id)} aria-label={`Delete ${resume.title}`} className={action}>
          <TrashIcon size={18} />
        </button>
      </li>
    ))}
  </ul>
);

export default ResumeRows;
