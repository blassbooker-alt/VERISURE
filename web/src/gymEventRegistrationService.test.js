import test from "node:test";
import assert from "node:assert/strict";
import {
  cancelGymPartnershipEventRegistration,
  isGymEventRegistrationSchemaMissing,
  loadGymEventRegistrationStats,
  loadMyGymEventRegistrations,
  registerGymPartnershipEvent,
  validateEvent,
} from "./gymPartnershipService.js";

test("event registration statistics validate the event batch and use the public RPC", async () => {
  const calls = [];
  const client = {
    rpc: async (...args) => {
      calls.push(args);
      return { data: [{ event_id: "event-1", registered_count: 3 }], error: null };
    },
  };

  assert.deepEqual(await loadGymEventRegistrationStats(client, []), []);
  assert.deepEqual(await loadGymEventRegistrationStats(client, ["event-1"]), [{ event_id: "event-1", registered_count: 3 }]);
  assert.deepEqual(calls, [["get_gym_partnership_event_registration_stats", { p_event_ids: ["event-1"] }]]);
  await assert.rejects(loadGymEventRegistrationStats(client, Array(101).fill("event")), /100 eventos/);
});

test("personal registrations are scoped by the caller's row-level policy", async () => {
  const calls = [];
  const query = {
    select: (...args) => { calls.push(["select", ...args]); return query; },
    eq: (...args) => { calls.push(["eq", ...args]); return query; },
    limit: async (...args) => { calls.push(["limit", ...args]); return { data: [{ event_id: "event-1", status: "registered" }], error: null }; },
  };
  const client = {
    from: table => { calls.push(["from", table]); return query; },
  };

  assert.deepEqual(await loadMyGymEventRegistrations(client, "user-1"), [{ event_id: "event-1", status: "registered" }]);
  assert.ok(calls.some(call => call[0] === "eq" && call[1] === "status" && call[2] === "registered"));
  assert.ok(calls.some(call => call[0] === "eq" && call[1] === "user_id" && call[2] === "user-1"));
  assert.ok(calls.some(call => call[0] === "from" && call[1] === "gym_partnership_event_registrations"));
});

test("registration actions call their protected server functions and surface failures", async () => {
  const calls = [];
  const client = { rpc: async (...args) => { calls.push(args); return { data: "registration-id", error: null }; } };

  assert.equal(await registerGymPartnershipEvent(client, "event-1"), "registration-id");
  assert.equal(await cancelGymPartnershipEventRegistration(client, "event-1"), "registration-id");
  assert.deepEqual(calls, [
    ["register_gym_partnership_event", { p_event_id: "event-1" }],
    ["cancel_gym_partnership_event_registration", { p_event_id: "event-1" }],
  ]);
  await assert.rejects(registerGymPartnershipEvent(client, ""), /evento válido/);
  const failedClient = { rpc: async () => ({ data: null, error: new Error("server rejected the request") }) };
  await assert.rejects(registerGymPartnershipEvent(failedClient, "event-1"), /server rejected/);
});

test("missing registration migration is distinguished from operational errors", () => {
  assert.equal(isGymEventRegistrationSchemaMissing({ code: "PGRST202" }), true);
  assert.equal(isGymEventRegistrationSchemaMissing({ code: "42P01" }), true);
  assert.equal(isGymEventRegistrationSchemaMissing({ code: "42501" }), false);
  assert.equal(validateEvent({ partnership_id: "gym-1", title: "Evento real", starts_at: "2027-01-01", max_participants: "1.5" }), "O limite de participantes deve ser um número inteiro positivo.");
});
