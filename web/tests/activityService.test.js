import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyActivity, loadAccountActivity, loadClientNutritionActivity, recordAccountActivity, recordWaterIntake,
} from "../src/activityService.js";

test("empty account activity starts with no records", () => {
  assert.deepEqual(emptyActivity(), {
    waterMl: 0,
    workoutsLogged: 0,
    workoutEntries: [],
    mealEntries: [],
    waterEntries: [],
    foodOrders: [],
  });
});

test("load account activity combines private records with water and delivered orders", async () => {
  const expected = { waterMl: 250, workoutsLogged: 1, workoutEntries: [], mealEntries: [] };
  const tracking = { waterEntries: [{ id: "water-1", amountMl: 250 }], foodOrders: [] };
  const requestedFunctions = [];
  const client = {
    rpc: async name => {
      requestedFunctions.push(name);
      return { data: name === "get_fortalfy_activity" ? expected : tracking, error: null };
    },
  };
  assert.deepEqual(await loadAccountActivity(client), { ...expected, ...tracking });
  assert.deepEqual(requestedFunctions, ["get_fortalfy_activity", "get_fortalfy_nutrition_tracking"]);
});

test("record activity sends the typed entry and returns server state", async () => {
  const expected = { waterMl: 250, workoutsLogged: 1, workoutEntries: [], mealEntries: [] };
  let request;
  const client = {
    rpc: async (name, args) => {
      request = { name, args };
      return { data: expected, error: null };
    },
  };
  const detail = { id: "meal-1", name: "Almoço", calories: 520, date: "2026-10-16" };
  assert.equal(await recordAccountActivity(client, "meal", detail), expected);
  assert.deepEqual(request, {
    name: "record_fortalfy_activity",
    args: { p_kind: "meal", p_detail: detail },
  });
});

test("activity service surfaces backend and malformed-response errors", async () => {
  const backendError = new Error("not authorized");
  await assert.rejects(loadAccountActivity({ rpc: async () => ({ data: null, error: backendError }) }), backendError);
  await assert.rejects(
    recordAccountActivity({ rpc: async () => ({ data: null, error: null }) }, "water"),
    /não confirmou a gravação/i,
  );
});

test("missing nutrition tracking migration is reported without hiding existing activity", async () => {
  const activity = { waterMl: 250, workoutsLogged: 0, workoutEntries: [], mealEntries: [] };
  const result = await loadAccountActivity({
    rpc: async name => name === "get_fortalfy_activity"
      ? { data: activity, error: null }
      : { data: null, error: { code: "PGRST202" } },
  });
  assert.equal(result.waterEntries.length, 0);
  assert.equal(result.foodOrders.length, 0);
  assert.match(result.trackingError, /FORTALFY_NUTRITION_TRACKING_V3\.sql/);
});

test("water intake validates the amount and sends it to the secure RPC", async () => {
  const response = { entry: { id: "water-1", amountMl: 500, date: "2026-12-20" }, dailyWaterMl: 500 };
  let request;
  const client = { rpc: async (name, args) => { request = { name, args }; return { data: response, error: null }; } };
  assert.equal(await recordWaterIntake(client, 500), response);
  assert.deepEqual(request, { name: "record_fortalfy_water", args: { p_amount_ml: 500 } });
  await assert.rejects(recordWaterIntake(client, 0), /50 e 2\.000 ml/);
});

test("client nutrition report is scoped and validates the server response", async () => {
  const response = { mealEntries: [], waterEntries: [], foodOrders: [] };
  let request;
  const client = { rpc: async (name, args) => { request = { name, args }; return { data: response, error: null }; } };
  assert.equal(await loadClientNutritionActivity(client, "client-1", "2026-12-01", "2026-12-20"), response);
  assert.deepEqual(request, {
    name: "get_fortalfy_client_nutrition",
    args: { p_client_id: "client-1", p_from: "2026-12-01", p_to: "2026-12-20" },
  });
  const invalidClient = { rpc: async () => ({ data: { mealEntries: [] }, error: null }) };
  await assert.rejects(loadClientNutritionActivity(invalidClient, "client-1", "2026-12-01", "2026-12-20"), /inválido/);
});
