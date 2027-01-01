import request from "supertest";
import { jest } from "@jest/globals";
import { authHeader, USER_ID } from "./helpers.js";

const { default: app } = await import("../app.js");
const { default: Resume } = await import("../models/Resume.js");

const parsed = (body) => jest.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify(body)));
const upload = () => request(app).post("/api/resumes/import").set(authHeader()).send({ title: "Mine", resumeText: "text" });

beforeEach(() => {
  Object.assign(process.env, { ANALYZER_URL: "http://analyzer.test", ANALYZER_API_KEY: "k" });
  jest.spyOn(Resume, "countDocuments").mockResolvedValue(0);
  jest.spyOn(Resume, "create").mockImplementation(async (data) => ({ _id: "new-id", ...data }));
});

test("creates a resume from the analyzer's fields only", async () => {
  parsed({ skills: ["Go"], userId: "evil", public: true });
  const res = await upload();
  expect(res.status).toBe(201);
  expect(res.body).toEqual({ resumeId: "new-id" });
  expect(Resume.create.mock.calls[0][0]).toEqual({ skills: ["Go"], userId: USER_ID, title: "Mine" });
});

test("refuses a PDF with no recognisable sections", async () => {
  parsed({ skills: [], experience: [] });
  const res = await upload();
  expect(res.status).toBe(422);
  expect(Resume.create).not.toHaveBeenCalled();
});
