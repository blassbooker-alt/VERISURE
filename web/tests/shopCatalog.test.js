import test from "node:test";
import assert from "node:assert/strict";
import { filterShopProducts, getShopDepartment, shopProducts } from "../src/shopData.js";

const catalogProducts = shopProducts;

test("FortalShop filters the supplied products by their source collection", () => {
  const collection = getShopDepartment(catalogProducts[0]);
  const products = filterShopProducts(catalogProducts, { category: collection });
  assert.equal(products.length, 40);
  assert.ok(products.every(product => getShopDepartment(product) === collection));
  assert.equal(filterShopProducts(catalogProducts).length, catalogProducts.length);
});

test("FortalShop search is case-insensitive, accent-insensitive, and matches all terms", () => {
  assert.deepEqual(
    filterShopProducts(catalogProducts, { search: "CATALOGO EXCLUSIVO" }).map(item => item.id),
    catalogProducts.slice(0, 40).map(item => item.id),
  );
  const collectionResults = filterShopProducts(catalogProducts, { search: "COLECAO EXCLUSIVA" });
  assert.ok(collectionResults.length > 0);
  assert.ok(collectionResults.every(item => /Coleção Exclusiva/.test(item.collection)));
});

test("FortalShop price sorting preserves all products when source prices are missing", () => {
  const cheapestFirst = filterShopProducts(catalogProducts, { sort: "price-asc" });
  const mostExpensiveFirst = filterShopProducts(catalogProducts, { sort: "price-desc" });
  assert.equal(cheapestFirst.length, catalogProducts.length);
  assert.equal(mostExpensiveFirst.length, catalogProducts.length);
  assert.deepEqual(new Set(cheapestFirst.map(product => product.id)), new Set(catalogProducts.map(product => product.id)));
  assert.deepEqual(new Set(mostExpensiveFirst.map(product => product.id)), new Set(catalogProducts.map(product => product.id)));
  assert.ok(cheapestFirst.every(product => product.price === null));
});
