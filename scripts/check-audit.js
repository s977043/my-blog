#!/usr/bin/env node
// Check: 本番依存の high / critical 勧告を、期限付きの例外を除いて失敗させる。
//
// ■ 背景
//   domutils <=4.0.2 の勧告（2026-12-22 公開）は修正版が 4.1.0 以降しかなく、4 系へ上げると
//   cheerio-select 2.1.0（最新）が使う isTag が無くなり `npm run preview` が壊れる。
//   上流が対応するまで、下の high 2 件だけを期限付きで除外する（残る 4 件は moderate）。
//
// ■ 判定
//   - high の例外は domutils の指定勧告URLだけに限定し、critical は常に exit 1
//   - EXPIRES を過ぎると例外は無効になり exit 1。延長する前に cheerio / zenn-cli の更新を確認する
//   - 有効な例外が残り7日以内なら、CI warningで期限前の再評価を促す（判定は変更しない）
//   - audit の実行失敗・不正な v2 レポート・勧告の参照不整合は exit 1
//
// ■ 使い方
//   npm run check:audit
//   npm run test:audit

const { spawnSync } = require("child_process");

const LABEL = "[check:audit]";
const EXPIRES = "2027-01-22T00:00:00+09:00";
const EXPIRY_WARNING_MS = 7 * 24 * 60 * 60 * 1000;
const ADVISORY_PREFIX = "https://github.com/advisories/";
const EXCEPTIONS = [
  "GHSA-42h4-gpjh-8xhf",
  "GHSA-67qx-9g9r-35qr",
];
const SEVERITIES = ["info", "low", "moderate", "high", "critical"];

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function invalid(reason) {
  throw new Error(`npm audit v2 の結果が不正です: ${reason}`);
}

// npm audit v2 の判定に必要なフィールドだけを検証する。
// 間接勧告の via はパッケージ名。同一勧告が複数経路に現れても severity を落とさない。
// 循環を含む経路でも、実勧告から逆向きに severity を伝播して参照の整合性を確認する。
function validate(report) {
  if (!isRecord(report) || report.auditReportVersion !== 2 || Object.hasOwn(report, "error") ||
      !isRecord(report.vulnerabilities) || !isRecord(report.metadata) ||
      !isRecord(report.metadata.vulnerabilities)) invalid("schema");
  const rows = new Map(Object.entries(report.vulnerabilities));
  const counts = Object.fromEntries(SEVERITIES.map(severity => [severity, 0]));
  const dependents = new Map([...rows.keys()].map(name => [name, []]));
  const reachable = new Map();
  const directRanks = new Map();
  const queue = [];
  const advisories = [];

  for (const [name, row] of rows) {
    if (!isRecord(row) || row.name !== name || !SEVERITIES.includes(row.severity) ||
        !Array.isArray(row.via) || row.via.length === 0) invalid(`row: ${name}`);
    counts[row.severity]++;
    let rank = -1;
    let mask = 0;
    for (const adv of row.via) {
      if (typeof adv === "string") {
        if (!rows.has(adv)) invalid(`unresolved via: ${name}`);
        dependents.get(adv).push(name);
        continue;
      }
      if (!isRecord(adv) || adv.name !== name || typeof adv.title !== "string" ||
          !adv.title.trim() || typeof adv.url !== "string" ||
          !SEVERITIES.includes(adv.severity)) invalid(`advisory: ${name}`);
      let url;
      try { url = new URL(adv.url); } catch { invalid(`advisory URL: ${name}`); }
      if (url.protocol !== "https:" && url.protocol !== "http:") invalid(`advisory URL: ${name}`);
      const index = SEVERITIES.indexOf(adv.severity);
      rank = Math.max(rank, index);
      mask |= 1 << index;
      advisories.push(adv);
    }
    reachable.set(name, mask);
    directRanks.set(name, rank);
    if (mask) queue.push(name);
  }

  for (let i = 0; i < queue.length; i++) {
    const name = queue[i];
    for (const dependent of dependents.get(name)) {
      const previous = reachable.get(dependent);
      const upper = (1 << (SEVERITIES.indexOf(rows.get(dependent).severity) + 1)) - 1;
      const next = previous | (reachable.get(name) & upper);
      if (previous === next) continue;
      reachable.set(dependent, next);
      queue.push(dependent);
    }
  }
  for (const [name, row] of rows) {
    // via の文字列は個々のメタ勧告ではなく依存パッケージ名のみ。
    // 同じ依存元に複数の勧告がある場合、上流の最大 severity と一致しない正当な行がある。
    const declared = SEVERITIES.indexOf(row.severity);
    if (directRanks.get(name) > declared || !(reachable.get(name) & (1 << declared))) invalid(`severity/via: ${name}`);
  }
  const summary = report.metadata.vulnerabilities;
  for (const severity of SEVERITIES) {
    if (summary[severity] !== counts[severity]) invalid(`metadata: ${severity}`);
  }
  if (summary.total !== rows.size) invalid("metadata: total");
  return advisories;
}

function evaluate(report, now) {
  if (!Number.isFinite(now)) invalid("clock");
  const advisories = validate(report);
  const expired = now >= Date.parse(EXPIRES);
  const blocked = new Map();
  const ignored = new Set();
  for (const adv of advisories) {
    if (!["high", "critical"].includes(adv.severity)) continue;
    const id = EXCEPTIONS.find(id => adv.url === ADVISORY_PREFIX + id);
    if (!expired && adv.severity === "high" && adv.name === "domutils" && id) ignored.add(id);
    else blocked.set(`${adv.name}:${adv.url}`, `${adv.name}: ${adv.title} (${adv.url})`);
  }
  const expiringSoon = ignored.size > 0 && !expired && Date.parse(EXPIRES) - now <= EXPIRY_WARNING_MS;
  return { expired, expiringSoon, blocked: [...blocked.values()], ignored: [...ignored] };
}

function evaluateProcess(res, now) {
  // npm audit は脆弱性検出時も status 1 を返す。正常な v2 report の場合だけ判定する。
  if (res.error || res.signal || ![0, 1].includes(res.status) ||
      typeof res.stdout !== "string") throw new Error("npm audit の実行に失敗しました");
  const report = JSON.parse(res.stdout);
  const result = evaluate(report, now);
  if (res.status === 1 && report.metadata.vulnerabilities.total === 0) {
    throw new Error("npm audit の終了コードと結果が不整合です");
  }
  return result;
}

function reportResult({ expired, expiringSoon, blocked, ignored }, githubActions, output = console) {
  if (ignored.length) output.log(`${LABEL} 除外中（${EXPIRES} まで）: ${ignored.join(", ")}`);
  if (expiringSoon) {
    const message = `${LABEL} 例外期限が7日以内です（${EXPIRES}）。上流更新・互換性を再評価してください: ${ignored.join(", ")}`;
    if (githubActions) output.log(`::warning title=Dependency audit exception expiring::${message}`);
    else output.warn(message);
  }
  if (!blocked.length) {
    output.log(`${LABEL} OK`);
    return 0;
  }
  if (expired) output.error(`${LABEL} 例外は ${EXPIRES} で期限切れです`);
  for (const line of blocked) output.error(`${LABEL} ${line}`);
  return 1;
}

function main() {
  const res = spawnSync("npm", ["audit", "--json", "--omit=dev"], {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  return reportResult(evaluateProcess(res, Date.now()), process.env.GITHUB_ACTIONS === "true");
}

function selfTest() {
  const assert = require("node:assert/strict");
  function report(id, severity = "high", name = "domutils", url = ADVISORY_PREFIX + id) {
    const counts = Object.fromEntries(SEVERITIES.map(s => [s, s === severity ? 2 : 0]));
    return {
      auditReportVersion: 2,
      vulnerabilities: {
        [name]: { name, severity, via: [{ name, title: "t", severity, url }] },
        b: { name: "b", severity, via: [name] },
      },
      metadata: { vulnerabilities: { ...counts, total: 2 } },
    };
  }
  const before = Date.parse(EXPIRES) - 1;
  const allowed = report(EXCEPTIONS[0]);
  const clean = {
    auditReportVersion: 2,
    vulnerabilities: {},
    metadata: { vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 } },
  };
  assert.equal(evaluate(clean, before).blocked.length, 0);
  const warningStart = Date.parse(EXPIRES) - 7 * 24 * 60 * 60 * 1000;
  assert.equal(evaluate(allowed, warningStart - 1).expiringSoon, false);
  assert.equal(evaluate(allowed, warningStart).expiringSoon, true);
  assert.equal(evaluate(allowed, before).expiringSoon, true);
  assert.equal(evaluate(allowed, before + 1).expiringSoon, false);
  assert.equal(evaluate(clean, before).expiringSoon, false);
  assert.equal(evaluate(report(EXCEPTIONS[0], "critical"), before).expiringSoon, false);
  assert.equal(evaluate(report("GHSA-new"), before).expiringSoon, false);
  assert.equal(evaluate(allowed, warningStart).blocked.length, 0);
  function capture(result, githubActions) {
    const logs = { log: [], warn: [], error: [] };
    const output = Object.fromEntries(Object.keys(logs).map(key => [key, line => logs[key].push(line)]));
    return { code: reportResult(result, githubActions, output), logs };
  }
  const soon = evaluate(allowed, warningStart);
  const github = capture(soon, true);
  assert.equal(github.code, 0);
  assert.equal(github.logs.log.filter(line => line.startsWith("::warning title=Dependency audit exception expiring::")).length, 1);
  assert.equal(github.logs.warn.length, 0);
  const local = capture(soon, false);
  assert.equal(local.code, 0);
  assert.equal(local.logs.warn.length, 1);
  assert.ok(local.logs.warn[0].includes(EXPIRES));
  assert.ok(local.logs.warn[0].includes(EXCEPTIONS[0]));
  assert.equal(capture(evaluate(allowed, warningStart - 1), true).logs.log.some(line => line.startsWith("::warning")), false);
  assert.equal(capture(evaluate(allowed, before + 1), true).code, 1);
  assert.equal(capture(evaluate(clean, before), true).logs.log.some(line => line.startsWith("::warning")), false);
  assert.throws(() => evaluate(clean, NaN));
  for (const id of EXCEPTIONS) {
    assert.deepEqual(evaluate(report(id), before).ignored, [id]);
    assert.equal(evaluate(report(id), before + 1).blocked.length, 1);
    assert.equal(evaluate(report(id, "critical"), before).blocked.length, 1);
  }
  assert.equal(evaluate(report("GHSA-new"), before).blocked.length, 1);
  assert.equal(evaluate(report("GHSA-new", "critical"), before).blocked.length, 1);
  assert.equal(evaluate(report("GHSA-new", "moderate"), before).blocked.length, 0);
  assert.equal(evaluate(report(EXCEPTIONS[0], "high", "other"), before).blocked.length, 1);
  assert.equal(evaluate(report(EXCEPTIONS[0], "high", "domutils", "https://example.test/" + EXCEPTIONS[0]), before).blocked.length, 1);

  for (const malformed of [
    null, {}, { error: {} }, { ...clean, auditReportVersion: 1 },
    { ...clean, vulnerabilities: [] }, { ...clean, vulnerabilities: null },
    { ...clean, error: {} }, { ...clean, error: null }, { ...clean, metadata: null },
  ]) assert.throws(() => evaluate(malformed, before));

  for (const mutate of [
    r => { r.vulnerabilities.domutils.via = []; },
    r => { r.vulnerabilities.domutils.via = ["b"]; }, // 循環のみ
    r => { r.vulnerabilities.b.via = ["missing"]; },
    r => { r.vulnerabilities.domutils.via[0] = null; },
    r => { r.vulnerabilities.domutils.via[0].severity = "unknown"; },
    r => { r.vulnerabilities.domutils.via[0].name = "other"; },
    r => { r.vulnerabilities.domutils.via[0].url = "not-url"; },
    r => { r.vulnerabilities.domutils.via[0].url = "file:///tmp/advisory"; },
    r => { r.vulnerabilities.b.severity = "moderate"; r.metadata.vulnerabilities.high--; r.metadata.vulnerabilities.moderate++; },
    r => { r.vulnerabilities.b.severity = "critical"; r.metadata.vulnerabilities.high--; r.metadata.vulnerabilities.critical++; },
    r => { r.metadata.vulnerabilities.high = 0; },
    r => { r.metadata.vulnerabilities.total = 0; },
  ]) {
    const malformed = structuredClone(allowed);
    mutate(malformed);
    assert.throws(() => evaluate(malformed, before));
  }
  // npm v2 は依存元に複数の勧告がある場合、間接行の severity が低いことがある。
  const lowerMeta = structuredClone(allowed);
  lowerMeta.vulnerabilities.domutils.via.push({ name: "domutils", title: "moderate", severity: "moderate", url: ADVISORY_PREFIX + "GHSA-moderate" });
  lowerMeta.vulnerabilities.b.severity = "moderate";
  lowerMeta.metadata.vulnerabilities.high--;
  lowerMeta.metadata.vulnerabilities.moderate++;
  assert.deepEqual(evaluate(lowerMeta, before).ignored, [EXCEPTIONS[0]]);
  const downgraded = structuredClone(lowerMeta);
  downgraded.vulnerabilities.domutils.severity = "moderate";
  downgraded.metadata.vulnerabilities.high--;
  downgraded.metadata.vulnerabilities.moderate++;
  assert.throws(() => evaluate(downgraded, before));
  const invalidChain = structuredClone(lowerMeta);
  invalidChain.vulnerabilities.c = { name: "c", severity: "high", via: ["b"] };
  invalidChain.metadata.vulnerabilities.high++;
  invalidChain.metadata.vulnerabilities.total++;
  assert.throws(() => evaluate(invalidChain, before));
  const cycle = structuredClone(allowed);
  cycle.vulnerabilities.domutils.via.push("b");
  assert.deepEqual(evaluate(cycle, before).ignored, [EXCEPTIONS[0]]);
  const mixed = structuredClone(allowed);
  mixed.vulnerabilities.domutils.via.push({ name: "domutils", title: "new", severity: "high", url: ADVISORY_PREFIX + "GHSA-new" });
  assert.equal(evaluate(mixed, before).blocked.length, 1);
  const processResult = (report, status = 0) => ({ stdout: JSON.stringify(report), status, signal: null });
  assert.equal(evaluateProcess(processResult(clean), before).blocked.length, 0);
  assert.equal(evaluateProcess(processResult(allowed, 1), before).blocked.length, 0);
  assert.throws(() => evaluateProcess(processResult(clean, 1), before));
  assert.throws(() => evaluateProcess(processResult(clean, 2), before));
  assert.throws(() => evaluateProcess({ ...processResult(clean), signal: "SIGTERM" }, before));
  assert.throws(() => evaluateProcess({ ...processResult(clean), error: new Error("ENOENT") }, before));
  assert.throws(() => evaluateProcess({ stdout: "{", status: 0 }, before));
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
