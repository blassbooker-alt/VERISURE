import { expect, test } from "@playwright/test";

test("FortalFood presents real-data states and stays responsive without changing app navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/food");

  await expect(page.getByRole("heading", { name: "FortalFood", exact: true })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Navegação principal" }).locator("a")).toHaveText([
    "Início", "Treinos", "Cardápio", "Comunidade", "Mais",
  ]);
  await expect(page.getByRole("heading", { name: "Comida boa para o seu dia." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Restaurantes parceiros" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ofertas imperdíveis" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Entre para consultar os cardápios" })).toBeVisible();
  await expect(page.locator(".food-restaurant-card")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Continuar para compra|Concluir prévia de compra/ })).toHaveCount(0);
  await expect.poll(() => page.locator(".food-search-hero-image").evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
  const inspirationImages = page.locator(".food-inspiration-card img");
  await expect(inspirationImages).toHaveCount(6);
  await expect.poll(() => inspirationImages.evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
  await expect.poll(() => inspirationImages.evaluateAll(images => images.every(image => getComputedStyle(image).objectFit === "contain"))).toBe(true);
  await expect(page.locator(".food-inspiration-card--featured img")).toHaveAttribute("src", /\/assets\/user-submitted\/food\/food-acai\.jpg$/);
  await expect(page.locator(".food-inspiration-card--featured")).toBeVisible();
  await expect(page.getByText(/não representam pratos, preços, promoções ou serviços ativos/)).toBeVisible();
  const nutritionImages = page.locator(".food-nutrition-inspiration-gallery img");
  await expect(nutritionImages).toHaveCount(3);
  await expect.poll(() => nutritionImages.evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
  await expect.poll(() => nutritionImages.evaluateAll(images => images.every(image => getComputedStyle(image).objectFit === "contain"))).toBe(true);
  await expect(page.getByRole("link", { name: "Ver profissionais de nutrição" })).toHaveAttribute("href", "#/partner/nutritionist");
  await expect(page.getByText(/não representam nutricionistas, perfis ativos ou orientação individual/)).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Navegação principal" }).locator("a")).toHaveText([
    "Início", "Treinos", "Cardápio", "Comunidade", "Mais",
  ]);

  await page.getByRole("button", { name: "Saiba mais" }).click();
  await expect(page.getByRole("heading", { name: "Assinatura ainda não disponível" })).toBeVisible();
  await expect(page.getByText(/não tem plano, preço ou condições de assinatura configurados/)).toBeVisible();
  await page.getByRole("button", { name: "Entendi" }).click();

  await page.getByRole("button", { name: "Ir para filtros de cardápio" }).click();
  await expect(page.getByRole("group", { name: "Filtrar pratos" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Lanches", exact: true })).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Lanches", exact: true }).click();
  await expect(page.getByRole("button", { name: "Lanches", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Explorar Wraps e lanches no cardápio" }).click();
  await expect(page.getByRole("button", { name: "Lanches", exact: true })).toHaveAttribute("aria-pressed", "true");

  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
    }));
    expect(dimensions.documentWidth, `horizontal overflow on FortalFood at ${width}px`).toBeLessThanOrEqual(dimensions.viewportWidth);
  }
});
