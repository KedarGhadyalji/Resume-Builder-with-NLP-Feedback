import request from "supertest";
import { jest } from "@jest/globals";
import { authHeader, RESUME_ID, USER_ID } from "./helpers.js";

process.env.IMAGEKIT_PRIVATE_KEY ??= "test-key";
const { default: app } = await import("../app.js");
const { default: User } = await import("../models/user.js");
const { default: Resume } = await import("../models/Resume.js");
const { getImageKit } = await import("../configs/imageKit.js");

const user = { _id: USER_ID, name: "Ann", email: "a@b.co", comparePassword: async (p) => p === "right" };
const selected = (value) => ({ select: jest.fn().mockResolvedValue(value) });

test("export holds the account and resumes, without hashes", async () => {
  jest.spyOn(User, "findById").mockReturnValue(
    selected({ ...user, password: "HASH", securityQuestions: [{ questionId: "first-pet", answerHash: "HASH" }] }),
  );
  jest.spyOn(Resume, "find").mockReturnValue(selected([{ title: "Mine" }]));
  const res = await request(app).get("/api/users/export").set(authHeader());
  expect(res.body.resumes).toEqual([{ title: "Mine" }]);
  expect(res.body.account.securityQuestions).toEqual(["What was the name of your first pet?"]);
  expect(res.text).not.toContain("HASH");
});

describe("deleting the account", () => {
  const remove = (password) => request(app).delete("/api/users/account").set(authHeader()).send({ password });
  let resumes, account, photo;
  beforeEach(() => {
    jest.spyOn(User, "findById").mockResolvedValue(user);
    jest.spyOn(Resume, "find").mockReturnValue(selected([{ imageFileIds: ["file1"] }, {}]));
    resumes = jest.spyOn(Resume, "deleteMany").mockResolvedValue({});
    account = jest.spyOn(User, "deleteOne").mockResolvedValue({});
    photo = jest.spyOn(getImageKit().files, "delete").mockResolvedValue();
  });

  test("needs the password", async () => {
    expect((await remove("wrong")).status).toBe(401);
    expect(account).not.toHaveBeenCalled();
    expect(resumes).not.toHaveBeenCalled();
  });

  test("removes photos, resumes and the account", async () => {
    const res = await remove("right");
    expect(res.body.photosLeft).toBe(0);
    expect(photo).toHaveBeenCalledWith("file1");
    expect(resumes).toHaveBeenCalledWith({ userId: USER_ID });
    expect(account).toHaveBeenCalledWith({ _id: USER_ID });
  });

  test("still deletes the data when the image host fails", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    photo.mockRejectedValue(new Error("down"));
    expect((await remove("right")).body.photosLeft).toBe(1);
    expect(account).toHaveBeenCalled();
  });
});

test("a public resume can hide contact details", async () => {
  const doc = new Resume({ userId: USER_ID, public: true, hideContact: true, personal_info: { full_name: "Ann", email: "a@b.co", phone: "1", location: "Pune" } });
  jest.spyOn(Resume, "findOne").mockReturnValue(selected(doc));
  const res = await request(app).get(`/api/resumes/public/${RESUME_ID}`);
  const shown = res.body.resume.personal_info;
  expect(shown.full_name).toBe("Ann");
  for (const key of ["email", "phone", "location"]) expect(shown).not.toHaveProperty(key);
});
