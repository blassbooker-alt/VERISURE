export function normalizeRestaurantReviewStats(row) {
  const reviewCount = Math.max(0, Math.trunc(Number(row?.review_count) || 0));
  const average = Number(row?.average_stars);
  const recommendationPercent = Number(row?.recommendation_percent);
  return {
    reviewCount,
    averageStars: reviewCount > 0 && Number.isFinite(average) ? average : null,
    recommendationPercent: reviewCount > 0 && Number.isFinite(recommendationPercent)
      ? recommendationPercent
      : null,
  };
}

export function findReviewableFoodOrders(orders, reviews) {
  const reviewedOrderIds = new Set((reviews || []).map(review => review.order_id));
  return (orders || []).filter(order => (
    order.status === "delivered"
    && Boolean(order.delivered_at)
    && !reviewedOrderIds.has(order.id)
  ));
}

export async function loadRestaurantListing(client, profileId) {
  if (!client || !profileId) throw new Error("Não foi possível carregar os dados do restaurante.");
  const { data, error } = await client.from("partner_listings")
    .select("address,opening_hours,website_url,contact_phone")
    .eq("profile_id", profileId)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

export async function loadRestaurantReviewData(client, restaurantId, customerId, sort = "recent") {
  if (!client || !restaurantId) throw new Error("Não foi possível carregar as avaliações.");
  const sortBy = sort === "highest" || sort === "lowest" ? "stars" : "created_at";
  const ascending = sort === "lowest";
  let reviewsQuery = client.from("restaurant_reviews")
    .select("id,order_id,customer_id,stars,recommends,comment,created_at")
    .eq("restaurant_id", restaurantId)
    .order(sortBy, { ascending })
    .limit(50);
  if (sortBy !== "created_at") {
    reviewsQuery = reviewsQuery.order("created_at", { ascending: false });
  }

  const [statsResult, distributionResult, reviewsResult, ordersResult] = await Promise.all([
    client.from("restaurant_review_stats")
      .select("review_count,average_stars,recommendation_percent")
      .eq("restaurant_id", restaurantId)
      .maybeSingle(),
    client.from("restaurant_review_star_distribution")
      .select("stars,review_count")
      .eq("restaurant_id", restaurantId)
      .order("stars", { ascending: true }),
    reviewsQuery,
    customerId
      ? client.from("food_orders")
        .select("id,status,delivered_at")
        .eq("restaurant_id", restaurantId)
        .eq("customer_id", customerId)
        .eq("status", "delivered")
        .not("delivered_at", "is", null)
        .order("delivered_at", { ascending: false })
        .limit(20)
      : Promise.resolve({ data: [], error: null }),
  ]);
  for (const result of [statsResult, distributionResult, reviewsResult, ordersResult]) {
    if (result.error) throw result.error;
  }

  const orders = ordersResult.data || [];
  let priorReviews = [];
  if (orders.length) {
    const { data, error } = await client.from("restaurant_reviews")
      .select("order_id")
      .in("order_id", orders.map(order => order.id));
    if (error) throw error;
    priorReviews = data || [];
  }

  return {
    stats: normalizeRestaurantReviewStats(statsResult.data),
    distribution: (distributionResult.data || []).map(row => ({
      stars: Number(row.stars),
      reviewCount: Math.max(0, Math.trunc(Number(row.review_count) || 0)),
    })),
    reviews: reviewsResult.data || [],
    reviewableOrders: findReviewableFoodOrders(orders, priorReviews),
  };
}

export async function createRestaurantReview(client, {
  orderId,
  restaurantId,
  customerId,
  stars,
  recommends,
  comment,
}) {
  const rating = Number(stars);
  const message = String(comment || "").trim();
  if (!client || !orderId || !restaurantId || !customerId) {
    throw new Error("Não foi possível identificar o pedido e a conta.");
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error("Escolha uma nota de 1 a 5 estrelas.");
  }
  if (typeof recommends !== "boolean") {
    throw new Error("Informe se você recomenda este restaurante.");
  }
  if (message.length > 2000) throw new Error("O comentário pode ter até 2.000 caracteres.");

  const { error } = await client.from("restaurant_reviews").insert({
    order_id: orderId,
    restaurant_id: restaurantId,
    customer_id: customerId,
    stars: rating,
    recommends,
    comment: message || null,
  });
  if (error) throw error;
}
