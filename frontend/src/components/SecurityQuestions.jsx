import React, { useEffect, useState } from "react";
import api from "../configs/api";
import Field, { inputClass } from "./Field";

const SecurityQuestions = ({ value, onChange }) => {
  const [questions, setQuestions] = useState([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api
      .get("/api/users/security-questions")
      .then(({ data }) => setQuestions(data.questions))
      .catch(() => setFailed(true));
  }, []);

  const update = (index, patch) => onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  if (failed) return <p role="alert" className="mt-4 text-sm text-red-600">Could not load the questions. Reload the page.</p>;

  return value.map((item, index) => (
    <div key={index} className="mt-4 text-left">
      <select
        aria-label={`Security question ${index + 1}`}
        className={inputClass}
        value={item.questionId}
        onChange={(e) => update(index, { questionId: e.target.value })}
        required
      >
        <option value="">Choose security question {index + 1}</option>
        {questions.map((q) => (
          // A question picked in one box cannot be picked in the other.
          <option key={q.id} value={q.id} disabled={value[1 - index].questionId === q.id}>
            {q.text}
          </option>
        ))}
      </select>
      <Field
        label={`Answer ${index + 1}`}
        value={item.answer}
        onChange={(e) => update(index, { answer: e.target.value })}
        minLength={2}
        maxLength={60}
        autoComplete="off"
      />
    </div>
  ));
};

export default SecurityQuestions;
