// Length and obvious guesses matter more than required symbols, so there are no symbol rules.
const COMMON = new Set([
  "1234567890", "0123456789", "qwertyuiop", "password123", "password1234",
  "iloveyou123", "welcome123", "admin12345", "qwerty12345", "abcdefghij",
]);

export const passwordProblem = (password, { name = "", email = "" } = {}) => {
  const lower = password.toLowerCase();
  if (password.length < 10) return "Password must be at least 10 characters";
  if (Buffer.byteLength(password) > 72) return "Password is too long (72 bytes at most)"; // bcrypt ignores the rest
  if (COMMON.has(lower) || new Set(lower).size < 4) return "That password is too easy to guess";
  const personal = [email.split("@")[0], ...name.split(/\s+/)].filter((part) => part.length >= 4);
  if (personal.some((part) => lower.includes(part.toLowerCase()))) return "Password must not contain your name or email";
  return null;
};
