const assert = require('node:assert/strict')
const { formatRecord } = require('./readiness-record')
const { parseReadiness, evaluateTarget } = require('./check-publish-readiness')
const articleHash = 'a'.repeat(40)
const input = { articleHash, loops: 0, reviewedAt: '2026-12-25T00:00:00Z',
  humanized: true, readthrough: true, verifiedReview: true, must: 0, high: 1 }
const build = changes => formatRecord({ ...input, ...changes }, articleHash)
const fields = changes => parseReadiness(build(changes))
assert.equal(fields().mustHigh, '1')
assert.equal(fields().verified, 'true')
assert.equal(fields({ must: 1 }).mustHigh, '2')
assert.equal(fields({ must: 1 }).blocked, 'true')
assert.equal(fields({ readthrough: false }).blocked, 'true')
assert.equal(fields({ humanized: false }).blocked, "unknown")
assert.equal(fields({ humanized: false }).verified, 'false')
assert.equal(fields({ verifiedReview: false }).blocked, 'unknown')
assert.equal(fields({ verifiedReview: false, must: 1 }).blocked, 'true')
for (const change of [{ articleHash: 'b'.repeat(40) }, { must: -1 }, { high: null },
  { loops: 0.5 }, { readthrough: 'false' }, { verifiedReview: undefined },
  { reviewedAt: 'now' }, { blocked: false }]) assert.throws(() => build(change))
const status = changes => evaluateTarget({ slug: 'fixture', hasReviewFile: true,
  articleHash, readiness: fields(changes) }).status
assert.equal(status(), 'ok')
assert.equal(status({ must: 1 }), 'blocked')

// Exercise the stdin/stdout contract without modifying repository articles.
const { spawnSync, execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const cwd = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'record-'))
try {
  fs.mkdirSync(path.join(cwd, 'articles'))
  const file = path.join(cwd, 'articles/sample.md')
  fs.writeFileSync(file, 'reviewed')
  const hash = execFileSync('git', ['hash-object', file], { encoding: 'utf8' }).trim()
  const run = () => spawnSync(process.execPath, [require.resolve('./readiness-record'), 'sample'],
    { cwd, input: JSON.stringify({ ...input, articleHash: hash }), encoding: 'utf8' })
  const result = run()
  assert.equal(result.status, 0, result.stderr)
  assert.equal(parseReadiness(result.stdout).articleHash, hash)
  fs.writeFileSync(file, 'changed')
  const stale = run()
  assert.notEqual(stale.status, 0)
  assert.equal(stale.stdout, '')
} finally {
  fs.rmSync(cwd, { recursive: true, force: true })
}
console.log('readiness-record: PASS')
