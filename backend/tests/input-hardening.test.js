import request from "supertest";
import { jest } from "@jest/globals";
import { authHeader, RESUME_ID } from "./helpers.js";

const { default: app } = await import("../app.js");
const { default: User } = await import("../models/user.js");
const { default: Resume } = await import("../models/Resume.js");

test("a file that only claims to be an image is rejected before upload", async () => {
  jest.spyOn(Resume, "exists").mockResolvedValue({ _id: RESUME_ID });
  const update = jest.spyOn(Resume, "findOneAndUpdate");
  const res = await request(app)
    .put("/api/resumes/update")
    .set(authHeader())
    .field("resumeId", RESUME_ID)
    .field("resumeData", "{}")
    .attach("image", Buffer.from("<script>alert(1)</script>"), { filename: "a.png", contentType: "image/png" });
  expect(res.body.error.code).toBe("UNSUPPORTED_FILE_TYPE");
  expect(update).not.toHaveBeenCalled();
});

test("an account at the resume limit cannot create more", async () => {
  Resume.countDocuments.mockResolvedValue(50);
  const create = jest.spyOn(Resume, "create");
  const res = await request(app).post("/api/resumes/create").set(authHeader()).send({ title: "One more" });
  expect([res.status, res.body.error.code]).toEqual([409, "RESUME_LIMIT"]);
  expect(create).not.toHaveBeenCalled();
});

test("a failed sign-in is logged without the email or password", async () => {
  jest.spyOn(User, "findOne").mockResolvedValue(null);
  const info = jest.spyOn(console, "info").mockImplementation(() => {});
  process.env.NODE_ENV = "production";
  try {
    await request(app).post("/api/users/login").send({ email: "secret@b.co", password: "hunter2-hunter2" });
  } finally {
    process.env.NODE_ENV = "test";
  }
  const logged = info.mock.calls.join();
  expect(logged).toContain("login_failed");
  expect(logged).not.toMatch(/secret@b\.co|hunter2/);
});
