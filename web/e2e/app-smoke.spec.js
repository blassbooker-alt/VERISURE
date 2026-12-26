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

test("public landing wordmark keeps the blue Fortalfy identity", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("fortalfy.theme.guest.v2", "blue"));
  await page.reload();
  const logoColors = await page.locator(".public-header .logo-word").evaluate(logo => ({
    main: getComputedStyle(logo.querySelector(".logo-word-main")).color,
    accent: getComputedStyle(logo.querySelector(".logo-accent")).color,
  }));

  expect(logoColors.main).toBe("rgb(16, 42, 76)");
  expect(logoColors.accent).toBe("rgb(39, 103, 216)");
});

test("home displays the exclusive collection banner and opens FortalShop", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/home");

  const banner = page.getByRole("link", { name: "Conhecer a coleção exclusiva na FortalShop" });
  await expect(banner).toBeVisible();
  await expect(banner.locator("img")).toHaveAttribute("src", /fortalfy-banner-conjunto-fitness-branco\.jpeg$/);
  await expect.poll(() => banner.locator("img").evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
  await expect(page.getByRole("heading", { name: "Tudo que acompanha sua jornada" })).toBeVisible();
  await expect(page.locator(".home-ecosystem .module-card")).toHaveCount(3);
  await expect(page.locator(".home-featured-card")).toHaveCount(4);
  await page.getByRole("searchbox").fill("shop");
  await expect(page.getByRole("link", { name: /FortalShop Coleções esportivas/ })).toBeVisible();
  await page.getByRole("button", { name: "Limpar busca da tela inicial" }).click();

  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
      bannerWidth: document.querySelector(".home-shop-banner")?.getBoundingClientRect().width,
    }));
    expect(dimensions.documentWidth, `horizontal overflow on home at ${width}px`).toBeLessThanOrEqual(dimensions.viewportWidth);
    expect(dimensions.bannerWidth).toBeGreaterThan(200);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await banner.click();
  await expect(page).toHaveURL(/#\/shop$/);
  await expect(page).toHaveTitle(/FortalShop/);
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
    await expect(firstMeal.locator(".nutrition-meal-photo")).toHaveCount(0);
    await expect(firstMeal.locator(".nutrition-meal-empty-copy")).toBeVisible();
    await expect(firstMeal.locator("header > strong")).toHaveText("Sem dados");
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

test("Fortalfy Live uses the complete new thematic cover set without legacy images", async ({ page }) => {
  await page.goto("/#/live");

  await expect(page.getByRole("heading", { name: "Fortalfy Live", exact: true })).toBeVisible();
  const featureImage = page.locator(".live-feature > img");
  await expect(featureImage).toHaveAttribute("src", /live-destaque|fortalfy-live-hero|live-tema/);
  await expect(featureImage).toBeVisible();
  await expect(page.locator(".live-topic-card img")).toHaveCount(6);

  const liveSources = await page.locator(".live-feature > img, .live-discovery-cover img, .live-topic-card img").evaluateAll(images =>
    images.map(image => image.getAttribute("src")),
  );
  expect(liveSources.every(source => source?.includes("/assets/live/catalog/"))).toBe(true);
  expect(liveSources.some(source => /fortalfy_live_(01|02|03|04|05|06|07|08|09|10)|fortalfy_live_online_|fortalfy-live-oficial/.test(source || ""))).toBe(false);

  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
      featureRatio: (() => {
        const box = document.querySelector(".live-feature")?.getBoundingClientRect();
        return box ? box.width / box.height : 0;
      })(),
    }));
    expect(dimensions.documentWidth, `horizontal overflow on Live at ${width}px`).toBeLessThanOrEqual(dimensions.viewportWidth);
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

test("community guest welcome uses a loaded Fortalfy illustration and stays responsive", async ({ page }) => {
  await page.goto("/#/feed");

  const illustration = page.locator(".feed-guest-welcome-art");
  await expect(illustration).toBeVisible();
  await expect(illustration).toHaveAttribute("alt", /Ilustração/);
  await expect.poll(() => illustration.evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
  await expect(page.getByRole("button", { name: "Entrar na conta" })).toBeVisible();

  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
    }));
    expect(dimensions.documentWidth, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewportWidth);
  }
});

test("workout experience uses submitted imagery and real destinations without overflow", async ({ page }) => {
  await page.goto("/#/workout");
  const heroImage = page.locator(".workout-hero-image");

  await expect(heroImage).toBeVisible();
  await expect(heroImage).toHaveAttribute("src", /user-submitted\/shop\/shop-bands\.jpg$/);
  await expect(heroImage).toHaveAttribute("width", /^\d+$/);
  await expect(heroImage).toHaveAttribute("height", /^\d+$/);
  await expect.poll(() => heroImage.evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
  await expect(page.getByRole("heading", { name: "Treinos", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Seu próximo passo começa aqui." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Modalidades para sua rotina" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Explorar academias/ })).toHaveAttribute("href", "#/partner/gym");
  await expect(page.getByRole("link", { name: /Explorar FortalFood/ })).toHaveAttribute("href", "#/food");

  const discoveryImages = page.locator(".workout-category-art img, .workout-destination-art img");
  await expect(discoveryImages).toHaveCount(7);
  await expect.poll(() => discoveryImages.evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);

  const strengthCard = page.locator(".workout-category-card").filter({ hasText: "Força" });
  await strengthCard.getByRole("button", { name: /Registrar atividade/ }).click();
  await expect(page.locator("#workout-log")).toHaveAttribute("open", "");
  await expect(page.getByLabel("Tipo ou nome do treino")).toHaveValue("Força");

  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
    }));
    expect(dimensions.documentWidth, `horizontal overflow on workout at ${width}px`).toBeLessThanOrEqual(dimensions.viewportWidth);
  }
});

test("unauthenticated visitors are sent to sign in before opening an admin route", async ({ page }) => {
  await page.goto("/#/admin/gym-plates");

  await expect(page).toHaveURL(/#\/profile\?returnTo=%2Fadmin%2Fgym-plates$/);
  await expect(page.getByRole("heading", { name: "Acesse sua conta" })).toBeVisible();
});
