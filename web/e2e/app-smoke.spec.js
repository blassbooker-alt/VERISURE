import { expect, test } from "@playwright/test";

test("landing page opens the accessible sign-in screen", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Seu bem-estar começa no próximo passo." })).toBeVisible();
  await page.getByRole("link", { name: "Começar agora" }).click();

  await expect(page).toHaveURL(/#\/profile$/);
  await expect(page.getByRole("heading", { name: "Acesse sua conta" })).toBeVisible();
  await expect(page.getByLabel("E-mail")).toBeVisible();
  await expect(page.locator("#auth-field-password")).toBeVisible();
  await page.getByRole("button", { name: "Entrar na Minha Conta" }).click();
  await expect.poll(() => page.locator("#auth-field-email").evaluate(input => input.validity.valueMissing)).toBe(true);
});

test("landing page stays within common mobile and desktop widths", async ({ page }) => {
  await page.goto("/");

  for (const width of [320, 375, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole("heading", { name: "Seu bem-estar começa no próximo passo." })).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
    }));
    expect(dimensions.documentWidth, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewportWidth);
  }
});

test("public landing keeps the hero image clear of tinted overlays", async ({ page }) => {
  await page.goto("/");

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const heroStyles = await page.locator(".public-hero").evaluate(hero => ({
      before: getComputedStyle(hero, "::before").backgroundImage,
      after: getComputedStyle(hero, "::after").backgroundImage,
      imageFilter: getComputedStyle(hero.querySelector(".public-hero-image")).filter,
    }));

    expect(heroStyles.before).toBe("none");
    expect(heroStyles.after).toBe("none");
    expect(heroStyles.imageFilter).toBe("none");
  }
});

test("public landing wordmark keeps Fortal white and fy lime", async ({ page }) => {
  await page.goto("/");
  const logoColors = await page.locator(".public-header .logo-word").evaluate(logo => ({
    main: getComputedStyle(logo.querySelector(".logo-word-main")).color,
    accent: getComputedStyle(logo.querySelector(".logo-accent")).color,
  }));

  expect(logoColors.main).toBe("rgb(255, 255, 255)");
  expect(logoColors.accent).toBe("rgb(168, 239, 50)");
});

test("app mobile header centers the symbol-only logo with navigation actions", async ({ page }) => {
  await page.goto("/#/workout");

  for (const width of [375, 768]) {
    await page.setViewportSize({ width, height: 900 });
    const brand = page.locator(".mobile-app .mobile-header-brand");
    await expect(brand.locator(".logo-symbol")).toBeVisible();
    await expect(brand.locator(".logo-word")).toBeHidden();
    await expect(page.getByRole("button", { name: "Abrir menu de navegação" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Meu perfil" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Notificações/ })).toBeVisible();

    const brandBounds = await brand.boundingBox();
    expect(Math.abs(brandBounds.x + brandBounds.width / 2 - width / 2)).toBeLessThanOrEqual(1);
  }
});

test("cardápio presents professional plan, hydration, and a readable consumption log", async ({ page }) => {
  await page.goto("/#/nutrition");
  await expect(page.getByRole("heading", { name: "Cardápio", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Seu cardápio da semana" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Água registrada hoje" })).toBeVisible();
  await page.locator(".nutrition-log-details > summary").click();

  for (const width of [390, 700]) {
    await page.setViewportSize({ width, height: 844 });
    const firstMeal = page.locator(".nutrition-meal-card").first();
    await expect(firstMeal.locator(".nutrition-meal-photo")).toBeVisible();
    await expect(firstMeal.getByRole("button", { name: "Adicionar alimento em Café da manhã" }).locator("span")).toBeVisible();

    const titleSize = await firstMeal.locator("header h3").evaluate(element => parseFloat(getComputedStyle(element).fontSize));
    expect(titleSize).toBeGreaterThanOrEqual(14);

    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
    }));
    expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
  }
});

test("landing page links visitors to the FortalPass discovery screen", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Encontrar um profissional" }).click();

  await expect(page).toHaveURL(/#\/pass$/);
  await expect(page.getByRole("heading", { name: "Sua rede de academias" })).toBeVisible();
});

test("More hub renders professional categories without crashing", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error));

  await page.goto("/#/more");

  await expect(page.getByRole("heading", { name: "Descobrir" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Personal trainers/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Nutricionistas/ })).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test("unauthenticated visitors are sent to sign in before opening an admin route", async ({ page }) => {
  await page.goto("/#/admin/gym-plates");

  await expect(page).toHaveURL(/#\/profile\?returnTo=%2Fadmin%2Fgym-plates$/);
  await expect(page.getByRole("heading", { name: "Acesse sua conta" })).toBeVisible();
});
