import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { importedCatalogCollections, importedCatalogGenerated } from "./importedCatalogGenerated.js";
import { addShopCartItem, getShopCartProduct } from "./shopCartService.js";

test("imported catalog contains the 10 source collections and all 400 products", () => {
  assert.equal(importedCatalogCollections.length, 10);
  assert.equal(importedCatalogGenerated.length, 400);
  for (const collection of importedCatalogCollections) {
    assert.equal(collection.products.length, 40, collection.id);
  }
});

test("every imported product has exactly three local photos and no invented price", () => {
  const assetsPath = fileURLToPath(new URL("../public/assets/", import.meta.url));
  for (const product of importedCatalogGenerated) {
    assert.equal(product.gallery.length, 3, product.id);
    assert.equal(product.price, null, product.id);
    for (const image of product.gallery) {
      assert.match(image, /^\/assets\/fortalfy\/shop-catalog\//);
      assert.ok(existsSync(join(assetsPath, image.replace(/^\/assets\//, ""))), `${product.id}: ${image}`);
    }
  }
});

test("imported catalog names and specs do not contain mojibake", () => {
  for (const product of importedCatalogGenerated) {
    assert.doesNotMatch(product.name, /CalÃ|BonÃ|TÃ|Ã³|Ãª|Ã©/);
    assert.doesNotMatch(product.name + product.specs.join(" "), /�|\?{2,}/);
  }
});

test("products without source prices and products outside the supplied catalog cannot enter the cart", () => {
  assert.throws(() => addShopCartItem([], importedCatalogGenerated[0], {}, 1), /não está disponível/);
  assert.throws(() => addShopCartItem([], { id: "external", name: "External", price: 10 }, {}, 1), /não está disponível/);
  assert.equal(getShopCartProduct({ id: "external", product: { id: "external", name: "External", price: 10 } }), null);
});
