import request from "supertest";
import bcrypt from "bcrypt";
import { jest } from "@jest/globals";
import { authHeader, USER_ID } from "./helpers.js";

// Limiters are off by default in tests; this file needs the account limit.
process.env.RATE_LIMIT_ENABLED = "true";
process.env.RATE_LIMIT_RECOVERY_MAX = "100";
const { default: app } = await import("../app.js");
const { default: User } = await import("../models/user.js");
const { default: Session } = await import("../models/Session.js");
const { passwordProblem } = await import("../utils/passwordPolicy.js");

test.each([
  ["short", "abc123xy"],
  ["common", "Password123"],
  ["repeated", "aaaaaaaaaaaa"],
  ["contains the name", "priya-2026-ok"],
  ["over 72 bytes", "é".repeat(40) + "abcd"],
])("password rules refuse: %s", (_label, password) => {
  expect(passwordProblem(password, { name: "Priya Shah", email: "ps@b.co" })).toBeTruthy();
});

test("sign-up stores hashed answers", async () => {
  jest.spyOn(User, "findOne").mockResolvedValue(null);
  const create = jest.spyOn(User, "create").mockImplementation(async (doc) => ({ _id: USER_ID, ...doc }));
  const securityQuestions = [
    { questionId: "first-pet", answer: "Bruno" },
    { questionId: "first-school", answer: "St Mary" },
  ];
  await request(app).post("/api/users/register").send({ name: "Ann", email: "a@b.co", password: "long-enough-pw", securityQuestions });
  expect(create.mock.calls[0][0].securityQuestions.map((q) => q.questionId)).toEqual(["first-pet", "first-school"]);
  expect(JSON.stringify(create.mock.calls[0][0])).not.toContain("Bruno");
});

test("one account is throttled after 10 failed sign-ins, whatever the network", async () => {
  jest.spyOn(User, "findOne").mockResolvedValue(null);
  app.set("trust proxy", true);
  const login = (email, i) =>
    request(app).post("/api/users/login").set("X-Forwarded-For", `10.0.0.${i}`).send({ email, password: "wrong" });
  for (let i = 0; i < 10; i++) expect((await login("target@b.co", i)).status).toBe(401);
  expect((await login("TARGET@b.co", 50)).status).toBe(429);
  expect((await login("other@b.co", 51)).status).toBe(401);
});

describe("changing the password", () => {
  const change = (currentPassword, newPassword) =>
    request(app).put("/api/users/password").set(authHeader()).send({ currentPassword, newPassword });
  beforeEach(async () => {
    const password = await bcrypt.hash("current-password", 4);
    jest.spyOn(User, "findById").mockResolvedValue(new User({ _id: USER_ID, name: "Ann", email: "a@b.co", password }));
    jest.spyOn(User, "updateOne").mockResolvedValue({});
  });

  test("needs the current password", async () => {
    expect((await change("wrong-password", "a-brand-new-one")).status).toBe(401);
    expect(User.updateOne).not.toHaveBeenCalled();
  });

  test("ends other sessions and starts a new one here", async () => {
    const res = await change("current-password", "a-brand-new-one");
    expect(res.status).toBe(200);
    expect(res.body.refreshToken).toBeTruthy();
    expect(Session.deleteMany).toHaveBeenCalledWith({ userId: expect.anything() });
  });
});
