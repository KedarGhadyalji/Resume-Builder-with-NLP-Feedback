// Known weaknesses (docs/THREAT_MODEL.md). test.failing passes while the gap exists.
import { readFileSync } from "node:fs";
import request from "supertest";
import { jest } from "@jest/globals";
import { authHeader, RESUME_ID } from "./helpers.js";

const { default: app } = await import("../app.js");
const { default: Resume } = await import("../models/Resume.js");

test.failing("S-05: an image URL on another host is rejected", async () => {
  jest.spyOn(Resume, "exists").mockResolvedValue({ _id: RESUME_ID });
  jest.spyOn(Resume, "findOneAndUpdate").mockResolvedValue({ _id: RESUME_ID });
  const res = await request(app)
    .put("/api/resumes/update")
    .set(authHeader())
    .send({ resumeId: RESUME_ID, resumeData: { personal_info: { image: "https://tracker.example/p.gif" } } });
  expect(res.status).toBe(400);
});

test.failing("S-06: the frontend sends security headers", () => {
  const config = JSON.parse(readFileSync(new URL("../../frontend/vercel.json", import.meta.url), "utf8"));
  const keys = (config.headers ?? []).flatMap((rule) => rule.headers.map((h) => h.key));
  expect(keys).toEqual(
    expect.arrayContaining(["Content-Security-Policy", "Strict-Transport-Security", "Referrer-Policy"]),
  );
});
