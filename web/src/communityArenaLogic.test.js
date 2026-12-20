import test from "node:test";
import assert from "node:assert/strict";
import { getActiveCommunityChallenges, getUpcomingCommunityEvents } from "./communityArenaLogic.js";

test("eventos comunitários mostram apenas eventos programados futuros, em ordem cronológica", () => {
  const now = new Date("2026-12-20T12:00:00Z");
  const events = [
    { id: "later", status: "scheduled", starts_at: "2026-12-23T12:00:00Z" },
    { id: "past", status: "scheduled", starts_at: "2026-12-19T12:00:00Z" },
    { id: "realized", status: "realized", starts_at: "2026-12-21T12:00:00Z" },
    { id: "soon", status: "scheduled", starts_at: "2026-12-21T12:00:00Z" },
    { id: "invalid-date", status: "scheduled", starts_at: "data inválida" },
    { id: "cancelled", status: "cancelled", starts_at: "2026-12-22T12:00:00Z" },
  ];

  assert.deepEqual(
    getUpcomingCommunityEvents(events, now).map(event => event.id),
    ["soon", "later"],
  );
});

test("eventos comunitários rejeitam dados de entrada inválidos", () => {
  assert.throws(() => getUpcomingCommunityEvents(null), /array/);
  assert.throws(() => getUpcomingCommunityEvents([], "data inválida"), /data de referência/);
});

test("desafios em destaque mostram somente ciclos ativos no período", () => {
  const now = new Date("2026-12-20T12:00:00Z");
  const challenges = [
    { id: "current", active: true, starts_at: "2026-12-20T00:00:00Z", ends_at: "2026-12-21T00:00:00Z" },
    { id: "future", active: true, starts_at: "2026-12-21T00:00:00Z", ends_at: null },
    { id: "ended", active: true, starts_at: null, ends_at: "2026-12-19T23:59:59Z" },
    { id: "inactive", active: false, starts_at: null, ends_at: null },
    { id: "invalid", active: true, starts_at: "data inválida", ends_at: null },
  ];

  assert.deepEqual(getActiveCommunityChallenges(challenges, now).map(challenge => challenge.id), ["current"]);
});

test("desafios em destaque rejeitam entradas e datas de referência inválidas", () => {
  assert.throws(() => getActiveCommunityChallenges(null), /array/);
  assert.throws(() => getActiveCommunityChallenges([], "data inválida"), /data de referência/);
});
