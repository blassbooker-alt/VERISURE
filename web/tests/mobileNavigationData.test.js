import assert from "node:assert/strict";
import test from "node:test";
import {
  COMMUNITY_DESTINATIONS, filterMoreGroups, MOBILE_PRIMARY_DESTINATIONS, MORE_GROUPS,
} from "../src/mobileNavigationData.js";

test("mobile primary navigation has the five requested destinations in order", () => {
  assert.deepEqual(MOBILE_PRIMARY_DESTINATIONS.map(({ label, to }) => [label, to]), [
    ["Início", "/home"],
    ["Treinos", "/workout"],
    ["Nutrição", "/nutrition"],
    ["Comunidade", "/community"],
    ["Mais", "/more"],
  ]);
});

test("community hub exposes each existing social destination exactly once", () => {
  assert.deepEqual(COMMUNITY_DESTINATIONS.map(({ label, to }) => [label, to]), [
    ["Feed", "/feed"],
    ["FortalReels", "/reels"],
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
