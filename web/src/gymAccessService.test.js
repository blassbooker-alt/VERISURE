import assert from "node:assert/strict";
import test from "node:test";
import { buildPlateUrl, getCheckinFailureMessage, loadPublicPlate } from "./gymAccessService.js";

test("builds stable QR and NFC links for the same plate and deployment base path", () => {
  const origin = "https://fortalfy.example/app/";
  const publicId = "5c1dbd68-65f0-4c71-a100-2e9ba569a529";

  assert.equal(
    buildPlateUrl(origin, publicId, "qr"),
    "https://fortalfy.example/app/#/checkin/5c1dbd68-65f0-4c71-a100-2e9ba569a529?via=qr",
  );
  assert.equal(
    buildPlateUrl(origin, publicId, "nfc"),
    "https://fortalfy.example/app/#/checkin/5c1dbd68-65f0-4c71-a100-2e9ba569a529?via=nfc",
  );
});

test("refuses insecure production URLs and unsupported access methods", () => {
  assert.throws(() => buildPlateUrl("http://fortalfy.example/app/", "plate-id", "qr"), /HTTPS válido/);
  assert.throws(() => buildPlateUrl("https://fortalfy.example/", "plate-id", "button"), /obrigatórios/);
  assert.equal(
    buildPlateUrl("http://localhost:5173/app/", "plate-id", "qr"),
    "http://localhost:5173/app/#/checkin/plate-id?via=qr",
  );
});

test("returns clear server denial messages without success-shaped fallbacks", () => {
  assert.match(getCheckinFailureMessage("no_eligible_membership"), /assinatura FortalPass elegível/);
  assert.match(getCheckinFailureMessage("no_active_gym_contract"), /contrato de acesso vigente/);
  assert.match(getCheckinFailureMessage("daily_access_already_recorded"), /já registrou um acesso/);
  assert.match(getCheckinFailureMessage("unknown_reason"), /servidor não autorizou/);
});

test("malformed public plate IDs do not trigger a failing Supabase UUID query", async () => {
  let queried = false;
  const result = await loadPublicPlate({
    rpc: async () => {
      queried = true;
      return { data: null, error: null };
    },
  }, "not-a-real-code");

  assert.equal(result, null);
  assert.equal(queried, false);
});

test("valid public plate UUIDs continue to resolve through the server", async () => {
  const expected = { unit_id: "unit-1", unit_name: "Academia Fortalfy" };
  let request;
  const result = await loadPublicPlate({
    rpc: async (name, args) => {
      request = { name, args };
      return { data: expected, error: null };
    },
  }, "5c1dbd68-65f0-4c71-a100-2e9ba569a529");

  assert.equal(result, expected);
  assert.deepEqual(request, {
    name: "fortalfy_plate_public_info",
    args: { p_public_id: "5c1dbd68-65f0-4c71-a100-2e9ba569a529" },
  });
});
