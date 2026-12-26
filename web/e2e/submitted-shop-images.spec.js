import { expect, test } from "@playwright/test";

test("FortalShop funciona como catálogo responsivo sem simular uma compra", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/shop");

  await expect(page.getByRole("heading", { name: "Movimento com mais atitude." })).toBeVisible();
  await expect(page.locator(".shop-header")).toBeVisible();
  await expect(page.locator(".shop-store-nav")).toBeHidden();
  const heroImage = page.getByRole("img", { name: "Duas pessoas usando a coleção esportiva Fortalfy" });
  await expect(heroImage).toBeVisible();
  await expect.poll(() => heroImage.evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);

  await expect(page.locator(".shop-collection-chip")).toHaveCount(11);
  await expect(page.locator(".shop-product-card")).toHaveCount(24);
  await expect(page.locator(".shop-catalog-count")).toContainText("24 de 400");
  await expect(page.locator(".shop-product-tag, .shop-photo-count, .shop-product-rating, .shop-installment")).toHaveCount(0);
  await expect(page.locator(".shop-price-line, .shop-buy-button, .shop-cart-button")).toHaveCount(0);
  await expect(page.locator(".shop-catalog-notice")).toContainText("Esta página é um catálogo");
  await expect(page.locator(".shop-product-catalog-state")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Comprar|Adicionar à sacola|Finalizar compra/ })).toHaveCount(0);
  await expect(page.locator('.shop-sort option[value="price-asc"]')).toHaveCount(0);

  const productImages = page.locator(".shop-product-card .shop-product-visual img");
  await expect(productImages).toHaveCount(24);
  const imageSources = await productImages.evaluateAll(images => images.map(image => image.getAttribute("src")));
  expect(imageSources.every(source => source?.includes("/assets/fortalfy/shop-catalog/"))).toBe(true);
  await expect.poll(() => productImages.first().evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);

  const searchBox = page.getByRole("combobox", { name: "Buscar produtos" });
  await searchBox.fill("catalogo");
  await searchBox.press("ArrowDown");
  await searchBox.press("Enter");
  await expect(page.getByRole("dialog", { name: /^Produto / })).toBeVisible();
  await page.getByRole("button", { name: "Fechar produto" }).click();
  await page.getByRole("button", { name: "Limpar busca" }).click();

  await page.getByRole("button", { name: /Mostrar mais produtos/ }).click();
  await expect(page.locator(".shop-product-card")).toHaveCount(48);
  await page.locator(".shop-product-visual").first().click();
  const productDialog = page.getByRole("dialog", { name: /^Produto / });
  await expect(productDialog.locator(".shop-gallery-thumbnails button")).toHaveCount(3);
  await expect(productDialog.getByText("Preços e disponibilidade ainda não cadastrados. A compra não está habilitada.")).toBeVisible();
  await expect(productDialog.getByRole("button", { name: /Comprar|Adicionar à sacola/ })).toHaveCount(0);
  await productDialog.getByRole("button", { name: "Fechar produto" }).click();

  await page.locator(".shop-collection-chip").nth(1).click();
  await expect(page.locator(".shop-catalog-count")).toContainText("40 produtos");
  await page.getByRole("combobox", { name: "Buscar produtos" }).fill("catalogo exclusivo");
  await expect(page.locator(".shop-catalog-count")).toContainText("40 produtos");
  await page.getByRole("button", { name: "Limpar busca" }).click();

  const favoriteButton = page.locator(".shop-product-favorite").first();
  await favoriteButton.click();
  await expect(favoriteButton).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await page.locator(".shop-mobile-filter-trigger").click();
  const filterDialog = page.getByRole("dialog", { name: "Filtrar produtos" });
  await expect(filterDialog).toBeVisible();
  await filterDialog.getByRole("button", { name: /Meus favoritos/ }).click();
  await filterDialog.getByRole("button", { name: "Aplicar filtros" }).click();
  await expect(page.locator(".shop-catalog-heading h2")).toHaveText("Meus favoritos");
  await expect(page.locator(".shop-product-card")).toHaveCount(1);

  await page.route("**/assets/fortalfy/shop-catalog/**", route => route.abort());
  await page.reload();
  await expect(page.locator(".shop-product-visual .shop-image-fallback").first()).toBeVisible();
  await expect(page.locator(".shop-product-visual .shop-image-fallback").first()).toHaveText("Foto indisponível");

  for (const [width, expectedColumns] of [[360, 2], [390, 2], [768, 3], [848, 3], [1024, 3], [1280, 4], [1440, 4]]) {
    await page.setViewportSize({ width, height: 844 });
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
      productColumns: getComputedStyle(document.querySelector(".shop-product-grid")).gridTemplateColumns.split(" ").length,
      storeNavigationVisible: getComputedStyle(document.querySelector(".shop-store-nav")).display !== "none",
      productNameSize: parseFloat(getComputedStyle(document.querySelector(".shop-product-name")).fontSize),
      actionHeight: document.querySelector(".shop-product-action")?.getBoundingClientRect().height,
      activeFiltersOverflow: getComputedStyle(document.querySelector(".shop-active-filters")).overflowX,
    }));
    expect(dimensions.documentWidth, `estouro horizontal da FortalShop a ${width}px`).toBeLessThanOrEqual(dimensions.viewportWidth);
    expect(dimensions.productColumns, `colunas de produto da FortalShop a ${width}px`).toBe(expectedColumns);
    expect(dimensions.storeNavigationVisible).toBe(width > 650);
    if (width <= 767) {
      expect(dimensions.productNameSize).toBeGreaterThanOrEqual(14);
      expect(dimensions.actionHeight).toBeGreaterThanOrEqual(44);
      expect(dimensions.activeFiltersOverflow).not.toBe("visible");
    }
  }
});

test("a rota antiga da sacola volta ao catálogo sem apagar dados locais", async ({ page }) => {
  const legacyCart = JSON.stringify([{ id: "legacy-product", quantity: 1 }]);
  await page.addInitScript(value => window.localStorage.setItem("fortalfy.shop.cart.local.v1", value), legacyCart);
  await page.goto("/#/cart");

  await expect(page).toHaveURL(/#\/shop$/);
  await expect(page.getByRole("heading", { name: "Movimento com mais atitude." })).toBeVisible();
  await expect(page.locator(".shop-cart-dialog, .shop-cart-button")).toHaveCount(0);
  expect(await page.evaluate(() => window.localStorage.getItem("fortalfy.shop.cart.local.v1"))).toBe(legacyCart);
});
