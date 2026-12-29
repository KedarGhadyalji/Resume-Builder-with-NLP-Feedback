// One JSON line per security event. Never pass passwords, answers, tokens or emails.
export const securityLog = (event, userId, details) => {
  if (process.env.NODE_ENV === "test") return;
  console.info(JSON.stringify({ type: "security", event, userId: userId && String(userId), at: new Date().toISOString(), ...details }));
};
