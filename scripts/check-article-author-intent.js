#!/usr/bin/env node
// Read-only evidence inspection; presence of a record is NOT human approval or semantic agreement.
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { collectTargets, indexPlans, missingFields, isFilled } = require('./check-article-plan')
const FIELDS = ['価値', '伝えたいこと', 'ターゲット']
const PATH = /^(articles|Qiita\/public|articles_note\/(?:new|drafts|published)|articles_izanami)\/([\w-]+)\.md$/
const CHANNEL = { articles: 'zenn', 'Qiita/public': 'qiita', 'articles_note/new': 'note', articles_izanami: 'izanami' }

function latestAnswer(lines) {
  const sections = []
  let current = null
  for (const line of lines) {
    if (/^###\s+初稿後の著者回答/.test(line)) {
      const match = line.match(/^### 初稿後の著者回答（(\d{4}-\d{2}-\d{2})）\s*$/)
      const date = match?.[1]
      // A future date would win over every later real answer, so it is rejected (one day of slack for time zones).
      const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10)
      if (!date || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date || date > tomorrow) {
        return { error: 'invalid-answer-heading' }
      }
      current = { date, answers: {}, invalid: false }
      sections.push(current)
      continue
    }
    if (/^#{1,3}\s/.test(line)) current = null
    if (!current) continue
    const entry = line.match(/^- (価値|伝えたいこと|ターゲット)[:：]\s*(.*)$/)
    if (!entry) continue
    const [, field, value] = entry
    if (Object.hasOwn(current.answers, field) || !isFilled(value)) current.invalid = true
    current.answers[field] = value.trim()
  }
  // ISO date first; equal dates use the last appended section. No fallback to an older complete answer.
  const last = sections.reduce((best, entry) => !best || entry.date >= best.date ? entry : best, null)
  if (!last) return { error: 'missing-answer' }
  if (last.invalid || FIELDS.some(field => !last.answers[field])) return { error: 'incomplete-answer', date: last.date }
  return { date: last.date, answers: last.answers }
}

function inspect(root, article) {
  const result = (status, reason, extra = {}) => ({ article, status, reason, ...extra })
  const match = typeof article === 'string' && article.match(PATH)
  if (!match || /^readme$/i.test(match[2])) return result('unverified', 'invalid-article-path')
  const [, dir, slug] = match
  let body
  try {
    const file = path.join(root, article)
    if (!fs.lstatSync(file).isFile() || fs.realpathSync.native(file) !== path.join(fs.realpathSync.native(root), article)) {
      return result('unverified', 'not-a-regular-repository-file')
    }
    body = fs.readFileSync(file, 'utf8')
  } catch { return result('unverified', 'article-unreadable') }

  const front = body.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1] || ''
  const qiitaId = front.match(/^id:[ \t]*(.*)$/m)?.[1]?.trim()
  if (!Object.hasOwn(CHANNEL, dir) ||
      (dir === 'articles' && /^published:[ \t]*true[ \t]*(?:#.*)?$/m.test(front)) ||
      (dir === 'Qiita/public' && qiitaId && !/^(?:null|~|''|"")(?:[ \t]*(?:#.*)?)$/i.test(qiitaId) && !qiitaId.startsWith('#'))) {
    return result('out-of-scope', 'published-or-note-mirror')
  }

  const scope = collectTargets(root)
  if (scope.reason || scope.undetermined.includes(article)) {
    return result('unverified', scope.reason || 'article-history-undetermined')
  }
  if (!scope.targets.some(target => target.rel === article)) return result('out-of-scope', 'legacy-article')
  const key = CHANNEL[dir] + '/' + slug
  const plans = indexPlans(root).get(key) || []
  if (plans.length !== 1) return result('blocked', plans.length ? 'ambiguous-plan' : 'missing-plan')
  const plan = plans[0]
  const evidence = { seedPath: plan.file, planLine: plan.line }
  if (plan.authorInputs.length || missingFields(plan.body).length) return result('blocked', 'plan-incomplete-or-author-input-required', evidence)
  const answer = latestAnswer(plan.body)
  if (answer.error) return result('blocked', answer.error, { ...evidence, answerDate: answer.date || null })
  return result('candidate', 'semantic-plan-comparison-required', { ...evidence, answerDate: answer.date, answers: answer.answers })
}

// Before a review command stages the Seed: changes since HEAD (staged or not) may only add lines to the
// target Plan's answer sections. PRONI answers can carry company information and need the redaction check first.
// A Plan that is not in HEAD yet is new; the command stages its Seed through the new-Plan path instead.
function answerOnlyDiff(root, article) {
  const result = (status, reason, extra = {}) => ({ article, status, reason, ...extra })
  const match = typeof article === 'string' && article.match(PATH)
  if (!match || !Object.hasOwn(CHANNEL, match[1])) return result('blocked', 'invalid-article-path')
  const plans = indexPlans(root).get(CHANNEL[match[1]] + '/' + match[2]) || []
  if (plans.length !== 1) return result('blocked', plans.length ? 'ambiguous-plan' : 'missing-plan')
  const plan = plans[0]
  const seedPath = plan.file
  const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  const heading = fs.readFileSync(path.join(root, seedPath), 'utf8').split('\n')[plan.line - 1]
  const inHead = git(['ls-tree', '--name-only', 'HEAD', '--', seedPath]).trim() === seedPath
  const committed = inHead ? git(['show', 'HEAD:' + seedPath]) : ''
  if (!committed.split('\n').includes(heading)) return result('ok', 'plan-not-in-head', { seedPath })
  const diff = git(['diff', '--no-color', '--no-ext-diff', '-U0', 'HEAD', '--', seedPath])
  if (!diff) return result('ok', 'no-seed-change', { seedPath })
  if (/^PRONI-/.test(match[2])) return result('blocked', 'proni-redaction-check-required', { seedPath })
  const allowed = new Set()
  const blank = new Set()
  let inAnswer = false
  plan.body.forEach((line, i) => {
    const fileLine = plan.line + 1 + i
    if (/^###\s+初稿後の著者回答/.test(line)) inAnswer = true
    else if (/^#{1,3}\s/.test(line)) inAnswer = false
    if (inAnswer) allowed.add(fileLine)
    if (!line.trim()) blank.add(fileLine)
  })
  const added = fs.readFileSync(path.join(root, seedPath), 'utf8').split('\n')
  for (const hunk of diff.matchAll(/^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) {
    const removed = hunk[1] === undefined ? 1 : Number(hunk[1])
    if (removed) return result('blocked', 'seed-lines-changed-or-removed', { seedPath })
    const start = Number(hunk[2])
    const count = hunk[3] === undefined ? 1 : Number(hunk[3])
    for (let n = start; n < start + count; n++) {
      if (!allowed.has(n) && !(blank.has(n) && !added[n - 1].trim())) {
        return result('blocked', 'seed-change-outside-answer-section', { seedPath, line: n })
      }
    }
  }
  return result('ok', 'answer-section-only', { seedPath })
}

if (require.main === module && process.argv[2] === '--answer-diff') {
  let evidence
  try {
    evidence = answerOnlyDiff(path.resolve(__dirname, '..'), process.argv[3])
  } catch (error) {
    evidence = { article: process.argv[3], status: 'blocked', reason: error.message }
  }
  console.log(JSON.stringify(evidence))
  if (evidence.status !== 'ok') process.exitCode = 1
} else if (require.main === module) {
  try {
    const evidence = inspect(path.resolve(__dirname, '..'), process.argv[2])
    console.log(JSON.stringify(evidence))
    // All classified statuses are evidence. Callers MUST branch on status, not exit code.
  } catch (error) {
    console.log(JSON.stringify({ status: 'unverified', reason: error.message }))
    process.exitCode = 1
  }
}
module.exports = { inspect, latestAnswer, answerOnlyDiff }
