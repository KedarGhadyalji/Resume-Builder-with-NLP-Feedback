// Attacks that must fail. Run as part of npm test.
import request from "supertest";
import jwt from "jsonwebtoken";
import { jest } from "@jest/globals";
import { SESSION_ID, USER_ID } from "./helpers.js";

const { default: app } = await import("../app.js");
const { default: User } = await import("../models/user.js");

const PROTECTED = [
  ["get", "/api/users/data"],
  ["get", "/api/users/resumes"],
  ["get", "/api/users/export"],
  ["delete", "/api/users/account"],
  ["put", "/api/users/password"],
  ["put", "/api/users/security-questions"],
  ["post", "/api/users/logout"],
  ["post", "/api/resumes/create"],
  ["put", "/api/resumes/update"],
  ["post", "/api/ai/upload-resume"],
  ["post", "/api/analysis"],
];

test.each(PROTECTED)("%s %s refuses a request without a token", async (method, path) => {
  expect((await request(app)[method](path)).status).toBe(401);
});

const payload = { userId: USER_ID, sid: SESSION_ID };
const unsigned = `${Buffer.from('{"alg":"none"}').toString("base64url")}.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.`;

test.each([
  ["signed with another secret", () => jwt.sign(payload, "x".repeat(40))],
  ["unsigned (alg none)", () => unsigned],
  ["expired", () => jwt.sign({ ...payload, exp: 1 }, process.env.JWT_SECRET)],
  ["without a session id", () => jwt.sign({ userId: USER_ID }, process.env.JWT_SECRET)],
])("a token %s is refused", async (_label, make) => {
  const res = await request(app).get("/api/users/data").set("Authorization", `Bearer ${make()}`);
  expect(res.status).toBe(401);
});

test("an unlisted website gets no permission to read responses", async () => {
  const res = await request(app).get("/").set("Origin", "https://evil.example");
  expect(res.headers["access-control-allow-origin"]).toBeUndefined();
});

test("API responses carry security headers and hide the framework", async () => {
  const { headers } = await request(app).get("/");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["strict-transport-security"]).toBeDefined();
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("an internal failure reveals nothing about itself", async () => {
  jest.spyOn(User, "findOne").mockRejectedValue(new Error("mongodb://admin:hunter2@db refused"));
  jest.spyOn(console, "error").mockImplementation(() => {});
  const res = await request(app).post("/api/users/login").send({ email: "a@b.co", password: "whatever-123" });
  expect(res.status).toBe(500);
  expect(res.text).not.toMatch(/hunter2|mongodb|at .*\.js/);
});
