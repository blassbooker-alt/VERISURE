import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { test } from "node:test";
import { FORTALFY_VISUAL_ASSETS, FORTALFY_WORKOUT_ASSETS } from "./visualAssets.js";

test("registered Fortalfy assets resolve to local files and do not rely on stock-photo URLs", async () => {
  for (const asset of [...Object.values(FORTALFY_VISUAL_ASSETS), ...Object.values(FORTALFY_WORKOUT_ASSETS)]) {
    assert.ok(asset.width > 0 && asset.height > 0);
    assert.equal(typeof asset.alt, "string");
    assert.ok(asset.alt || asset.decorative);
    assert.notEqual(asset.source, "Unsplash");
    assert.doesNotMatch(asset.src, /^https?:\/\//);
    await access(new URL(`../public/${asset.src.replace(/^\//, "")}`, import.meta.url));
  }
});
