import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { after, before, test } from "node:test";
import { createCatalog } from "./server.mjs";

const manifest = JSON.parse(readFileSync(new URL("../data/catalog.json", import.meta.url)));
let server, base;
before(async () => {
  server = await new Promise(resolve => {
    const instance = createCatalog().listen(0, "127.0.0.1", () => resolve(instance));
  });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise(resolve => server.close(resolve)));

test("published records align with held-out measurement rows and local images", async () => {
  const publicRows = await (await fetch(base + "/specimens")).json();
  assert.equal(publicRows.length, manifest.length);
  assert.equal(new Set(publicRows.map(row => row.id)).size, manifest.length);
  for (const specimen of manifest) {
    const expected = "EJ-" + createHash("sha256").update(specimen.source_key).digest("hex").slice(0, 12).toUpperCase();
    assert.equal(specimen.id, expected);
    assert.ok(["ME-DB2", "SG-DB1", "SG-DB2"].includes(specimen.eruption));
    assert.ok(existsSync(new URL("../frontend/public" + specimen.image, import.meta.url)));
    const published = await (await fetch(base + "/specimens/" + specimen.id)).json();
    assert.deepEqual(published, publicRows.find(row => row.id === specimen.id));
    assert.ok(!("source_key" in published || "archive_path" in published));
  }
});
test("filtering, empty lists and unavailable IDs", async () => {
  const merapi = await (await fetch(base + "/specimens?volcano=Merapi")).json();
  assert.ok(merapi.length && merapi.every(row => row.volcano === "Merapi"));
  assert.deepEqual(await (await fetch(base + "/specimens?volcano=unknown")).json(), []);
  assert.equal((await fetch(base + "/specimens/unknown")).status, 404);
});
