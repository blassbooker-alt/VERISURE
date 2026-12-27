import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { restaurants, workoutCategories } from "../src/data.js";
import { shopOffers, shopProducts } from "../src/shopData.js";

const publicRoot = fileURLToPath(new URL("../public/", import.meta.url));
const assetRoot = resolve(publicRoot, "assets", "fortalfy");

function listFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = resolve(directory, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}

function assertPublicAsset(url) {
  assert.match(url, /^\/assets\/[\w/-]+\.(?:jpg|jpeg|png|webp)$/);
  const path = resolve(publicRoot, url.slice(1));
  assert.equal(existsSync(path), true, `Missing public asset: ${url}`);
}

test("the supplied 82-image core pack is optimized and demo-gallery assets stay separate", () => {
  const files = listFiles(assetRoot);
  const generatedFiles = files.filter(path => path.toLowerCase().replaceAll("\\", "/").includes("/generated/"));
  const professionalFiles = files.filter(path => path.toLowerCase().replaceAll("\\", "/").includes("/professionals/"));
  const coreFiles = files.filter(path => {
    const normalized = path.toLowerCase().replaceAll("\\", "/");
    return !normalized.includes("/generated/") && !normalized.includes("/professionals/");
  });
  const catalogFiles = files.filter(path => path.toLowerCase().replaceAll("\\", "/").includes("/shop-catalog/"));
  const shopCampaignFiles = files.filter(path => path.toLowerCase().replaceAll("\\", "/").includes("/shop-campaign/"));
  const productFiles = coreFiles.filter(path => {
    const normalized = path.toLowerCase().replaceAll("\\", "/");
    return !normalized.includes("/campaign/") && !normalized.includes("/campaign-refresh/") && !normalized.includes("/publicidade/") && !normalized.includes("/shop-campaign/") && !normalized.includes("/shop-demo/") && !normalized.includes("/workout/") && !normalized.includes("/shop-catalog/");
  });
  assert.equal(catalogFiles.length, 1200);
  assert.ok(catalogFiles.every(path => path.endsWith(".jpg")));
  assert.equal(productFiles.length, 69);
  assert.equal(shopCampaignFiles.length, 2);
  assert.ok(shopCampaignFiles.every(path => path.endsWith(".jpeg") && statSync(path).size < 400 * 1024));
  assert.equal(coreFiles.length, 1365);
  assert.equal(generatedFiles.length, 8);
  assert.ok(generatedFiles.every(path => path.endsWith(".jpg") && statSync(path).size < 400 * 1024));
  assert.equal(professionalFiles.length, 18);
  assert.ok(professionalFiles.every(path => path.endsWith(".jpg") && statSync(path).size < 400 * 1024));
  assert.ok(productFiles.every(path => path.endsWith(".jpg")));
  assert.ok(productFiles.every(path => statSync(path).size < 1024 * 1024));
  assert.ok(productFiles.reduce((total, path) => total + statSync(path).size, 0) < 15 * 1024 * 1024);
  assert.deepEqual(
    readdirSync(assetRoot).sort(),
    ["campaign", "campaign-refresh", "food", "generated", "ofertas", "produtos", "professionals", "publicidade", "shop-campaign", "shop-catalog", "shop-demo", "treino", "workout"],
  );
});

test("approved Fortalfy campaigns and email artwork retain their original PNG assets", () => {
  const campaignRoot = resolve(assetRoot, "campaign");
  const files = listFiles(campaignRoot);
  assert.equal(files.length, 8);
  assert.ok(files.every(path => path.endsWith(".png")));
  assert.ok(files.every(path => statSync(path).size < 2 * 1024 * 1024));
  assert.ok(files.every(path => {
    const png = readFileSync(path);
    return png.readUInt32BE(16) === 768 && png.readUInt32BE(20) === 960;
  }));
});

test("catalog, food, workout, and shop-offer records point to packaged assets", () => {
  const urls = [
    ...shopProducts.map(product => product.image),
    ...shopOffers.map(offer => offer.image),
    ...restaurants.map(item => item.image),
    ...workoutCategories.map(category => category.image),
  ];
  assert.equal(shopProducts.length, 400);
  assert.equal(shopProducts.filter(product => product.sku).length, 0);
  assert.equal(new Set(shopProducts.map(product => product.id)).size, shopProducts.length);
  assert.equal(restaurants.length, 10);
  assert.equal(workoutCategories.length, 4);
  urls.forEach(assertPublicAsset);
});

test("the login and shop campaign banners are available as packaged assets", () => {
  assertPublicAsset("/assets/fortalfy/publicidade/banner-app-papagaio-a.jpg");
  assertPublicAsset("/assets/fortalfy/publicidade/banner-app-papagaio-b.jpg");
  assertPublicAsset("/assets/fortalfy/publicidade/fortalfy-banner-conjunto-fitness-branco.jpeg");
  assertPublicAsset("/assets/fortalfy/publicidade/banner-fortalfood-felicidade.jpeg");
  assertPublicAsset("/assets/fortalfy/publicidade/fortalfy-login-acai-felicidade.jpeg");
  assertPublicAsset("/assets/fortalfy/shop-campaign/studio-hydration-hero.jpeg");
  assertPublicAsset("/assets/fortalfy/shop-campaign/studio-bottle-wind-hero.jpeg");
});

test("campaign refresh assets are available for their approved routes", () => {
  const campaignFiles = [
    "workout_hero_treinos_mobile_3_4.jpeg",
    "home_hero_editorial_desktop_16_9.jpeg",
    "feed_conte_do_oficial_fortalfy_3_4.jpeg",
    "pass_hero_descoberta_mobile_3_4.jpeg",
    "food_categoria_pratos_1_1.jpeg",
    "food_categoria_bowls_1_1.jpeg",
    "academy_hero_editorial_instrutor_16_9.jpeg",
    "campaigns_campanha_oficial_marca_16_9.jpeg",
    "sport_pro_03_conjunto_agasalho_editorial_16_9.jpeg",
    "sport_pro_01_corta_vento_culos_estilo_oq.jpeg",
    "shop_hero_campanha_varejo_16_9.jpeg",
  ];
  campaignFiles.forEach(file => assertPublicAsset(`/assets/fortalfy/campaign-refresh/${file}`));
});

test("Fortalfy Live uses only the ten received live assets and no legacy catalog images", () => {
  const liveRoot = resolve(publicRoot, "assets", "live", "catalog");
  const expectedAssets = [
    "fortalfy-live-hero.webp",
    "live-destaque-marketing.webp",
    "live-destaque-nutricao.webp",
    "live-destaque-treino.webp",
    "live-tema-emagrecimento.webp",
    "live-tema-hipertrofia.webp",
    "live-tema-marketing-fitness.webp",
    "live-tema-nutricao.webp",
    "live-tema-saude-bem-estar.webp",
    "live-tema-treino.webp",
  ];
  assert.deepEqual(readdirSync(liveRoot).sort(), expectedAssets.sort());
  expectedAssets.forEach(name => {
    const path = resolve(liveRoot, name);
    assert.ok(statSync(path).size > 0);
  });
});

test("transactional email artwork is optimized and mapped to its message", () => {
  const emailRoot = resolve(publicRoot, "assets", "email");
  const expectedAssets = [
    "fortalfy-email-fortalcreator.jpg",
    "fortalfy-email-influenciador.jpg",
    "fortalfy-email-marketplace.jpg",
    "fortalfy-email-primeiro-acesso.jpg",
    "fortalfy-email-recuperacao-senha.jpg",
  ];
  assert.deepEqual(readdirSync(emailRoot).sort(), expectedAssets);
  assert.ok(expectedAssets.every(name => statSync(resolve(emailRoot, name)).size < 400 * 1024));

  const templateRoot = resolve(publicRoot, "..", "..", "supabase", "templates");
  const confirmation = readFileSync(resolve(templateRoot, "confirmation.html"), "utf8");
  const recovery = readFileSync(resolve(templateRoot, "recovery.html"), "utf8");
  const creatorWelcome = readFileSync(resolve(templateRoot, "creator-program-welcome.html"), "utf8");

  assert.match(confirmation, /fortalfy-email-primeiro-acesso\.jpg/);
  assert.match(confirmation, /fortalfy-email-marketplace\.jpg/);
  assert.match(confirmation, /fortalfy-email-influenciador\.jpg/);
  assert.match(confirmation, /eq \.Data\.kind "influenciador"/);
  assert.match(confirmation, /\.Token/);
  assert.match(recovery, /fortalfy-email-recuperacao-senha\.jpg/);
  assert.match(recovery, /\.Token/);
  assert.match(creatorWelcome, /fortalfy-email-fortalcreator\.jpg/);
});
