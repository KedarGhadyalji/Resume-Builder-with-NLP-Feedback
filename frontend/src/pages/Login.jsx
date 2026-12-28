import React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import api from "../configs/api";
import { login } from "../app/features/authSlice";
import AuthShell, { buttonClass, paperLink } from "../components/AuthShell";
import Field from "../components/Field";
import SecurityQuestions from "../components/SecurityQuestions";
import { emptyQuestions } from "../utils/emptyQuestions";
import { getErrorMessage } from "../utils/getErrorMessage";
import { saveTokens } from "../utils/session";

const COPY = {
  login: {
    headline: "Pick up where you left off.",
    lead: "Your resumes and their feedback are saved in your account.",
    title: "Sign in",
  },
  register: {
    headline: "Start with a clean page.",
    lead: "Create an account to save your drafts and check them line by line.",
    title: "Create account",
  },
};

const Login = () => {
  const dispatch = useDispatch();
  // The address decides which form shows, so links to either one always work.
  const [params, setParams] = useSearchParams();
  const state = params.get("state") === "register" ? "register" : "login";
  const registering = state === "register";

  const [formData, setFormData] = React.useState({ name: "", email: "", password: "" });
  const [securityQuestions, setSecurityQuestions] = React.useState(emptyQuestions);
  const [busy, setBusy] = React.useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { name, email, password } = formData;
      const body = registering ? { name, email, password, securityQuestions } : { email, password };
      const { data } = await api.post(`/api/users/${state}`, body);
      saveTokens(data);
      dispatch(login(data));
      toast.success(data.message);
    } catch (error) {
      toast.error(getErrorMessage(error));
      setBusy(false);
    }
  };

  const field = (name) => ({
    name,
    value: formData[name],
    onChange: (e) => setFormData((previous) => ({ ...previous, [name]: e.target.value })),
  });

  return (
    <AuthShell {...COPY[state]} onSubmit={handleSubmit}>
      {registering && <Field label="Full name" autoComplete="name" {...field("name")} />}
      <Field label="Email" type="email" autoComplete="email" {...field("email")} />
      <Field
        label="Password"
        type="password"
        autoComplete={registering ? "new-password" : "current-password"}
        minLength={registering ? 10 : undefined}
        hint={registering ? "At least 10 characters, without your name or email." : undefined}
        {...field("password")}
      />

      {registering ? (
        <>
          <p className="mt-6 text-sm">Two security questions let you reset a forgotten password.</p>
          <SecurityQuestions value={securityQuestions} onChange={setSecurityQuestions} />
          <p className="mt-4 text-xs">
            By creating an account you accept the <Link to="/terms" className={paperLink}>Terms</Link> and{" "}
            <Link to="/privacy" className={paperLink}>Privacy</Link> page.
          </p>
        </>
      ) : (
        <p className="mt-4 text-sm">
          <Link to="/forgot-password" className={paperLink}>Forgot password?</Link>
        </p>
      )}

      <button type="submit" className={buttonClass} disabled={busy}>
        {busy ? "Please wait…" : COPY[state].title}
      </button>

      <p className="mt-5 text-sm">
        {registering ? "Already have an account?" : "No account yet?"}{" "}
        <button type="button" className={paperLink} onClick={() => setParams({ state: registering ? "login" : "register" })}>
          {registering ? "Sign in" : "Create one"}
        </button>
      </p>
    </AuthShell>
  );
};

export default Login;
