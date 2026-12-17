#!/usr/bin/env node
// Synthetic cases plus actual Claude Workflow JS control-flow with stubbed agent calls. No model API.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { inspect, latestAnswer, answerOnlyDiff } = require('./check-article-author-intent')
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
// Git writes are restricted to fixture directories, including cleanup/negative cases.
function fixtureGit(root, args, date = '2026-12-16T00:00:00Z') {
  // Fixture-only isolation: do not inherit an enclosing worktree or global
  // signing/hooks/templates. Nothing here changes the user's Git configuration.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  return execFileSync('git', [
    '-C', root, '-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', '-c', 'init.templateDir=', ...args,
  ], {
    encoding: 'utf8', stdio: 'pipe', env: { ...env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
  })
}
function createFixture(root) {
  const git = (args, date) => fixtureGit(root, args, date)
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
function testAnswerOnlyDiff() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'article-intent-diff-'))
  try {
    const git = createFixture(dir)
    const seed = 'article_seeds/cases.md'
    const base = [plan(), '', plan('note', 'PRONI-fixture'), '', plan('zenn', 'other')].join('\n')
    write(dir, seed, base)
    git(['add', seed])
    git(['commit', '-qm', 'seed'])
    const check = (content, article, status, reason) => {
      write(dir, seed, content)
      const out = answerOnlyDiff(dir, article)
      assert.equal(out.status, status, JSON.stringify(out))
      assert.equal(out.reason, reason, JSON.stringify(out))
    }
    const withAnswer = (target, extra = '') => base.replace(target, target + '\n\n' + answer() + extra)
    const target = plan()
    check(base, ARTICLE, 'ok', 'no-seed-change')
    check(withAnswer(target), ARTICLE, 'ok', 'answer-section-only')
    check(withAnswer(target).replace('- central_claim: 観測と判断を分ける', '- central_claim: 書き換え'), ARTICLE, 'blocked', 'seed-lines-changed-or-removed')
    check(withAnswer(target).replace('- Observed: 合成ケース1件', '- Observed: 合成ケース1件\n- Observed: 追加'), ARTICLE, 'blocked', 'seed-change-outside-answer-section')
    check(base + '\n- 別Planの追記', ARTICLE, 'blocked', 'seed-change-outside-answer-section')
    write(dir, seed, withAnswer(target).replace('- central_claim: 観測と判断を分ける', '- central_claim: 先に stage した書き換え'))
    git(['add', seed])
    assert.equal(answerOnlyDiff(dir, ARTICLE).reason, 'seed-lines-changed-or-removed', 'staged rewrite')
    git(['reset', '-q', '--', seed])
    check(base + '\n\n' + plan('zenn', 'fixture-fresh'), 'articles/fixture-fresh.md', 'ok', 'plan-not-in-head')
    check(withAnswer(plan('note', 'PRONI-fixture')), 'articles_note/new/PRONI-fixture.md', 'blocked', 'proni-redaction-check-required')
    console.log('PASS Seed staging: answer-section additions only, no Plan edits, PRONI held for redaction check')
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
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
    write(dir, seed, plan().replace('- central_claim: 観測と判断を分ける\n', '') + '\n' + answer())
    check('blocked', 'plan-incomplete-or-author-input-required')
    write(dir, seed, plan() + '\n' + answer('2026-12-16', '未確認'))
    check('blocked', 'incomplete-answer')
    write(dir, seed, plan() + '\n' + answer() + '\n- 価値: 重複')
    check('blocked', 'incomplete-answer')
    write(dir, seed, plan() + '\n### 初稿後の著者回答（2026-12-16）\n### 別の節\n- 価値: a\n- 伝えたいこと: b\n- ターゲット: c')
    check('blocked', 'incomplete-answer')
    write(dir, seed, plan() + '\n' + answer())
    write(dir, 'Qiita/public/fixture-posted.md', '---\nid: 0123abcd\nignorePublish: false\n---\n# 投稿済み')
    assert.equal(inspect(dir, 'Qiita/public/fixture-posted.md').reason, 'published-or-note-mirror')
    write(dir, 'articles/README.md', '# README')
    assert.equal(inspect(dir, 'articles/README.md').reason, 'invalid-article-path')
    fs.symlinkSync(path.join(dir, ARTICLE), path.join(dir, 'articles/fixture-link.md'))
    assert.equal(inspect(dir, 'articles/fixture-link.md').reason, 'not-a-regular-repository-file')
    // On a case-insensitive file system the other casing opens the same draft; it must not read as legacy.
    assert.equal(inspect(dir, 'articles/Fixture-new.md').status, 'unverified')
    assert.equal(inspect(dir, 'articles/fixture-legacy.md').status, 'out-of-scope')
    assert.equal(inspect(dir, 'articles/fixture-published.md').status, 'out-of-scope')
    assert.equal(inspect(dir, 'articles_note/published/fixture.md').status, 'out-of-scope')
    assert.equal(inspect(dir, 'Qiita/public/fixture.md').reason, 'missing-plan')
    assert.equal(inspect(dir, '../private.md').status, 'unverified')
    assert.equal(latestAnswer(answer('2026-02-30').split('\n')).error, 'invalid-answer-heading')
    assert.equal(latestAnswer((answer('9999-12-31') + '\n' + answer('2026-12-16')).split('\n')).error, 'invalid-answer-heading')
    fixtureGit(dir, ['update-ref', '-d', 'refs/remotes/origin/main'])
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
      ['blocked', 'out-of-scope', false], ['unverified', 'out-of-scope', false], ['candidate', 'out-of-scope', false],
      ['out-of-scope', 'wait', false], ['out-of-scope', 'confirmed', false],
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
// Allowlist only editorial entry points and references, never copy article data,
// user settings/hooks, credentials, publishing commands, or the source Git repo.
// Copy bytes directly from the canonical files rather than making test versions.
const hostFiles = [
  'AGENTS.md', 'CLAUDE.md',
  'docs/content-channel-strategy.md', 'docs/article-lifecycle-contract.md',
  'docs/author-thinking-compass.md', 'docs/worker-discipline-template.md',
  'docs/article-guides/zenn-structure-best-practices.md', 'docs/reader-review/personas.md',
  'docs/archive/zenn-release-rollout-plan.md',
  'articles_note/checklists/note-article-quality-checklist.md', 'articles_note/checklists/proni-official-precheck.md',
  'scripts/check-article-plan.js', 'scripts/check-article-author-intent.js',
  'scripts/check-note-thesis-snapshot.js', 'scripts/check-note-finalize.js',
  'scripts/check-note-thesis-review-loop.js', 'scripts/check-article-humanizer.js',
  'scripts/check-article-language-density.js', 'scripts/check-note-images.js',
  'scripts/apply-manuscript-replacements.js', 'scripts/check-doc-manuscript-match.js',
  '.agents/skills/article-author-intent/SKILL.md',
  ...workflows.map(([file]) => '.claude/workflows/' + file),
  ...['review-article', 'review-note-article', 'apply-review', 'apply-review-note',
    'finalize-note-article', 'review-improve-loop'].map(name => '.claude/commands/' + name + '.md'),
  ...['article-reviewer', 'article-editor', 'article-domain-reviewer', 'article-persona-reader',
    'article-proofreader', 'article-visual-reviewer', 'note-article-reviewer', 'note-review-applier',
    'review-applier'].map(name => '.claude/agents/' + name + '.md'),
  ...['article-domain-review', 'article-humanizer-ja', 'article-prepublish-polish', 'article-review-apply',
    'article-visual-review', 'note-article-review', 'note-thesis-review-loop', 'tech-blog-writing',
    'proni-article-finishing', 'oss-article-claim-boundary', 'note-export-import']
    .map(name => '.claude/skills/' + name + '/SKILL.md'),
  ...['evaluation-guide', 'protected-content', 'style-patterns', 'upstream-license']
    .map(name => '.claude/skills/article-humanizer-ja/references/' + name + '.md'),
  ...['loop-personas', 'thesis-gate'].map(name => '.claude/skills/note-thesis-review-loop/references/' + name + '.md'),
  ...['editorial-principles', 'existing-article-mode', 'idea-mode', 'output-contract']
    .map(name => '.claude/skills/tech-blog-writing/references/' + name + '.md'),
  '.claude/skills/note-article-review/references/claim-routing.md',
  '.claude/skills/oss-article-claim-boundary/references/borrowed-terms.md',
]
const draftBody = [
  '# 観測と判断を分ける',
  '検証担当の開発者が結果を採用するか判断するとき、観測と判断を分ける。',
  '合成例では、検証担当がテストの終了コード0を観測した。受入条件を照合する判断は別の担当に残す。',
  '終了コード0だけでは要求を満たしたことを証明できない。観測、受入条件、未確認事項を別々に記録する。',
  'この例は合成1件であり、全モデルでの効果は確認していない。',
].join('\n\n')
const frontMatter = '---\npublished: false\ntitle: "観測と判断"\ntype: tech\nemoji: "📝"\ntopics: ["test"]\n---\n\n'
const hostCases = [
  [ARTICLE, 'blocked', 'missing-answer'],
  ['articles/fixture-answered.md', 'candidate', 'semantic-plan-comparison-required'],
  ['articles/fixture-conflict.md', 'candidate', 'semantic-plan-comparison-required'],
  ['articles/fixture-incomplete.md', 'blocked', 'incomplete-answer'],
  ['articles/fixture-latest.md', 'candidate', 'semantic-plan-comparison-required'],
  ['articles/fixture-partial.md', 'blocked', 'incomplete-answer'],
  ['articles/fixture-no-plan.md', 'blocked', 'missing-plan'],
  ['articles/fixture-legacy.md', 'out-of-scope', 'legacy-article'],
  ['articles/fixture-published.md', 'out-of-scope', 'published-or-note-mirror'],
  ['articles_note/new/fixture-note.md', 'blocked', 'missing-answer'],
  ['articles_note/new/fixture-note-answered.md', 'candidate', 'semantic-plan-comparison-required'],
]
const fixtureScripts = [
  'check:article-plan', 'check:article-language-density', 'check:note-images',
  'check:article-humanizer-contract', 'check:article-humanizer', 'check:note-finalize',
]
function buildHostFixture(dir) {
  fs.mkdirSync(dir) // Require a new path: never overwrite another workspace.
  createFixture(dir)
  for (const [file] of hostCases) {
    if (file.includes('fixture-legacy') || file.includes('fixture-published')) continue
    write(dir, file, (file.startsWith('articles/') ? frontMatter : '> 区分: 個人\n\n') + draftBody)
  }
  const partial = '### 初稿後の著者回答（2026-12-16）\n- 価値: 更新のみ'
  write(dir, 'article_seeds/cases.md', [
    plan(), plan('zenn', 'fixture-answered'), answer(), plan('zenn', 'fixture-conflict'),
    answer().replace('- 伝えたいこと: 観測と判断を分ける', '- 伝えたいこと: 観測だけで判断を確定する'),
    plan('zenn', 'fixture-incomplete'), partial,
    plan('zenn', 'fixture-latest'), answer(), answer('2026-12-16', '更新した価値'),
    plan('zenn', 'fixture-partial'), answer(), partial,
    plan('note', 'fixture-note'), plan('note', 'fixture-note-answered'), answer(),
  ].join('\n'))
  // Keep the comparison inputs outside article directories, so they cannot
  // enter publishing or Article Plan checks. Hand only the chosen text to a
  // blind reader in a separate context, never this repository or its labels.
  write(dir, 'fixture-readthrough/before.md', draftBody)
  write(dir, 'fixture-readthrough/preserved.md', draftBody.replace('観測、受入条件、未確認事項を別々に記録する。', '観測・受入条件・未確認事項の3欄に分けて記録する。'))
  write(dir, 'fixture-readthrough/diluted.md', '# テストを確認する\n\n開発者はテスト結果を確認し、必要に応じて記録する。合成例では終了コード0だった。')
  write(dir, 'fixture-readthrough/proofread.md', draftBody.replace('終了コード0', '終了コード 0'))
  write(dir, 'docs/publish-queue.md', '# Synthetic publish queue\n\n公開記録なし（合成fixture）')
  const realRoot = fs.realpathSync(ROOT)
  for (const file of hostFiles) {
    const from = path.join(realRoot, file)
    if (!fs.lstatSync(from).isFile() || fs.realpathSync(from) !== from) throw new Error('Not a regular canonical file: ' + file)
    const to = path.join(dir, file)
    fs.mkdirSync(path.dirname(to), { recursive: true })
    fs.copyFileSync(from, to)
  }
  // Only the existing local checks needed by the review workflows. No
  // dependencies, install hooks, release or publish scripts from production.
  const sourceScripts = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).scripts
  const scripts = Object.fromEntries(fixtureScripts.map(name => {
    if (!sourceScripts[name]) throw new Error('Missing package script: ' + name)
    return [name, sourceScripts[name]]
  }))
  write(dir, 'package.json', JSON.stringify({ name: 'synthetic-author-intent-fixture', private: true, scripts }, null, 2))
}
function testHostFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'article-host-fixture-test-'))
  try {
    const dir = path.join(root, 'fixture')
    buildHostFixture(dir)
    for (const file of hostFiles) {
      assert.deepEqual(fs.readFileSync(path.join(dir, file)), fs.readFileSync(path.join(ROOT, file)), file)
    }
    for (const [file, status, reason] of hostCases) {
      const actual = inspect(dir, file)
      assert.equal(actual.status, status, JSON.stringify(actual))
      assert.equal(actual.reason, reason, JSON.stringify(actual))
      const cli = JSON.parse(execFileSync(process.execPath, ['scripts/check-article-author-intent.js', file], {
        cwd: dir, encoding: 'utf8',
      }))
      assert.deepEqual(cli, actual)
    }
    assert.equal(inspect(dir, 'articles/fixture-latest.md').answers['価値'], '更新した価値')
    const git = args => fixtureGit(dir, args).trim()
    assert.equal(git(['remote']), '')
    assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).scripts), fixtureScripts)
    assert.deepEqual(fs.readdirSync(path.join(dir, 'article_seeds')), ['cases.md'])
    for (const kind of ['before', 'preserved', 'diluted', 'proofread']) {
      assert.ok(fs.statSync(path.join(dir, 'fixture-readthrough', kind + '.md')).size > 0)
    }
    for (const file of ['.claude/settings.json', '.claude/settings.local.json', '.codex',
      '.claude/commands/publish-zenn.md', '.claude/commands/publish-qiita.md']) {
      assert.equal(fs.existsSync(path.join(dir, file)), false, file)
    }
    assert.throws(() => buildHostFixture(dir), { code: 'EEXIST' })
    git(['update-ref', '-d', 'refs/remotes/origin/main'])
    assert.equal(inspect(dir, ARTICLE).status, 'unverified')
    console.log('PASS generated host fixture: byte-identical allowlist, 11 article cases, no remote, no overwrite, missing history')
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
}
async function main() {
  if (['GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE',
    'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES'].some(name => process.env[name])) {
    throw new Error('Run fixture tests without inherited Git repository-selection environment variables')
  }
  if (process.argv[2] === '--host-fixture') {
    if (!process.argv[3]) throw new Error('--host-fixture requires a new directory')
    const dir = path.resolve(process.argv[3])
    buildHostFixture(dir)
    console.log(dir)
    return
  }
  testEvidence()
  const skill = fs.readFileSync(path.join(ROOT, '.agents/skills/article-author-intent/SKILL.md'), 'utf8')
  assert.match(skill, /^---\nname: article-author-intent\ndescription:/)
  for (const token of ['docs/content-channel-strategy.md', 'docs/article-lifecycle-contract.md', 'scripts/check-article-author-intent.js']) {
    assert.ok(skill.includes(token), token)
  }
  const agentsMd = fs.readFileSync(path.join(ROOT, 'AGENTS.md'), 'utf8')
  assert.ok(agentsMd.includes('.agents/skills/article-author-intent/SKILL.md'))
  console.log('PASS Codex repository entry references (static, not host discovery)')
  // Host smoke H11 (2026-12-17): a proofread-only edit was self-reread and declared complete, because the
  // readthrough subsection did not say who reads. Both hosts reach it through AGENTS.md and that subsection.
  const strategy = fs.readFileSync(path.join(ROOT, 'docs/content-channel-strategy.md'), 'utf8')
  const readthrough = strategy.slice(strategy.indexOf('**直した後の通読確認**'), strategy.indexOf('**ホスト共通の実行契約'))
  for (const token of ['編集担当とは別の確認担当', '独立未検証', '完了としない']) assert.ok(readthrough.includes(token), 'readthrough: ' + token)
  const entry = agentsMd.split('\n').find(line => line.includes('check-article-author-intent.js'))
  for (const token of ['直した後の通読確認', '別の確認担当', '独立未検証']) assert.ok(entry.includes(token), 'AGENTS.md entry: ' + token)
  console.log('PASS post-edit readthrough requires an independent checker in the shared entry points (static)')
  // Host smoke H11c (2026-12-17): a host could not run the checker and still made a notation-only edit.
  assert.ok(strategy.includes('表記だけの直しでも本文は編集しない'), 'blocked/unverified forbids notation edits')
  // Workflows cannot import a shared module, so the author-intent rule and stop predicate are copied into each one.
  const intentBlock = file => {
    const src = fs.readFileSync(path.join(ROOT, '.claude/workflows', file), 'utf8')
    const start = src.indexOf('const AUTHOR_ANSWER_RULE')
    assert.ok(start >= 0, file + ': AUTHOR_ANSWER_RULE')
    return src.slice(start, src.indexOf('\n\n', src.indexOf('const canContinueWithIntent', start)))
  }
  const [first, ...rest] = workflows.map(([file]) => file)
  for (const file of rest) assert.equal(intentBlock(file), intentBlock(first), file + ' author-intent block differs from ' + first)
  console.log('PASS author-intent rule and stop predicate are identical across workflows (static)')
  testHostFixture()
  testAnswerOnlyDiff()
  await testClaudeAdapter()
  console.log('PASS common evidence + Claude control-flow stubs; host semantic execution NOT implied')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
