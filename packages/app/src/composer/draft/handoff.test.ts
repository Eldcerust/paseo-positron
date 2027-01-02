import { expect, test } from "vitest";
import { canObserveCreation } from "./handoff";

test("a matching in-flight chat can open before form and model loading finish", () => {
  const attempt = { clientMessageId: "first" };
  const pending = { ...attempt, agentCreation: { result: Promise.resolve() } };
  expect(canObserveCreation(pending, attempt)).toBe(true);
  expect(canObserveCreation(pending, null)).toBe(false);
  expect(canObserveCreation(pending, { clientMessageId: "other" })).toBe(false);
  expect(canObserveCreation(attempt, attempt)).toBe(false);
  expect(canObserveCreation(null, attempt)).toBe(false);
});
