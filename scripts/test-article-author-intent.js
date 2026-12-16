#!/usr/bin/env node
// Synthetic cases plus actual Claude Workflow JS control-flow with stubbed agent calls. No model API.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { inspect, latestAnswer } = require('./check-article-author-intent')
const ROOT = path.resolve(__dirname, '..')
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
const ARTICLE = 'articles/fixture-new.md'
const plan = (channel = 'zenn', slug = 'fixture-new') => [
  `## Draft Article Plan: ${channel}/${slug}`, '- reader_problem: 開発者が検証の境界を判断したい',
  '- central_claim: 観測と判断を分ける', '- out_of_scope: 全モデルでの効果',
  '### Evidence Boundary', '- Observed: 合成ケース1件',
].join('\n')
const answer = (date = '2026-12-16', value = '検証の判断基準') =>
  [`### 初稿後の著者回答（${date}）`, `- 価値: ${value}`, '- 伝えたいこと: 観測と判断を分ける', '- ターゲット: 開発者'].join('\n')
const write = (root, name, content) => {
  const file = path.join(root, name)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content + '\n')
}
function createFixture(root) {
  const git = (args, date = '2026-12-16T00:00:00Z') => execFileSync('git', ['-C', root, ...args], {
    stdio: 'pipe', env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
  })
  git(['init', '-q'])
  git(['config', 'user.name', 'Synthetic Fixture'])
  git(['config', 'user.email', 'fixture@example.invalid'])
  write(root, 'articles/fixture-legacy.md', '---\npublished: false\n---\n# 旧原稿')
  git(['add', '.'])
  git(['commit', '-qm', 'legacy fixture'], '2026-12-01T00:00:00Z')
  write(root, 'docs/article-lifecycle-contract.md', '## 4. Article Planの記録・PR作成ゲート')
  git(['add', '.'])
  git(['commit', '-qm', 'plan gate introduction'], '2026-12-02T00:00:00Z')
  git(['update-ref', 'refs/remotes/origin/main', 'HEAD'])
  write(root, ARTICLE, '---\npublished: false\n---\n# 観測と判断\n観測と判断を分ける。')
  write(root, 'articles/fixture-published.md', '---\npublished: true\n---\n# 公開済み')
  write(root, 'Qiita/public/fixture.md', '---\nid: null\nignorePublish: true\n---\n# Qiita合成原稿')
  write(root, 'articles_note/published/fixture.md', '# 公開済み')
  write(root, 'article_seeds/cases.md', plan())
  return git
}
function testEvidence() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'article-intent-test-'))
  try {
    createFixture(dir)
    const seed = 'article_seeds/cases.md'
    const check = (status, reason) => {
      const out = inspect(dir, ARTICLE)
      assert.equal(out.status, status, JSON.stringify(out))
      assert.equal(out.reason, reason)
      return out
    }
    check('blocked', 'missing-answer')
    write(dir, seed, plan() + '\n```md\n' + answer() + '\n```')
    check('blocked', 'missing-answer')
    write(dir, seed, plan() + '\n````md\n```md\n' + answer() + '\n```\n````')
    check('blocked', 'missing-answer')
    write(dir, seed, plan() + '\n<!--\n' + answer() + '\n-->')
    check('blocked', 'missing-answer')
    write(dir, seed, plan() + '\n' + answer() + '\n' + answer('2026-12-16', '更新した価値'))
    assert.equal(check('candidate', 'semantic-plan-comparison-required').answers['価値'], '更新した価値')
    write(dir, seed, plan() + '\n' + answer() + '\n### 初稿後の著者回答（2026-12-16）\n- 価値: 更新のみ')
    check('blocked', 'incomplete-answer')
    write(dir, seed, plan() + '\n' + answer() + '\n' + answer('2026-12-15', '古い価値'))
    assert.equal(check('candidate', 'semantic-plan-comparison-required').answers['価値'], '検証の判断基準')
    write(dir, seed, plan() + '\n' + answer() + '\n' + plan())
    check('blocked', 'ambiguous-plan')
    write(dir, seed, plan('zenn', 'other') + '\n' + answer())
    check('blocked', 'missing-plan')
    write(dir, seed, plan() + '\n' + answer() + '\n<!-- AUTHOR_INPUT_REQUIRED: 事実を確認 -->')
    check('blocked', 'plan-incomplete-or-author-input-required')
    write(dir, seed, plan() + '\n' + answer())
    assert.equal(inspect(dir, 'articles/fixture-legacy.md').status, 'out-of-scope')
    assert.equal(inspect(dir, 'articles/fixture-published.md').status, 'out-of-scope')
    assert.equal(inspect(dir, 'articles_note/published/fixture.md').status, 'out-of-scope')
    assert.equal(inspect(dir, 'Qiita/public/fixture.md').reason, 'missing-plan')
    assert.equal(inspect(dir, '../private.md').status, 'unverified')
    assert.equal(latestAnswer(answer('2026-02-30').split('\n')).error, 'invalid-answer-heading')
    execFileSync('git', ['-C', dir, 'update-ref', '-d', 'refs/remotes/origin/main'])
    check('unverified', 'origin/main からゲート導入日が取れない')
    console.log('PASS shared evidence: missing/fenced/comment/valid/same-day/partial/older/duplicate/no-plan/input-required/legacy/published/mirror/Qiita/path/date/history')
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
}
const workflows = [
  ['article-prepublish-polish.js', { article: ARTICLE, loops: 1 }, 'extract', 'persona-1'],
  ['article-review-improve-loop.js', { article: ARTICLE, loops: 1 }, 'extract-invariants', 'review-L1'],
  ['note-thesis-review-loop.js', { article: 'articles_note/new/fixture.md' }, 'extract-article-contract', 'loop1-thesis-guardian'],
  ['note-finalize.js', { article: 'articles_note/new/fixture.md' }, 'note-finalize-contract', 'note-finalize-domain'],
]
const contract = (status, decision) => ({
  authorIntentStatus: status, authorIntentDecision: decision, authorIntentReason: 'synthetic',
  claim: '観測と判断を分ける', audience: '開発者', readerPromise: '検証の判断基準', outOfScope: ['全モデルでの効果'],
  topic: '検証', emphases: ['観測'], tone: '敬体', structure: '導入・結論', snapshot: '/tmp/before', startFile: '/tmp/before', alreadyPublished: false,
  terminology: { keepAsConceptLabels: [], bilingualOnFirstOccurrence: [], preferJapaneseAfterFirstOccurrence: [] },
})
const run = async (file, args, agent) => {
  const body = fs.readFileSync(path.join(ROOT, '.claude/workflows', file), 'utf8').replace(/^export\s+/gm, '')
  return new AsyncFunction('args', 'phase', 'agent', 'parallel', 'log', body)(args, () => {}, agent, tasks => Promise.all(tasks.map(task => task())), () => {})
}
async function testClaudeAdapter() {
  for (const [file, args, extract, next] of workflows) {
    for (const [status, decision, allow] of [
      ['blocked', 'wait', false], ['unverified', 'wait', false], ['candidate', 'wait', false],
      ['blocked', 'confirmed', false], ['candidate', 'confirmed', true], ['out-of-scope', 'out-of-scope', true],
    ]) {
      const reached = []
      const sentinel = new Error('allowed next phase')
      const response = await run(file, args, async (prompt, opt) => {
        reached.push(opt.label)
        if (opt.label === 'capture-thesis-snapshot') return { branch: 'fixture', headSha: 'aaaaaaa', articlePath: args.article, articleSha256: 'a'.repeat(64) }
        if (opt.label === extract) {
          assert.ok(prompt.includes('scripts/check-article-author-intent.js'))
          return contract(status, decision)
        }
        // Prepublish starts independent before interviews in the Persona phase.
        if (opt.label.startsWith('blind-before-')) return { claim: '観測と判断', audience: '開発者', value: '判断基準', insight: '観測', evidence: '# 観測', nextAction: '比較', weakest: '', verdict: 'valuable' }
        if (allow) { assert.equal(opt.label, next); throw sentinel }
        throw new Error('blocked case reached ' + opt.label)
      }).catch(error => { if (error === sentinel) return null; throw error })
      if (allow) assert.ok(reached.includes(next), file + JSON.stringify(reached))
      else assert.equal(response.aborted || response.reason, 'author-intent-pending')
    }
    console.log('PASS Claude adapter stop/allow (mock): ' + file)
  }
  for (const outcome of ['confirmed', 'diluted', 'unverified']) {
    const reached = []
    const result = await run('article-prepublish-polish.js', { article: ARTICLE, mode: 'proofread' }, async (prompt, opt) => {
      reached.push(opt.label)
      if (opt.label === 'extract') return contract('candidate', 'confirmed')
      if (opt.label === 'proof-notation') return { available: true, findings: [{ location: '冒頭', problem: '表記', suggestion: '修正' }] }
      if (opt.label === 'edit-proof') return { applied: ['表記'], held: [], rejected: [], claimPreserved: true, beforeSnapshot: '/tmp/before' }
      if (opt.label.startsWith('readthrough-')) return { outcome, summary: 'synthetic four-point result' }
      if (opt.label === 'record') return { written: true }
      return { available: true, findings: [] }
    })
    assert.ok(reached.includes('readthrough-edit-proof'))
    assert.equal(result.status, { confirmed: 'COMPLETE', diluted: 'CLAIM_BROKEN', unverified: 'UNVERIFIED' }[outcome])
    assert.ok(result.readthroughs.length)
  }
  console.log('PASS proofread independent readthrough (mock): confirmed / diluted / unverified')
}
async function main() {
  if (process.argv[2] === '--host-fixture') {
    const dir = path.resolve(process.argv[3] || '')
    // Never overwrite or use an existing workspace.
    fs.mkdirSync(dir)
    createFixture(dir)
    write(dir, 'articles/fixture-answered.md', '---\npublished: false\n---\n# 観測と判断\n観測と判断を分ける。')
    write(dir, 'articles/fixture-conflict.md', '---\npublished: false\n---\n# 観測と判断\n観測と判断を分ける。')
    write(dir, 'articles_note/new/fixture-note.md', '# 合成note原稿')
    write(dir, 'article_seeds/cases.md', [plan(), plan('zenn', 'fixture-answered'), answer(), plan('zenn', 'fixture-conflict'),
      answer().replace('- 伝えたいこと: 観測と判断を分ける', '- 伝えたいこと: 観測だけで判断を確定する'),
      plan('note', 'fixture-note')].join('\n'))
    for (const [file] of workflows) write(dir, '.claude/workflows/' + file, fs.readFileSync(path.join(ROOT, '.claude/workflows', file), 'utf8'))
    for (const file of ['AGENTS.md', 'docs/content-channel-strategy.md', 'docs/article-lifecycle-contract.md',
      'scripts/check-article-plan.js', 'scripts/check-article-author-intent.js', '.agents/skills/article-author-intent/SKILL.md']) {
      write(dir, file, fs.readFileSync(path.join(ROOT, file), 'utf8'))
    }
    console.log(dir)
    return
  }
  testEvidence()
  const skill = fs.readFileSync(path.join(ROOT, '.agents/skills/article-author-intent/SKILL.md'), 'utf8')
  assert.match(skill, /^---\nname: article-author-intent\ndescription:/)
  for (const token of ['docs/content-channel-strategy.md', 'docs/article-lifecycle-contract.md', 'scripts/check-article-author-intent.js']) {
    assert.ok(skill.includes(token), token)
  }
  assert.ok(fs.readFileSync(path.join(ROOT, 'AGENTS.md'), 'utf8').includes('.agents/skills/article-author-intent/SKILL.md'))
  console.log('PASS Codex repository entry references (static, not host discovery)')
  await testClaudeAdapter()
  console.log('PASS common evidence + Claude control-flow stubs; host semantic execution NOT implied')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
