// Known weaknesses (docs/THREAT_MODEL.md). test.failing passes while the gap exists.
import request from "supertest";
import bcrypt from "bcrypt";
import { jest } from "@jest/globals";

const { default: app } = await import("../app.js");
const { default: User } = await import("../models/user.js");

test("S-03: there is a password recovery route", async () => {
  jest.spyOn(User, "findOne").mockReturnValue({ select: async () => null });
  const res = await request(app).post("/api/users/forgot-password/questions").send({ email: "a@b.co" });
  expect(res.status).toBe(200);
});

test.failing("S-04: an unknown email costs a password comparison too", async () => {
  jest.spyOn(User, "findOne").mockResolvedValue(null);
  const compare = jest.spyOn(bcrypt, "compare");
  await request(app).post("/api/users/login").send({ email: "nobody@b.co", password: "whatever-123" });
  expect(compare).toHaveBeenCalled();
});
