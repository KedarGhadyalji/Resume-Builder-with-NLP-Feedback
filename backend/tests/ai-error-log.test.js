import { jest } from "@jest/globals";

const { complete } = await import("../services/aiProvider.js");

test("logs the provider's reply to a failed call, without the key", async () => {
  Object.assign(process.env, { AI_ENABLED: "true", AI_API_KEY: "secret-key", AI_MODEL: "m", AI_BASE_URL: "http://ai.test/v1" });
  jest.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response('[{"error":{"message":"Bad model for secret-key"}}]', {
      status: 400,
      headers: { "content-type": "application/json" },
    }),
  );
  const log = jest.spyOn(console, "error").mockImplementation(() => {});

  await expect(complete({ system: "s", user: "u" })).rejects.toMatchObject({ code: "AI_UNAVAILABLE" });

  const printed = log.mock.calls.flat().join(" ");
  expect(printed).toContain("Bad model for [key]");
  expect(printed).not.toContain("secret-key");
});
