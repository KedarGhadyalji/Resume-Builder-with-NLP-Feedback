import React, { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../configs/api";
import AuthShell, { buttonClass, paperLink } from "../components/AuthShell";
import Field from "../components/Field";
import { getErrorMessage } from "../utils/getErrorMessage";

const TEXT = {
  email: "Enter the email you signed up with.",
  answers: "Answer your security questions. Capitals and extra spaces don't matter.",
  password: "Choose a new password. You have 10 minutes.",
  done: "Your password is changed and other sessions are signed out.",
};

const STEPS = [["email", "Enter your email"], ["answers", "Answer your questions"], ["password", "Choose a new password"]];

// The reset token stays in memory only, never in the URL or storage.
const ForgotPassword = () => {
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState(["", ""]);
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const post = async (path, body) => (await api.post(`/api/users/forgot-password/${path}`, body)).data;

  const actions = {
    email: async () => {
      setQuestions((await post("questions", { email })).questions);
      setAnswers(["", ""]);
      setStep("answers");
    },
    answers: async () => {
      const given = questions.map((q, i) => ({ questionId: q.id, answer: answers[i] }));
      setResetToken((await post("verify", { email, answers: given })).resetToken);
      setStep("password");
    },
    password: async () => {
      await post("reset", { resetToken, password });
      setStep("done");
    },
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await actions[step]();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      headline="Get back to your draft."
      lead="Two security questions, then a new password."
      title="Reset your password"
      aside={
        <ol className="mt-10 bg-paper text-ink p-8 shadow-sheet divide-y-2 divide-ink/10">
          {STEPS.map(([id, label], i) => (
            <li key={id} aria-current={id === step ? "step" : undefined} className={`py-4 ${id === step ? "font-bold" : ""}`}>
              {i + 1}. {label}
            </li>
          ))}
        </ol>
      }
      onSubmit={submit}
    >
      <p className="mt-2 text-sm">{TEXT[step]}</p>
      {step === "email" && (
        <Field key="email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      )}
      {step === "answers" &&
        questions.map((q, i) => (
          <Field
            key={q.id}
            label={q.text}
            value={answers[i]}
            onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))}
            minLength={2}
            autoComplete="off"
          />
        ))}
      {step === "password" && (
        <Field
          key="password"
          label="New password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={10}
          autoComplete="new-password"
          hint="At least 10 characters, without your name or email."
        />
      )}
      {step !== "done" && (
        <button type="submit" className={buttonClass} disabled={busy}>
          {busy ? "Please wait…" : "Continue"}
        </button>
      )}
      {(step === "answers" || step === "password") && (
        <button type="button" className="mt-4 text-sm underline underline-offset-4" onClick={() => setStep("email")}>
          Start over
        </button>
      )}
      <p className="mt-6 text-sm">
        <Link to="/app?state=login" className={paperLink}>
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
};

export default ForgotPassword;
