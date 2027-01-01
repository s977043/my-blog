#!/usr/bin/env node

const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..')
const PATHS = {
  skill: '.claude/skills/article-humanizer-ja/SKILL.md',
  protectedContent: '.claude/skills/article-humanizer-ja/references/protected-content.md',
  stylePatterns: '.claude/skills/article-humanizer-ja/references/style-patterns.md',
  evaluationGuide: '.claude/skills/article-humanizer-ja/references/evaluation-guide.md',
  strategy: 'docs/content-channel-strategy.md',
  upstreamLicense: '.claude/skills/article-humanizer-ja/references/upstream-license.md',
  command: '.claude/commands/humanize-review.md',
  workflow: '.claude/workflows/article-review-improve-loop.js',
  noteWorkflow: '.claude/workflows/note-thesis-review-loop.js',
  languageScript: 'scripts/check-article-language-density.js',
  package: 'package.json',
}

function extractAllowedTools(skill) {
  const frontMatter = String(skill).match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!frontMatter) return []
  const lines = frontMatter[1].split(/\r?\n/)
  const start = lines.findIndex((line) => /^allowed-tools:\s*$/.test(line))
  if (start < 0) return []
  const tools = []
  for (let i = start + 1; i < lines.length; i++) {
    const match = lines[i].match(/^\s+-\s+(.+?)\s*$/)
    if (!match) break
    tools.push(match[1])
  }
  return tools
}

function extractPatternIds(markdown) {
  const ids = []
  for (const line of String(markdown).split(/\r?\n/)) {
    const match = line.match(/^\|\s*([FST]\d{2})\s*\|/)
    if (match) ids.push(match[1])
  }
  return ids
}

function validate(files) {
  const errors = []
  for (const file of Object.values(PATHS)) {
    if (!(file in files)) errors.push(`missing file: ${file}`)
  }
  if (errors.length) return errors

  const skill = files[PATHS.skill]
  const protectedContent = files[PATHS.protectedContent]
  const stylePatterns = files[PATHS.stylePatterns]
  const evaluationGuide = files[PATHS.evaluationGuide]
  const upstreamLicense = files[PATHS.upstreamLicense]
  const allowedTools = extractAllowedTools(skill)
  for (const tool of ['Edit', 'Write', 'Bash', 'AskUserQuestion']) {
    if (allowedTools.includes(tool)) errors.push(`review-only skill must not allow ${tool}`)
  }
  for (const tool of ['Read', 'Grep', 'Glob']) {
    if (!allowedTools.includes(tool)) errors.push(`allowed-tools must include ${tool}`)
  }
  if (!skill.includes('review-only')) errors.push('SKILL.md must state review-only')

  for (const ref of [PATHS.protectedContent, PATHS.stylePatterns, PATHS.evaluationGuide, PATHS.upstreamLicense]) {
    if (!skill.includes(ref.replace('.claude/skills/article-humanizer-ja/', ''))) {
      errors.push(`SKILL.md must reference progressive-disclosure file: ${ref}`)
    }
  }

  const patternIds = extractPatternIds(stylePatterns)
  if (patternIds.length < 23) errors.push(`expected at least 23 patterns in style-patterns.md, found ${patternIds.length}`)
  const duplicates = patternIds.filter((id, index) => patternIds.indexOf(id) !== index)
  if (duplicates.length) errors.push(`duplicate pattern IDs: ${[...new Set(duplicates)].join(', ')}`)
  for (const id of ['S15', 'S16', 'S17']) {
    if (!patternIds.includes(id)) errors.push(`style-patterns.md missing language-density pattern: ${id}`)
  }

  for (const token of ['Front Matter', 'code', 'URL', '引用', '数値', 'バージョン', '筆者の実体験']) {
    if (!protectedContent.includes(token)) errors.push(`protected-content.md missing protected content: ${token}`)
  }
  if (!protectedContent.includes('著者の言葉を初稿から残す')) errors.push('protected-content.md must link to author-source guidance')
  if (!evaluationGuide.includes('A/B評価')) errors.push('evaluation-guide.md must preserve A/B evaluation guidance')
  // Static wiring only: semantic accuracy and actual reviewer independence are evaluated separately.
  const spotCheckTokens = ['公開済み記事の抜き取り評価（review-only）', '著者意図・技術的正確性・読者価値・日本語表現', '本文のみ', '本文と根拠', '独立未検証', '採点後まで', '記事本体の変更・再公開・自動修正への昇格は行わない']
  for (const token of spotCheckTokens) {
    if (!evaluationGuide.includes(token)) errors.push(`evaluation-guide.md missing spot-check contract: ${token}`)
  }
  if (!files[PATHS.strategy].includes('references/evaluation-guide.md#公開済み記事の抜き取り評価review-only')) {
    errors.push('shared strategy must reference the optional spot-check evaluation')
  }
  for (const ref of [PATHS.skill, PATHS.protectedContent, PATHS.strategy, PATHS.workflow, PATHS.noteWorkflow]) {
    if (!files[ref].includes('根拠と限定を一緒に前出し')) errors.push(`missing evidence/limit guard: ${ref}`)
  }
  // Structural contract only: not a proof of semantic correctness or actual review execution.
  const resultScopeRefs = [PATHS.skill, PATHS.protectedContent, PATHS.strategy, PATHS.workflow, PATHS.noteWorkflow]
  for (const ref of resultScopeRefs) {
    if (!files[ref].includes('検証結果と検証範囲を分ける')) errors.push(`missing result/scope guard: ${ref}`)
  }
  const noteReviewPrompt = files[PATHS.noteWorkflow].split('const makeReviewPrompt = ')[1]?.split('const improvePrompt = ')[0] || ''
  if (!noteReviewPrompt.includes(PATHS.protectedContent) || !noteReviewPrompt.includes('検証結果と検証範囲を分ける')) {
    errors.push('note common review prompt must load result/scope guidance')
  }
  for (const token of ['集計条件', '予定全項目の実行', '前後比較による検出と因果', '現行維持', '記録の欠如だけで誤り・捏造と断定しない']) {
    if (!protectedContent.includes(token)) errors.push(`protected-content.md missing result/scope detail: ${token}`)
  }
  if (!evaluationGuide.includes('現行維持・部分採用・不採用')) errors.push('evaluation guide must retain no-change/partial/reject decisions')
  if (!upstreamLicense.includes('4cc01cdd5aff4102888e9396c3ba16da99828f78')) {
    errors.push('upstream-license.md must pin the reviewed upstream commit')
  }
  if (!upstreamLicense.includes('MIT License')) errors.push('upstream-license.md must include MIT attribution')

  const command = files[PATHS.command]
  if (!command.includes('.claude/skills/article-humanizer-ja/SKILL.md')) {
    errors.push('humanize-review command must reference the local skill')
  }
  for (const ref of [PATHS.protectedContent, PATHS.stylePatterns]) {
    if (!command.includes(ref)) errors.push(`humanize-review command must load: ${ref}`)
  }
  if (!command.includes('記事本文は変更しない')) {
    errors.push('humanize-review command must explicitly prohibit article edits')
  }

  const workflow = files[PATHS.workflow]
  const humanizePhase = workflow.indexOf("{ title: 'Humanize' }")
  const verifyPhase = workflow.indexOf("{ title: 'Verify' }")
  if (humanizePhase < 0) errors.push('workflow missing Humanize phase')
  if (verifyPhase < 0) errors.push('workflow missing Verify phase')
  if (humanizePhase >= 0 && verifyPhase >= 0 && humanizePhase > verifyPhase) {
    errors.push('Humanize phase must run before Verify')
  }
  for (const token of ['HUMANIZE_SCHEMA', 'humanizePrompt', 'review-only', 'workflowVerified', "phase('Humanize')", "phase('Verify')", '.claude/skills/article-humanizer-ja/SKILL.md', PATHS.protectedContent, PATHS.stylePatterns]) {
    if (!workflow.includes(token)) errors.push(`workflow missing contract token: ${token}`)
  }

  if (!files[PATHS.noteWorkflow].includes(PATHS.protectedContent)) {
    errors.push('note workflow must load the same protected-content detail')
  }

  const languageScript = files[PATHS.languageScript]
  for (const token of ['analyzeMarkdown', 'WARN only', '--self-test']) {
    if (!languageScript.includes(token)) errors.push(`language-density script missing contract token: ${token}`)
  }

  let pkg
  try {
    pkg = JSON.parse(files[PATHS.package])
  } catch (error) {
    errors.push(`package.json parse failed: ${error.message}`)
    return errors
  }

  const expectedScripts = {
    'check:article-humanizer-contract': 'node scripts/check-article-humanizer.js',
    'check:article-language-density': 'node scripts/check-article-language-density.js',
    'check:article-humanizer': 'npm run check:article-humanizer-contract && npm run check:article-language-density',
    'test:article-humanizer-contract': 'node scripts/check-article-humanizer.js --self-test',
    'test:article-language-density': 'node scripts/check-article-language-density.js --self-test',
    'test:article-humanizer': 'npm run test:article-humanizer-contract && npm run test:article-language-density',
  }
  for (const [name, expected] of Object.entries(expectedScripts)) {
    if (pkg.scripts?.[name] !== expected) errors.push(`package.json script ${name} must be: ${expected}`)
  }

  return errors
}

function readRepoFiles() {
  const files = {}
  for (const file of Object.values(PATHS)) {
    const absolute = path.join(ROOT, file)
    if (fs.existsSync(absolute)) files[file] = fs.readFileSync(absolute, 'utf8')
  }
  return files
}

function selfTest() {
  const base = {}
  for (const file of Object.values(PATHS)) base[file] = ''
  const patternRows = [
    ...Array.from({ length: 5 }, (_, i) => `| F${String(i + 1).padStart(2, '0')} | x | x | low |`),
    ...Array.from({ length: 17 }, (_, i) => `| S${String(i + 1).padStart(2, '0')} | x | x | low |`),
    '| T01 | x | x | low |',
  ].join('\n')
  base[PATHS.skill] = `---\nallowed-tools:\n  - Read\n  - Grep\n  - Glob\n---\nreview-only references/protected-content.md references/style-patterns.md references/evaluation-guide.md references/upstream-license.md 根拠と限定を一緒に前出し`
  base[PATHS.protectedContent] = 'Front Matter code URL 引用 数値 バージョン 筆者の実体験 著者の言葉を初稿から残す 根拠と限定を一緒に前出し'
  base[PATHS.stylePatterns] = patternRows
  base[PATHS.evaluationGuide] = 'A/B評価 公開済み記事の抜き取り評価（review-only） 著者意図・技術的正確性・読者価値・日本語表現 本文のみ 本文と根拠 独立未検証 採点後まで 記事本体の変更・再公開・自動修正への昇格は行わない'
  base[PATHS.strategy] = 'references/evaluation-guide.md#公開済み記事の抜き取り評価review-only 根拠と限定を一緒に前出し'
  base[PATHS.upstreamLicense] = '4cc01cdd5aff4102888e9396c3ba16da99828f78 MIT License'
  base[PATHS.command] = '.claude/skills/article-humanizer-ja/SKILL.md .claude/skills/article-humanizer-ja/references/protected-content.md .claude/skills/article-humanizer-ja/references/style-patterns.md 記事本文は変更しない'
  base[PATHS.workflow] = "{ title: 'Humanize' } { title: 'Verify' } HUMANIZE_SCHEMA humanizePrompt review-only workflowVerified phase('Humanize') phase('Verify') .claude/skills/article-humanizer-ja/SKILL.md .claude/skills/article-humanizer-ja/references/protected-content.md .claude/skills/article-humanizer-ja/references/style-patterns.md 根拠と限定を一緒に前出し"
  base[PATHS.noteWorkflow] = PATHS.protectedContent + ' 根拠と限定を一緒に前出し'
  base[PATHS.languageScript] = 'analyzeMarkdown WARN only --self-test'
  base[PATHS.package] = JSON.stringify({ scripts: {
    'check:article-humanizer-contract': 'node scripts/check-article-humanizer.js',
    'check:article-language-density': 'node scripts/check-article-language-density.js',
    'check:article-humanizer': 'npm run check:article-humanizer-contract && npm run check:article-language-density',
    'test:article-humanizer-contract': 'node scripts/check-article-humanizer.js --self-test',
    'test:article-language-density': 'node scripts/check-article-language-density.js --self-test',
    'test:article-humanizer': 'npm run test:article-humanizer-contract && npm run test:article-language-density',
  } })

  for (const ref of [PATHS.skill, PATHS.protectedContent, PATHS.strategy, PATHS.workflow, PATHS.noteWorkflow]) {
    base[ref] += ' 検証結果と検証範囲を分ける'
  }
  base[PATHS.noteWorkflow] = PATHS.protectedContent + ' 根拠と限定を一緒に前出し'
  base[PATHS.noteWorkflow] += ' const makeReviewPrompt = ' + PATHS.protectedContent + ' 検証結果と検証範囲を分ける const improvePrompt = '
  base[PATHS.protectedContent] += ' 集計条件 予定全項目の実行 前後比較による検出と因果 現行維持 記録の欠如だけで誤り・捏造と断定しない'
  base[PATHS.evaluationGuide] += ' 現行維持・部分採用・不採用'
  const validErrors = validate(base)
  if (validErrors.length) throw new Error(`valid fixture failed: ${validErrors.join('; ')}`)

  const withEdit = { ...base, [PATHS.skill]: base[PATHS.skill].replace('  - Glob', '  - Glob\n  - Edit') }
  if (!validate(withEdit).some((error) => error.includes('must not allow Edit'))) {
    throw new Error('forbidden tool fixture was not rejected')
  }

  const duplicate = { ...base, [PATHS.stylePatterns]: `${base[PATHS.stylePatterns]}\n| S15 | duplicate | x | low |` }
  if (!validate(duplicate).some((error) => error.includes('duplicate pattern IDs'))) {
    throw new Error('duplicate pattern fixture was not rejected')
  }

  const missingLanguagePattern = { ...base, [PATHS.stylePatterns]: base[PATHS.stylePatterns].replace('| S17 | x | x | low |', '') }
  if (!validate(missingLanguagePattern).some((error) => error.includes('missing language-density pattern'))) {
    throw new Error('missing language-density pattern fixture was not rejected')
  }

  const wrongOrder = { ...base, [PATHS.workflow]: base[PATHS.workflow].replace("{ title: 'Humanize' } { title: 'Verify' }", "{ title: 'Verify' } { title: 'Humanize' }") }
  if (!validate(wrongOrder).some((error) => error.includes('must run before Verify'))) {
    throw new Error('phase-order fixture was not rejected')
  }

  const missingNoteProtection = { ...base, [PATHS.noteWorkflow]: '' }
  if (!validate(missingNoteProtection).some((error) => error.includes('note workflow must load'))) {
    throw new Error('missing note protection reference fixture was not rejected')
  }
  const missingAuthorSource = { ...base, [PATHS.protectedContent]: base[PATHS.protectedContent].replace('著者の言葉を初稿から残す', '') }
  if (!validate(missingAuthorSource).some((error) => error.includes('author-source guidance'))) {
    throw new Error('missing author-source reference fixture was not rejected')
  }
  for (const token of ['公開済み記事の抜き取り評価（review-only）', '著者意図・技術的正確性・読者価値・日本語表現', '本文のみ', '本文と根拠', '独立未検証', '採点後まで', '記事本体の変更・再公開・自動修正への昇格は行わない']) {
    const mutated = { ...base, [PATHS.evaluationGuide]: base[PATHS.evaluationGuide].replace(token, '') }
    if (!validate(mutated).some((error) => error === `evaluation-guide.md missing spot-check contract: ${token}`)) {
      throw new Error(`missing spot-check token fixture was not rejected: ${token}`)
    }
  }
  const missingSpotCheckLink = { ...base, [PATHS.strategy]: base[PATHS.strategy].replace('references/evaluation-guide.md#公開済み記事の抜き取り評価review-only', '') }
  if (!validate(missingSpotCheckLink).some((error) => error.includes('must reference the optional spot-check'))) {
    throw new Error('missing optional spot-check link fixture was not rejected')
  }
  for (const ref of [PATHS.skill, PATHS.protectedContent, PATHS.strategy, PATHS.workflow, PATHS.noteWorkflow]) {
    const mutated = { ...base, [ref]: base[ref].replace('根拠と限定を一緒に前出し', '') }
    if (!validate(mutated).some((error) => error === `missing evidence/limit guard: ${ref}`)) {
      throw new Error(`missing evidence/limit guard fixture was not rejected: ${ref}`)
    }
  }
  console.log('[test:article-humanizer-contract] spot-check wiring: 13 negative cases PASS')

  for (const ref of [PATHS.skill, PATHS.protectedContent, PATHS.strategy, PATHS.workflow, PATHS.noteWorkflow]) {
    const mutated = { ...base, [ref]: base[ref].replace('検証結果と検証範囲を分ける', '') }
    if (!validate(mutated).includes(`missing result/scope guard: ${ref}`)) throw new Error(`missing result/scope guard fixture was not rejected: ${ref}`)
  }
  for (const token of ['集計条件', '予定全項目の実行', '前後比較による検出と因果', '現行維持', '記録の欠如だけで誤り・捏造と断定しない']) {
    const mutated = { ...base, [PATHS.protectedContent]: base[PATHS.protectedContent].replace(token, '') }
    if (!validate(mutated).includes(`protected-content.md missing result/scope detail: ${token}`)) throw new Error(`missing result/scope detail fixture was not rejected: ${token}`)
  }
  const missingDecision = { ...base, [PATHS.evaluationGuide]: base[PATHS.evaluationGuide].replace('現行維持・部分採用・不採用', '') }
  if (!validate(missingDecision).includes('evaluation guide must retain no-change/partial/reject decisions')) throw new Error('missing decision fixture was not rejected')
  const misplacedGuard = { ...base, [PATHS.noteWorkflow]: PATHS.protectedContent + ' 根拠と限定を一緒に前出し 検証結果と検証範囲を分ける const makeReviewPrompt = no-guard const improvePrompt = ' }
  if (!validate(misplacedGuard).includes('note common review prompt must load result/scope guidance')) throw new Error('misplaced note guard fixture was not rejected')
  console.log('[test:article-humanizer-contract] result/scope wiring: 12 negative cases PASS')

  console.log('[test:article-humanizer-contract] PASS')
}

function main() {
  if (process.argv.includes('--self-test')) {
    selfTest()
    return
  }

  const errors = validate(readRepoFiles())
  if (errors.length) {
    console.error('[check:article-humanizer-contract] FAIL')
    for (const error of errors) console.error(`- ${error}`)
    process.exit(1)
  }
  console.log('[check:article-humanizer-contract] PASS')
}

if (require.main === module) main()
module.exports = { extractAllowedTools, extractPatternIds, validate }
