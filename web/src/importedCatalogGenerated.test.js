import test from "node:test";
import assert from "node:assert/strict";
import { importedCatalogGenerated } from "./importedCatalogGenerated.js";

test("imported catalog names do not contain known UTF-8 mojibake", () => {
  for (const product of importedCatalogGenerated) {
    assert.doesNotMatch(product.name, /CalÃ|BonÃ|TÃ|Ã³|Ãª|Ã©/);
  }
});
