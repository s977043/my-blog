#!/usr/bin/env node
// Check: 本番依存の high / critical 勧告を、期限付きの例外を除いて失敗させる。
//
// ■ 背景
//   domutils <=4.0.2 の勧告（2026-12-22 公開）は修正版が 4.1.0 以降しかなく、4 系へ上げると
//   cheerio-select 2.1.0（最新）が使う isTag が無くなり `npm run preview` が壊れる。
//   上流が対応するまで、下の high 2 件だけを期限付きで除外する（残る 4 件は moderate）。
//
// ■ 判定
//   - EXCEPTIONS に無い high / critical があれば exit 1
//   - EXPIRES を過ぎると例外は無効になり exit 1。延長する前に cheerio / zenn-cli の更新を確認する
//   - audit の結果を読めないときは exit 1
//
// ■ 使い方
//   npm run check:audit
//   npm run test:audit

const { spawnSync } = require("child_process");

const LABEL = "[check:audit]";
const EXPIRES = "2027-01-22T00:00:00+09:00";
const EXCEPTIONS = [
  "GHSA-42h4-gpjh-8xhf",
  "GHSA-67qx-9g9r-35qr",
];

// 間接的に影響を受けるパッケージの via は名前の文字列で、勧告の本体は
// 元のパッケージにオブジェクトとして現れるので、オブジェクトだけを集める。
function evaluate(report, now) {
  if (!report || typeof report.vulnerabilities !== "object") {
    throw new Error("npm audit の結果に vulnerabilities がありません");
  }
  const expired = now >= Date.parse(EXPIRES);
  const blocked = new Map();
  const ignored = new Set();
  for (const { via } of Object.values(report.vulnerabilities)) {
    for (const adv of via) {
      if (typeof adv !== "object" || !["high", "critical"].includes(adv.severity)) continue;
      const id = String(adv.url).split("/").pop();
      if (!expired && EXCEPTIONS.includes(id)) ignored.add(id);
      else blocked.set(id, `${adv.name}: ${adv.title} (${adv.url})`);
    }
  }
  return { expired, blocked: [...blocked.values()], ignored: [...ignored] };
}

function main() {
  const res = spawnSync("npm", ["audit", "--json", "--omit=dev"], {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  const { expired, blocked, ignored } = evaluate(JSON.parse(res.stdout), Date.now());
  if (ignored.length) console.log(`${LABEL} 除外中（${EXPIRES} まで）: ${ignored.join(", ")}`);
  if (!blocked.length) {
    console.log(`${LABEL} OK`);
    return 0;
  }
  if (expired) console.error(`${LABEL} 例外は ${EXPIRES} で期限切れです`);
  for (const line of blocked) console.error(`${LABEL} ${line}`);
  return 1;
}

function selfTest() {
  const assert = require("assert");
  const report = (id, severity = "high") => ({
    vulnerabilities: {
      a: { via: [{ name: "a", title: "t", severity, url: `https://github.com/advisories/${id}` }] },
      b: { via: ["a"] },
    },
  });
  const before = Date.parse(EXPIRES) - 1;
  assert.strictEqual(evaluate(report(EXCEPTIONS[0]), before).blocked.length, 0);
  assert.strictEqual(evaluate(report(EXCEPTIONS[0]), before + 1).blocked.length, 1);
  assert.strictEqual(evaluate(report("GHSA-new"), before).blocked.length, 1);
  assert.strictEqual(evaluate(report("GHSA-new", "critical"), before).blocked.length, 1);
  assert.strictEqual(evaluate(report("GHSA-new", "moderate"), before).blocked.length, 0);
  assert.throws(() => evaluate({ error: {} }, before));
  console.log(`${LABEL} self-test OK`);
}

if (require.main === module) {
  if (process.argv.includes("--self-test")) selfTest();
  else {
    try {
      process.exit(main());
    } catch (e) {
      console.error(`${LABEL} ${e.message}`);
      process.exit(1);
    }
  }
}
