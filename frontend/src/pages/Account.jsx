import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import api from "../configs/api";
import { saveTokens } from "../utils/session";
import { login } from "../app/features/authSlice";
import { buttonClass } from "../components/AuthShell";
import Field from "../components/Field";
import YourData from "../components/account/YourData";
import SecurityQuestions from "../components/SecurityQuestions";
import { emptyQuestions } from "../utils/emptyQuestions";
import { getErrorMessage } from "../utils/getErrorMessage";

const card = "border-t border-ink/20 pt-6 mt-8";

const Account = () => {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [questions, setQuestions] = useState(emptyQuestions);
  const [password, setPassword] = useState("");

  const run = async (e, action) => {
    e.preventDefault();
    try {
      await action();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const changePassword = async () => {
    const { data } = await api.put("/api/users/password", passwords);
    // Older tokens stop working, so keep this device signed in with the new one.
    saveTokens(data);
    dispatch(login({ token: data.token, user }));
    setPasswords({ currentPassword: "", newPassword: "" });
    toast.success(data.message);
  };

  const saveQuestions = async () => {
    const { data } = await api.put("/api/users/security-questions", { password, securityQuestions: questions });
    setQuestions(emptyQuestions);
    setPassword("");
    toast.success(data.message);
  };

  const type = (key) => (e) => setPasswords({ ...passwords, [key]: e.target.value });

  return (
    <div className="max-w-md mx-auto px-4 py-8">
      <h1 className="font-display text-4xl font-semibold">Account</h1>

      <form className={card} onSubmit={(e) => run(e, changePassword)}>
        <h2 className="font-display text-2xl font-semibold">Change password</h2>
        <Field label="Current password" type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={type("currentPassword")} />
        <Field label="New password" type="password" autoComplete="new-password" minLength={10} value={passwords.newPassword} onChange={type("newPassword")} hint="At least 10 characters. Other devices are signed out." />
        <button type="submit" className={buttonClass}>Change password</button>
      </form>

      <form className={card} onSubmit={(e) => run(e, saveQuestions)}>
        <h2 className="font-display text-2xl font-semibold">Security questions</h2>
        <p className="text-sm text-slate-500 mt-1">Needed to reset a forgotten password. Saving replaces any earlier ones.</p>
        <SecurityQuestions value={questions} onChange={setQuestions} />
        <Field label="Current password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit" className={buttonClass}>Save questions</button>
      </form>

      <YourData />
    </div>
  );
};

export default Account;
