const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const test = require("node:test");

// Zenn CLI が実際に解決する依存を使う。バージョン番号は固定せず将来の更新を検証する。
const fromZenn = createRequire(require.resolve("zenn-cli/package.json"));
const cheerio = fromZenn("cheerio");
const markdown = fromZenn("zenn-markdown-html");

test("Zenn dependency: ordinary and positional selectors", () => {
  const $ = cheerio.load("<main><ul><li>A</li><li>B</li></ul><p><a href='#x'>link</a></p></main>");
  assert.equal($("li:first").text(), "A");
  assert.equal($("li").filter(":last").text(), "B");
  assert.equal($("main, ul").find("li").length, 2);
  assert.equal($("p a").attr("href"), "#x");
});

test("Zenn dependency: markdown rendering and HTML escaping", async () => {
  const render = markdown.default ?? markdown;
  const html = await render("# Heading\n\n- one\n- two\n\n[link](https://example.com)\n\n<script>alert(1)</script>");
  const $ = cheerio.load(html);
  assert.equal($("h1").text().trim(), "Heading");
  assert.equal($("h1").attr("id"), "heading");
  assert.deepEqual($("li").map((_, li) => $(li).text()).get(), ["one", "two"]);
  assert.equal($("a[href='https://example.com']").text(), "link");
  assert.equal($("script").length, 0);
  assert.ok($("p").last().text().includes("<script>alert(1)</script>"));
});
