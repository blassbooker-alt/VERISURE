import test from "node:test";
import assert from "node:assert/strict";
import { normalizePartnershipRequestError } from "./partnershipRequestService.js";

test("partnership schema missing is translated into a safe product message", () => {
  const error = normalizePartnershipRequestError({ code: "PGRST205", message: "Could not find the table professional_partnership_requests in the schema cache" });
  assert.equal(error.message, "A área de parcerias comerciais está temporariamente indisponível. Tente novamente quando a estrutura estiver ativada.");
});
