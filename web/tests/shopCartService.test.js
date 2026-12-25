import test from "node:test";
import assert from "node:assert/strict";
import { shopProducts } from "../src/shopData.js";
import { addShopCartItem, getShopCartLineKey, getShopCartOptionsLabel, getShopCartProduct, getShopCartSummary, removeShopCartItem, updateShopCartQuantity } from "../src/shopCartService.js";

const product = shopProducts[0];

test("catalog products without prices and products outside the supplied source cannot enter the cart", () => {
  assert.throws(() => addShopCartItem([], product, {}, 1), /não está disponível/);
  assert.throws(() => addShopCartItem([], { id: "external-product", price: 10 }, {}, 1), /não está disponível/);
  assert.equal(getShopCartProduct({ id: "external-product", product: { id: "external-product", price: 10 } }), null);
});

test("stale unpriced catalog lines do not affect totals and remain removable", () => {
  const firstLine = { id: product.id, options: { Tamanho: "M" }, quantity: 2 };
  const secondLine = { id: product.id, options: { Tamanho: "G" }, quantity: 1 };
  const cart = [firstLine, secondLine];
  const summary = getShopCartSummary(cart);

  assert.deepEqual(summary, { itemCount: 0, subtotal: 0 });
  assert.equal(updateShopCartQuantity(cart, getShopCartLineKey(firstLine), 4)[0].quantity, 4);
  assert.deepEqual(updateShopCartQuantity(cart, getShopCartLineKey(firstLine), 0), [secondLine]);
  assert.deepEqual(removeShopCartItem(cart, getShopCartLineKey(secondLine)), [firstLine]);
});

test("unknown legacy products do not affect checkout summary", () => {
  const cart = [{ id: "removed-product", options: {}, quantity: 3 }];
  assert.deepEqual(getShopCartSummary(cart), { itemCount: 0, subtotal: 0 });
});
