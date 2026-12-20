import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { test } from "node:test";
import { FORTALFY_VISUAL_ASSETS, FORTALFY_WORKOUT_ASSETS } from "./visualAssets.js";

test("registered Fortalfy assets resolve to local files with dimensions and source details", async () => {
  for (const asset of [...Object.values(FORTALFY_VISUAL_ASSETS), ...Object.values(FORTALFY_WORKOUT_ASSETS)]) {
    assert.ok(asset.width > 0 && asset.height > 0);
    assert.equal(typeof asset.alt, "string");
    if (asset.source) {
      assert.ok(asset.alt);
      assert.equal(asset.source, "Unsplash");
      assert.equal(asset.license, "Unsplash License");
      assert.match(asset.sourceUrl, /^https:\/\/(?:unsplash\.com|images\.unsplash\.com)\//);
    }
    await access(new URL(`../public/${asset.src.replace(/^\//, "")}`, import.meta.url));
  }
});
