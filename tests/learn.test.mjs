import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../learn.html", import.meta.url), "utf8");

test("32 lessons ship without teacher answers", () => {
  const lessons = JSON.parse(html.match(/^const L=([\s\S]*?\]);$/m)[1]);
  assert.equal(lessons.length, 32);
  assert.ok(lessons.every((l) => l.s.length === 8 && l.T === undefined && l.a.k === undefined));
  assert.ok(!html.includes("window.RA32_TEACHER=true"));
});
test("the page sends nothing to a server", () => {
  assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon/);
});
test("the home page and the build include learn.html", async () => {
  assert.match(await readFile(new URL("../index.html", import.meta.url), "utf8"), /href="\.\/learn\.html"/);
  assert.match(await readFile(new URL("../scripts/build.mjs", import.meta.url), "utf8"), /"learn\.html"/);
});
