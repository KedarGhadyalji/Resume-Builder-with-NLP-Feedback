import request from "supertest";
import jwt from "jsonwebtoken";
import { jest } from "@jest/globals";
import { authHeader, SESSION_ID, USER_ID } from "./helpers.js";

const { default: app } = await import("../app.js");
const { default: Session } = await import("../models/Session.js");

const oldToken = `${SESSION_ID}.${"a".repeat(64)}`;
const refresh = (refreshToken = oldToken) => request(app).post("/api/users/refresh").send({ refreshToken });

test("a refresh returns a 15-minute access token and a new refresh token", async () => {
  const update = jest.spyOn(Session, "findOneAndUpdate").mockResolvedValue({ userId: USER_ID });
  const res = await refresh();
  expect(res.status).toBe(200);
  expect(res.body.refreshToken).not.toBe(oldToken);
  const { iat, exp, sid } = jwt.decode(res.body.token);
  expect([exp - iat, sid]).toEqual([900, SESSION_ID]);
  expect(JSON.stringify(update.mock.calls)).not.toContain("a".repeat(64)); // only hashes are stored
});

test("reusing a refresh token ends the session", async () => {
  jest.spyOn(Session, "findOneAndUpdate").mockResolvedValue(null);
  expect((await refresh()).status).toBe(401);
  expect(Session.deleteOne).toHaveBeenCalledWith({ _id: SESSION_ID, usedHashes: expect.any(String) });
});

test("a malformed refresh token is refused without touching the database", async () => {
  expect((await refresh("x".repeat(40))).status).toBe(401);
  expect(Session.deleteOne).not.toHaveBeenCalled();
});

test("logout deletes this session, and a deleted session is refused", async () => {
  expect((await request(app).post("/api/users/logout").set(authHeader())).status).toBe(204);
  expect(Session.deleteOne).toHaveBeenCalledWith({ _id: SESSION_ID });

  Session.exists.mockResolvedValue(null);
  expect((await request(app).get("/api/users/data").set(authHeader())).status).toBe(401);
});
