// protect() checks the database that a session is still current. Tests have no database,
// so every signed token counts as current unless a test overrides this.
import { beforeEach, jest } from "@jest/globals";
import User from "../models/user.js";

beforeEach(() => {
  jest.spyOn(User, "exists").mockResolvedValue({ _id: "session" });
});
