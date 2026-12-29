import { z } from "zod";
import { passwordProblem } from "../utils/passwordPolicy.js";
import { QUESTIONS } from "../utils/securityQuestions.js";

// ponytail: email is trimmed but not lower-cased; lower-casing would lock out existing
// mixed-case accounts. Normalise together with a data migration.
const email = z.string().trim().max(254).pipe(z.email());

const questionId = z.enum(QUESTIONS.map((q) => q.id));
const answer = z.string().trim().min(2, "Answers need at least 2 characters").max(60);
const securityQuestions = z
  .array(z.object({ questionId, answer }))
  .length(2, "Choose two security questions")
  .refine((a) => a[0]?.questionId !== a[1]?.questionId, "Choose two different questions");
// Applies the password rules to one field of an object schema.
const strong = (field) => (body, ctx) => {
  const problem = passwordProblem(body[field], body);
  if (problem) ctx.addIssue({ code: "custom", path: [field], message: problem });
};
const password = z.string().max(72);

export const setQuestionsBody = z.object({ password: z.string().min(1).max(72), securityQuestions });
export const forgotBody = z.object({ email });
export const verifyBody = z.object({ email, answers: z.array(z.object({ questionId, answer })).length(2) });
export const resetBody = z.object({ resetToken: z.string().length(64), password }).superRefine(strong("password"));
export const changePasswordBody = z
  .object({ currentPassword: z.string().min(1).max(72), newPassword: password })
  .superRefine(strong("newPassword"));

export const registerBody = z.object({
  name: z.string().trim().min(1).max(100),
  email,
  password,
  securityQuestions,
}).superRefine(strong("password"));

// Login only checks shape; password rules apply at registration so old accounts still work.
export const deleteAccountBody = z.object({ password: z.string().min(1).max(72) });
export const refreshBody = z.object({ refreshToken: z.string().min(20).max(200) });

export const loginBody = z.object({
  email,
  password: z.string().min(1).max(72),
});

// Pagination (used from phase 3).
export const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});
