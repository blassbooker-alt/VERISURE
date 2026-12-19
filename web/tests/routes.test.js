import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  ACTIVITY_DESTINATIONS, COMMUNITY_DESTINATIONS, filterNavigationGroups,
  MOBILE_PRIMARY_DESTINATIONS, MORE_GROUPS,
} from "../src/mobileNavigationData.js";

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const sourceDirectory = path.resolve(testDirectory, "../src");
const appSource = readFileSync(path.join(sourceDirectory, "App.jsx"), "utf8");

function listJsxFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory()
      ? listJsxFiles(entryPath)
      : entry.isFile() && entry.name.endsWith(".jsx") ? [entryPath] : [];
  });
}

function routeMatchesTarget(route, target) {
  const routeSegments = route.split("/").filter(Boolean);
  const targetSegments = target.split("/").filter(Boolean);
  return routeSegments.length === targetSegments.length
    && routeSegments.every((segment, index) => segment.startsWith(":") || segment === targetSegments[index]);
}

test("every static internal JSX link resolves to a registered route", () => {
  const routes = [...appSource.matchAll(/<Route\s+path="([^"]+)"/g)]
    .map(match => match[1])
    .filter(route => route !== "*");
  const targets = new Set();

  for (const file of listJsxFiles(sourceDirectory)) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(/\bto="(\/[^"]*)"/g)) {
      const target = match[1].split(/[?#]/, 1)[0];
      if (!target.includes("${")) targets.add(target);
    }
  }

  const unresolved = [...targets].filter(target => !routes.some(route => routeMatchesTarget(route, target)));
  assert.deepEqual(unresolved, [], `Internal links without a route: ${unresolved.join(", ")}`);
});

test("premium professional portfolios use category-specific routes only", () => {
  assert.match(appSource, /<Route path="\/partner\/personal\/:profileId"/);
  assert.match(appSource, /<Route path="\/partner\/nutritionist\/:profileId"/);
  assert.match(appSource, /<ProfessionalPublicProfile client=\{supabase\} kind="personal"/);
  assert.match(appSource, /<ProfessionalPublicProfile client=\{supabase\} kind="nutricionista"/);
  const socialProfileRoute = appSource.slice(appSource.indexOf('<Route path="/profile/:profileId"'), appSource.indexOf("</Route>", appSource.indexOf('<Route path="/profile/:profileId"')));
  assert.ok(socialProfileRoute.includes("<SocialProfile"), "generic profile route remains a social profile");
  const personal = readFileSync(path.join(sourceDirectory, "PersonalDirectory.jsx"), "utf8");
  const nutrition = readFileSync(path.join(sourceDirectory, "NutritionistDirectory.jsx"), "utf8");
  assert.match(personal, /to=\{`\/partner\/personal\/\$\{partner\.profileId\}`\}/);
  assert.match(nutrition, /to=\{`\/partner\/nutritionist\/\$\{partner\.profileId\}`\}/);
});

test("mobile navigation and hub destinations resolve to registered routes", () => {
  const routes = [...appSource.matchAll(/<Route\s+path="([^"]+)"/g)].map(match => match[1]);
  const destinations = [
    ...MOBILE_PRIMARY_DESTINATIONS,
    ...ACTIVITY_DESTINATIONS,
    ...COMMUNITY_DESTINATIONS,
    ...MORE_GROUPS.flatMap(group => group.items),
  ];
  const unresolved = destinations.filter(({ to }) => !routes.some(route => routeMatchesTarget(route, to)));
  assert.deepEqual(unresolved.map(item => item.to), []);
});

test("home community actions lead directly to the Feed", () => {
  const homeScreen = appSource.slice(appSource.indexOf("function HomeScreen"), appSource.indexOf("function CampaignsScreen"));
  assert.match(homeScreen, /description: "Conheça conteúdos, pessoas e experiências Fortalfy\.", to: "\/feed"/);
  assert.match(homeScreen, /<Link to="\/feed" className="home-shortcut"><Users/);
  assert.doesNotMatch(homeScreen, /<Link to="\/community" className="home-shortcut"/);
});

test("auth screen preserves a visible back action and secure access label", () => {
  const socialScreensPath = path.join(sourceDirectory, "SocialScreens.jsx");
  const socialScreensSource = readFileSync(socialScreensPath, "utf8");
  assert.match(socialScreensSource, /auth-card-actions/);
  assert.match(socialScreensSource, /auth-back-button/);
  assert.match(socialScreensSource, /Acesso seguro/);
});

test("professional navigation only exposes dashboards approved for the active account kind", () => {
  const groups = [{
    title: "Área profissional",
    items: [
      { to: "/trainer" },
      { to: "/nutritionist" },
      { to: "/partner/manage" },
      { to: "/partner/checkins" },
      { to: "/earnings" },
      { to: "/professional" },
    ],
  }];
  const destinationsFor = profile => filterNavigationGroups(groups, profile)
    .flatMap(group => group.items.map(item => item.to));

  assert.deepEqual(destinationsFor({ kind: "cliente", partnerApproved: false }), ["/professional"]);
  assert.deepEqual(destinationsFor({ kind: "personal", partnerApproved: false }), ["/professional"]);
  assert.deepEqual(destinationsFor({ kind: "personal", partnerApproved: true }), ["/trainer", "/professional"]);
  assert.deepEqual(destinationsFor({ kind: "nutricionista", partnerApproved: true }), ["/nutritionist", "/professional"]);
  assert.deepEqual(destinationsFor({ kind: "academia", partnerApproved: true }), ["/partner/manage", "/partner/checkins", "/professional"]);
  assert.deepEqual(destinationsFor(null), ["/professional"]);
});

test("the Reels login CTA returns to Reels instead of sending the visitor to Feed", () => {
  const reelsRoute = appSource.split("\n").find(line => line.includes('<Route path="/reels"')) || "";
  assert.match(reelsRoute, /to="\/profile\?returnTo=%2Freels"/);
  assert.match(reelsRoute, /Entrar para explorar Reels/);
  assert.doesNotMatch(reelsRoute, /to="\/feed"/);
});

test("PWA shell uses a cache name and safe navigation fallback", () => {
  const worker = readFileSync(path.resolve(sourceDirectory, "../public/service-worker.js"), "utf8");
  assert.match(worker, /fortalfy-pwa-v\d+/);
  assert.match(worker, /event\.request\.mode === "navigate"/);
  assert.match(worker, /fetch\(new Request\(event\.request,\s*\{ cache: "reload" \}\)\)/);
});

test("remote reel and lightbox video elements do not preload implicitly", () => {
  const socialScreens = readFileSync(path.join(sourceDirectory, "SocialScreens.jsx"), "utf8");
  assert.match(socialScreens, /preload="none"/);
  assert.doesNotMatch(socialScreens, /<video[^>]+(?:preload="(?!none")[^>]+>?)/);
});

test("community Feed exposes a scoped creation FAB without changing bottom navigation destinations", () => {
  const socialScreens = readFileSync(path.join(sourceDirectory, "SocialScreens.jsx"), "utf8");
  const mobileNavigation = readFileSync(path.join(sourceDirectory, "MobileNavigation.jsx"), "utf8");
  assert.match(socialScreens, /feed-create-fab/);
  assert.match(socialScreens, /feed-create-menu/);
  assert.match(socialScreens, /Publicação no Feed/);
  assert.match(socialScreens, /Criar Story/);
  assert.match(socialScreens, /Criar Reel/);
  assert.match(socialScreens, /Adicionar Foto\/Vídeo/);
  assert.match(socialScreens, /FeedComposerDialog/);
  assert.match(mobileNavigation, /MOBILE_PRIMARY_DESTINATIONS/);
  assert.doesNotMatch(socialScreens, /bottom-nav-item/);
});
