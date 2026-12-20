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
