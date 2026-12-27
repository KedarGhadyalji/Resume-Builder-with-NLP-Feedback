// Known weaknesses (docs/THREAT_MODEL.md). test.failing passes while the gap exists.
import request from "supertest";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { jest } from "@jest/globals";
import { authHeader, USER_ID } from "./helpers.js";

const { default: app } = await import("../app.js");
const { default: User } = await import("../models/user.js");

test.failing("S-01: a login token lasts at most 15 minutes", async () => {
  const password = "correct-horse-battery";
  const hash = await bcrypt.hash(password, 4);
  jest.spyOn(User, "findOne").mockResolvedValue(new User({ _id: USER_ID, name: "Ann", email: "a@b.co", password: hash }));

  const res = await request(app).post("/api/users/login").send({ email: "a@b.co", password });
  const { iat, exp } = jwt.decode(res.body.token);
  expect(exp - iat).toBeLessThanOrEqual(15 * 60);
});

test.failing("S-02: there is a logout route", async () => {
  const res = await request(app).post("/api/users/logout").set(authHeader());
  expect([200, 204]).toContain(res.status);
});
