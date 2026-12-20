import { expect, test } from "@playwright/test";

test("Central da Comunidade apresenta Arena, destaques reais, acessos e layout responsivo", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/community");

  await expect(page.getByRole("heading", { name: "Comunidade", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Movimento que aproxima academias e comunidade." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Próximos eventos" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Evolua no seu ritmo." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Reconhecimento com critério." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Academias parceiras" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recompensas com regras transparentes." })).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("A agenda de eventos precisa estar conectada ao Supabase.");
  await expect.poll(() => page.locator(".community-arena-hero-image img").evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
  await expect(page.getByRole("navigation", { name: "Navegação principal" }).locator("a")).toHaveText([
    "Início", "Treinos", "Cardápio", "Comunidade", "Mais",
  ]);
  await expect(page.getByRole("link", { name: "Explorar desafios" })).toHaveAttribute("href", "#/challenges");
  await expect(page.getByRole("navigation", { name: "Acessos em destaque" }).getByRole("link", { name: /Fortal Desafios/ })).toHaveAttribute("href", "#/challenges");
  await expect(page.getByRole("navigation", { name: "Acessos em destaque" }).getByRole("link", { name: /Fortal Benefícios/ })).toHaveAttribute("href", "#/benefits");
  await page.getByRole("button", { name: "Mensal", exact: true }).click();
  await expect(page.getByRole("button", { name: "Mensal", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Ranking nacional mensal em preparação")).toBeVisible();
  await page.getByRole("button", { name: "Regional", exact: true }).click();
  await expect(page.getByText("Ranking regional mensal em preparação")).toBeVisible();

  for (const width of [320, 375, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const dimensions = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
    }));
    expect(dimensions.documentWidth, `horizontal overflow on community at ${width}px`).toBeLessThanOrEqual(dimensions.viewportWidth);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("link", { name: "Ver academias e eventos" }).click();
  await expect(page).toHaveURL(/#\/partner\/gym#eventos$/);
  await expect(page.getByRole("heading", { name: "Eventos e experiências" })).toBeVisible();
});
