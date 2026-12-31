import assert from "node:assert/strict";
import { test } from "node:test";
import { decide } from "./dev-analyzer.mjs";

const env = { ANALYZER_URL: "http://localhost:8000", ANALYZER_API_KEY: "k" };

test("starts on the port in ANALYZER_URL", () => {
  assert.equal(decide(env).port, "8000");
});

test("skips when off, unset, invalid or remote", () => {
  for (const change of [
    { ANALYZER_ENABLED: "false" },
    { ANALYZER_API_KEY: "" },
    { ANALYZER_URL: "" },
    { ANALYZER_URL: "nonsense" },
    { ANALYZER_URL: "https://example.onrender.com" },
  ]) assert.ok(decide({ ...env, ...change }).skip, JSON.stringify(change));
});
