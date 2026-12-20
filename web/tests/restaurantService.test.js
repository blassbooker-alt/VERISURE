import assert from "node:assert/strict";
import test from "node:test";
import {
  findReviewableFoodOrders,
  normalizeRestaurantReviewStats,
} from "../src/restaurantService.js";

test("restaurant review summary does not invent a rating when there are no reviews", () => {
  assert.deepEqual(normalizeRestaurantReviewStats(null), {
    reviewCount: 0,
    averageStars: null,
    recommendationPercent: null,
  });
  assert.deepEqual(normalizeRestaurantReviewStats({
    review_count: "2",
    average_stars: "4.50",
    recommendation_percent: "50.0",
  }), {
    reviewCount: 2,
    averageStars: 4.5,
    recommendationPercent: 50,
  });
});

test("only delivered orders without an existing review are eligible", () => {
  const orders = [
    { id: "delivered-reviewed", status: "delivered", delivered_at: "2026-01-02T10:00:00Z" },
    { id: "delivered-open", status: "delivered", delivered_at: "2026-01-03T10:00:00Z" },
    { id: "preparing", status: "preparing", delivered_at: null },
    { id: "missing-delivery-time", status: "delivered", delivered_at: null },
  ];
  assert.deepEqual(
    findReviewableFoodOrders(orders, [{ order_id: "delivered-reviewed" }]),
    [orders[1]],
  );
});
