// Checks sign-up, password reset and password change against a running backend.
// Creates one throwaway account and deletes it at the end. Run with: npm run check:reset (keep `npm run dev` running).
const API = `${process.env.API_URL || "http://localhost:3000"}/api/users`;
const email = `reset-test-${Date.now()}@example.com`;
const securityQuestions = [
  { questionId: "first-pet", answer: "Bruno" },
  { questionId: "first-school", answer: "St Mary" },
];

const call = async (path, body, token, method = body ? "POST" : "GET") => {
  const res = await fetch(`${API}/${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
};

const check = (label, ok, response) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (ok) return;
  console.log(`      status ${response.status}: ${JSON.stringify(response.data.error ?? response.data.questions)}`);
  process.exit(1);
};

try {
  const signUp = await call("register", { name: "Test", email, password: "first-Passw0rd-x", securityQuestions });
  check("sign-up", signUp.status === 201, signUp);

  const asked = await call("forgot-password/questions", { email });
  check("sign-up saved the chosen questions", asked.data.questions?.map((q) => q.id).join() === "first-pet,first-school", asked);

  const verified = await call("forgot-password/verify", { email, answers: securityQuestions });
  check("answers accepted", verified.status === 200, verified);

  const reset = await call("forgot-password/reset", { resetToken: verified.data.resetToken, password: "second-Passw0rd-x" });
  check("password reset", reset.status === 200, reset);

  const old = await call("data", undefined, signUp.data.token);
  check("old session ended", old.status === 401, old);

  const login = await call("login", { email, password: "second-Passw0rd-x" });
  check("sign-in with the new password", login.status === 200, login);

  const changed = await call("password", { currentPassword: "second-Passw0rd-x", newPassword: "third-Passw0rd-x" }, login.data.token, "PUT");
  check("password change", changed.status === 200, changed);

  const renewed = await call("refresh", { refreshToken: changed.data.refreshToken });
  check("refresh token exchanged for new tokens", renewed.status === 200, renewed);

  await call("logout", {}, renewed.data.token);
  const after = await call("data", undefined, renewed.data.token);
  check("logout ends the session", after.status === 401, after);

  const again = await call("login", { email, password: "third-Passw0rd-x" });
  const exported = await call("export", undefined, again.data.token);
  check("data export", exported.data.account?.email === email, exported);

  const removed = await call("account", { password: "third-Passw0rd-x" }, again.data.token, "DELETE");
  check("throwaway account deleted", removed.status === 200, removed);

  console.log("\nAll checks passed.");
} catch (error) {
  console.log(`FAIL  cannot reach ${API} (${error.cause?.code ?? error.message}). Is the backend running?`);
  process.exit(1);
}
