import test from "node:test";
import assert from "node:assert/strict";
import { calculateChallengeProgress, isChallengeCheckInToday } from "../src/challengeLogic.js";

test("challenge progress counts unique days and caps completion", () => {
  const progress = calculateChallengeProgress([
    { checkin_date: "2026-12-16" },
    { checkin_date: "2026-12-16" },
    { checkin_date: "2026-12-17" },
  ], 7);
  assert.deepEqual(progress, { completedDays: 2, percent: 29 });
  assert.equal(calculateChallengeProgress([{ checkin_date: "1" }, { checkin_date: "2" }], 1).percent, 100);
});

test("today check-in uses exact date", () => {
  assert.equal(isChallengeCheckInToday([{ checkin_date: "2026-12-17" }], "2026-12-17"), true);
  assert.equal(isChallengeCheckInToday([{ checkin_date: "2026-12-16" }], "2026-12-17"), false);
});
