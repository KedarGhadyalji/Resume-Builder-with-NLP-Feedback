// Sessions live in the database. Tests have none, so every session counts as live
// unless a test overrides this.
import { beforeEach, jest } from "@jest/globals";
import Session from "../models/Session.js";

beforeEach(() => {
  jest.spyOn(Session, "exists").mockResolvedValue({ _id: "session" });
  jest.spyOn(Session, "create").mockResolvedValue({});
  jest.spyOn(Session, "deleteOne").mockResolvedValue({ deletedCount: 1 });
  jest.spyOn(Session, "deleteMany").mockResolvedValue({ deletedCount: 1 });
});
