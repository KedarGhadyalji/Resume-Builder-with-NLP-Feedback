import request from "supertest";
import { jest } from "@jest/globals";
import { authHeader, USER_ID } from "./helpers.js";

const { default: app } = await import("../app.js");
const { default: User } = await import("../models/user.js");
const { hashAnswers } = await import("../utils/securityQuestions.js");

const answers = [
  { questionId: "first-pet", answer: "Bruno" },
  { questionId: "first-school", answer: "St Mary" },
];
const stored = await hashAnswers(answers);
const query = (doc) => ({ select: jest.fn().mockResolvedValue(doc) });
const post = (path, body) => request(app).post(`/api/users/forgot-password/${path}`).send(body);

const verify = (doc, given = answers) => {
  jest.spyOn(User, "findOneAndUpdate").mockReturnValue(query(doc));
  return post("verify", { email: "a@b.co", answers: given });
};
const account = (recoveryAttempts = 1) => ({ _id: USER_ID, securityQuestions: stored, recoveryAttempts });

beforeEach(() => jest.spyOn(User, "updateOne").mockResolvedValue({}));

test("an unknown email gets two stable questions", async () => {
  jest.spyOn(User, "findOne").mockReturnValue(query(null));
  const first = await post("questions", { email: "nobody@b.co" });
  const second = await post("questions", { email: "nobody@b.co" });
  expect(first.status).toBe(200);
  expect(new Set(first.body.questions.map((q) => q.id)).size).toBe(2);
  expect(second.body).toEqual(first.body);
});

test("right answers, ignoring capitals and spaces, give a token stored only as a hash", async () => {
  const res = await verify(account(), [answers[1], { questionId: "first-pet", answer: "  BRUNO " }]);
  expect(res.status).toBe(200);
  expect(res.body.resetToken).toHaveLength(64);
  const { $set } = User.updateOne.mock.calls[0][1];
  expect($set.resetTokenHash).not.toBe(res.body.resetToken);
});

test("wrong answer, unknown account and locked account look the same", async () => {
  const wrong = await verify(account(), [answers[0], { questionId: "first-school", answer: "nope" }]);
  const unknownOrLocked = await verify(null);
  expect(wrong.status).toBe(400);
  expect(unknownOrLocked.body).toEqual(wrong.body);
});

test("the fifth wrong try locks the account", async () => {
  await verify(account(5), [answers[0], { questionId: "first-school", answer: "nope" }]);
  expect(User.updateOne.mock.calls[0][1].$set.recoveryLockedUntil.getTime()).toBeGreaterThan(Date.now());
});

test("a reset raises the token version; a used or expired token is refused", async () => {
  const update = jest.spyOn(User, "findOneAndUpdate").mockResolvedValueOnce({ _id: USER_ID }).mockResolvedValueOnce(null);
  const body = { resetToken: "a".repeat(64), password: "a-new-password" };
  expect((await post("reset", body)).status).toBe(200);
  expect(update.mock.calls[0][1].$inc).toEqual({ tokenVersion: 1 });
  expect((await post("reset", body)).body.error.code).toBe("RESET_TOKEN_INVALID");
});

test("a token from before a reset is refused", async () => {
  User.exists.mockResolvedValue(null);
  const res = await request(app).get("/api/users/data").set(authHeader());
  expect(res.status).toBe(401);
  expect(User.exists).toHaveBeenCalledWith({ _id: USER_ID, tokenVersion: { $in: [0, null] } });
});

test("setting questions needs the password and never stores plain answers", async () => {
  jest.spyOn(User, "findById").mockResolvedValue({ _id: USER_ID, comparePassword: async (p) => p === "right" });
  const put = (password) =>
    request(app).put("/api/users/security-questions").set(authHeader()).send({ password, securityQuestions: answers });
  expect((await put("wrong")).status).toBe(401);
  expect((await put("right")).status).toBe(200);
  expect(JSON.stringify(User.updateOne.mock.calls)).not.toContain("Bruno");
});

test("secrets are left out of the user sent to the client", () => {
  const json = new User({ name: "A", email: "a@b.co", password: "x", securityQuestions: stored }).toJSON();
  expect(json.securityQuestions).toBeUndefined();
  expect(json.tokenVersion).toBeUndefined();
});
