import assert from "node:assert/strict";
import test from "node:test";
import {
  ACTIVITY_DESTINATIONS, COMMUNITY_DESTINATIONS, filterMoreGroups,
  getMobilePrimaryDestination, MOBILE_PRIMARY_DESTINATIONS, MORE_GROUPS,
} from "../src/mobileNavigationData.js";

test("mobile primary navigation has the five requested destinations in order", () => {
  assert.deepEqual(MOBILE_PRIMARY_DESTINATIONS.map(({ label, to }) => [label, to]), [
    ["Início", "/home"],
    ["Treinos", "/workout"],
    ["Cardápio", "/nutrition"],
    ["Comunidade", "/community"],
    ["Mais", "/more"],
  ]);
});

test("module routes keep the matching primary destination active", () => {
  assert.equal(getMobilePrimaryDestination("/feed"), "/community");
  assert.equal(getMobilePrimaryDestination("/partner/gym/partner-123"), "/more");
  assert.equal(getMobilePrimaryDestination("/settings/notifications"), "/more");
  assert.equal(getMobilePrimaryDestination("/nutrition"), "/nutrition");
  assert.equal(getMobilePrimaryDestination("/unrecognized"), "/home");
});

test("activity hub links to the core routine surfaces", () => {
  assert.deepEqual(ACTIVITY_DESTINATIONS.map(({ to }) => to), [
    "/workout",
    "/nutrition",
    "/progress",
  ]);
  assert.equal(ACTIVITY_DESTINATIONS.find(({ to }) => to === "/nutrition").label, "Cardápio");
});

test("community hub exposes each existing social destination exactly once", () => {
  assert.deepEqual(COMMUNITY_DESTINATIONS.map(({ label, to }) => [label, to]), [
    ["Feed", "/feed"],
    ["FortalReels", "/reels"],
    ["Fortal Comunidades", "/communities"],
    ["Fortal Desafios", "/challenges"],
    ["Pessoas", "/people"],
    ["Mensagens", "/messages"],
    ["Ao vivo", "/live"],
  ]);
});

test("More search matches names and normalized synonyms without duplicating destinations", () => {
  const personal = filterMoreGroups(MORE_GROUPS, "coach");
  assert.deepEqual(personal.flatMap(group => group.items.map(item => item.to)), ["/partner/personal"]);

  const nutrition = filterMoreGroups(MORE_GROUPS, "nutri");
  assert.deepEqual(nutrition.flatMap(group => group.items.map(item => item.to)), ["/partner/nutritionist"]);

  const academy = filterMoreGroups(MORE_GROUPS, "academia");
  assert.deepEqual(academy.flatMap(group => group.items.map(item => item.to)), ["/partner/gym", "/academy", "/pass"]);

  assert.equal(new Set(MORE_GROUPS.flatMap(group => group.items.map(item => item.to))).size,
    MORE_GROUPS.flatMap(group => group.items).length);
});

test("FortalShop navigation does not advertise a commercial cart in catalog mode", () => {
  const destinations = MORE_GROUPS.flatMap(group => group.items);
  assert.ok(destinations.some(item => item.to === "/shop" && item.label === "Loja"));
  assert.ok(destinations.every(item => item.to !== "/cart"));
});
