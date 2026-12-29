import React, { useState } from "react";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import api from "../../configs/api";
import { logout } from "../../app/features/authSlice";
import { withdrawAiConsent } from "../../utils/aiConsent";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { buttonClass } from "../AuthShell";
import Field from "../Field";

const plain = "underline underline-offset-4 font-semibold";

const YourData = () => {
  const dispatch = useDispatch();
  const [password, setPassword] = useState("");

  const download = async () => {
    try {
      const { data } = await api.get("/api/users/export");
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      Object.assign(document.createElement("a"), { href: url, download: "my-resume-data.json" }).click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (e) => {
    e.preventDefault();
    if (!window.confirm("Delete your account and every resume? This cannot be undone.")) return;
    try {
      const { data } = await api.delete("/api/users/account", { data: { password } });
      withdrawAiConsent();
      dispatch(logout());
      toast.success(data.message);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <>
      <section className="border-t border-ink/20 pt-6 mt-8">
        <h2 className="font-display text-2xl font-semibold">Your data</h2>
        <p className="text-sm mt-2 mb-3">Kept until you delete it. Download a copy as a JSON file at any time.</p>
        <button type="button" className={plain} onClick={download}>Download my data</button>
        <p className="text-sm mt-5 mb-2">AI features ask once before sending text to the AI provider.</p>
        <button type="button" className={plain} onClick={() => { withdrawAiConsent(); toast.success("You will be asked again."); }}>
          Withdraw my AI consent
        </button>
      </section>
      <form className="border-t border-ink/20 pt-6 mt-8" onSubmit={remove}>
        <h2 className="font-display text-2xl font-semibold text-pen-dark">Delete account</h2>
        <p className="text-sm mt-2">Removes your account, resumes and uploaded photos. This cannot be undone.</p>
        <Field label="Password to confirm deletion" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit" className={buttonClass}>Delete my account</button>
      </form>
    </>
  );
};

export default YourData;
