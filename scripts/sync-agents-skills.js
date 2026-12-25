#!/usr/bin/env node
// .claude/skills と一部の .claude/commands を Codex 用の .agents/skills へ写す。
// 正本は .claude 側。本文は書き換えない（機械置換で実在しない .Codex/ パスができたため）。
// .agents/ は git 管理外で消すと戻せないので、削除は正本に対応するディレクトリの中だけに限る。
//   引数なし: 写し直す / --check: 書き込まず、ずれがあれば exit 1 / --self-test
const fs = require('fs')
const os = require('os')
const path = require('path')

const MIRRORED_COMMANDS = ['editorial-meeting', 'eval-article-skill-routing', 'post-merge-verify', 'publish-qiita', 'self-improve']
const CODEX_ONLY = ['article-author-intent']
const PREFIX = 'source-command-'
const SKIP = new Set(['__pycache__', '.DS_Store'])

function walk(dir) {
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    if (SKIP.has(e.name)) return []
    if (e.isSymbolicLink()) throw new Error(`シンボリックリンクは扱わない: ${p}`)
    return e.isDirectory() ? walk(p) : [p]
  })
}

function commandSkill(root, name) {
  const file = path.join(root, '.claude/commands', `${name}.md`)
  const m = fs.readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  const description = m && (m[1].match(/^description:[ \t]*(\S.*)$/m) || [])[1]
  if (!description || /^[>|"']/.test(description)) {
    throw new Error(`.claude/commands/${name}.md: description は引用符なしの1行で書く`)
  }
  return [
    '---',
    `name: "${PREFIX}${name}"`,
    `description: ${JSON.stringify(description.trim())}`,
    '---',
    '',
    `# ${PREFIX}${name}`,
    '',
    `Use this skill when the user asks to run the migrated source command \`${name}\`.`,
    '',
    '## Command Template',
    m[2],
  ].join('\n')
}

const executable = (mode) => (mode & 0o111) !== 0

function plan(root) {
  const src = path.join(root, '.claude/skills')
  const dest = path.join(root, '.agents/skills')
  const want = new Map()
  for (const f of walk(src)) want.set(path.relative(src, f), { buf: fs.readFileSync(f), exec: executable(fs.statSync(f).mode) })
  for (const name of MIRRORED_COMMANDS) {
    want.set(path.join(`${PREFIX}${name}`, 'SKILL.md'), { buf: Buffer.from(commandSkill(root, name)), exec: false })
  }
  const managed = new Set([...want.keys()].map((rel) => rel.split(path.sep)[0]))
  const clash = CODEX_ONLY.filter((name) => managed.has(name))
  if (clash.length) throw new Error(`.claude 側と Codex 専用スキルの名前が重なっている: ${clash.join(', ')}`)

  const have = walk(dest).map((f) => path.relative(dest, f))
  const stale = [...want].filter(([rel, w]) => {
    const p = path.join(dest, rel)
    return !fs.existsSync(p) || !fs.statSync(p).isFile() || !fs.readFileSync(p).equals(w.buf) || executable(fs.statSync(p).mode) !== w.exec
  }).map(([rel]) => rel)
  const extra = have.filter((rel) => !want.has(rel) && managed.has(rel.split(path.sep)[0]))
  const foreign = have.filter((rel) => !managed.has(rel.split(path.sep)[0]) && !CODEX_ONLY.includes(rel.split(path.sep)[0]))
  return { dest, want, stale, extra, foreign }
}

function run(root, check, log = console) {
  const { dest, want, stale, extra, foreign } = plan(root)
  for (const rel of foreign) log.error(`[agents-skills] 管理外（そのまま残す）: .agents/skills/${rel}`)
  if (check) {
    for (const rel of stale) log.error(`[agents-skills] 正本とずれている: .agents/skills/${rel}`)
    for (const rel of extra) log.error(`[agents-skills] 正本に無い: .agents/skills/${rel}`)
    if (stale.length || extra.length) {
      log.error('[agents-skills] `npm run sync:agents-skills` で .claude 側から写し直す')
      return 1
    }
    log.log(`[agents-skills] OK (${want.size} files)`)
    return 0
  }
  for (const rel of stale) {
    const p = path.join(dest, rel)
    fs.mkdirSync(path.dirname(p), { recursive: true })
    fs.writeFileSync(p, want.get(rel).buf)
    fs.chmodSync(p, want.get(rel).exec ? 0o755 : 0o644)
    log.log(`[agents-skills] 更新: .agents/skills/${rel}`)
  }
  for (const rel of extra) {
    fs.rmSync(path.join(dest, rel))
    log.log(`[agents-skills] 削除: .agents/skills/${rel}`)
  }
  return 0
}

function selfTest() {
  const assert = require('assert')
  const quiet = { log() {}, error() {} }
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-agents-skills-'))
  const put = (rel, body, mode = 0o644) => {
    const p = path.join(root, rel)
    fs.mkdirSync(path.dirname(p), { recursive: true })
    fs.writeFileSync(p, body)
    fs.chmodSync(p, mode)
  }
  const exists = (rel) => fs.existsSync(path.join(root, rel))
  try {
    put('.claude/skills/alpha/SKILL.md', 'alpha v2\n')
    put('.claude/skills/alpha/scripts/run.py', 'print(1)\n', 0o755)
    for (const name of MIRRORED_COMMANDS) put(`.claude/commands/${name}.md`, `---\ndescription: 説明: ${name} の "手順"\n---\n\n# /${name}\n`)

    assert.equal(run(root, true, quiet), 1, 'ミラーが無ければ --check は失敗する')
    assert.equal(run(root, false, quiet), 0)
    assert.equal(run(root, true, quiet), 0, '写し直した直後は一致する')
    assert.ok(executable(fs.statSync(path.join(root, '.agents/skills/alpha/scripts/run.py')).mode), '実行ビットを写す')
    const generated = fs.readFileSync(path.join(root, '.agents/skills/source-command-self-improve/SKILL.md'), 'utf8')
    assert.ok(generated.includes('description: "説明: self-improve の \\"手順\\""'), 'description を YAML の文字列として書く')

    put('.agents/skills/alpha/SKILL.md', 'alpha v1\n')
    put('.agents/skills/alpha/old.md', '正本から消えたファイル\n')
    put('.agents/skills/article-author-intent/SKILL.md', 'Codex 専用\n')
    put('.agents/skills/my-local-skill/SKILL.md', '手元だけのスキル\n')
    assert.equal(run(root, true, quiet), 1, '内容のずれと余分なファイルを検出する')
    assert.equal(run(root, false, quiet), 0)
    assert.equal(fs.readFileSync(path.join(root, '.agents/skills/alpha/SKILL.md'), 'utf8'), 'alpha v2\n')
    assert.ok(!exists('.agents/skills/alpha/old.md'), '正本に対応するディレクトリの余分なファイルは消す')
    assert.ok(exists('.agents/skills/article-author-intent/SKILL.md'), 'Codex 専用スキルは残す')
    assert.ok(exists('.agents/skills/my-local-skill/SKILL.md'), '管理外のスキルは残す')
    assert.equal(run(root, true, quiet), 0, '管理外のファイルでは失敗しない')

    fs.chmodSync(path.join(root, '.agents/skills/alpha/scripts/run.py'), 0o644)
    assert.equal(run(root, true, quiet), 1, '実行ビットのずれを検出する')

    put('.claude/skills/article-author-intent/SKILL.md', '名前の衝突\n')
    assert.throws(() => run(root, false, quiet), /名前が重なっている/)
    fs.rmSync(path.join(root, '.claude/skills/article-author-intent'), { recursive: true })

    put('.claude/commands/self-improve.md', '---\ndescription: >\n  複数行\n---\n本文\n')
    assert.throws(() => run(root, true, quiet), /引用符なしの1行/)

    assert.equal(parseMode(['--dry-run']), null, '未知の引数では動かさない')
    assert.equal(parseMode(['--check', '--self-test']), null)
    console.log('[agents-skills] self-test passed')
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}

function parseMode(args) {
  if (args.length === 0) return 'sync'
  if (args.length === 1 && args[0] === '--check') return 'check'
  if (args.length === 1 && args[0] === '--self-test') return 'self-test'
  return null
}

if (require.main === module) {
  const mode = parseMode(process.argv.slice(2))
  if (!mode) {
    console.error('usage: node scripts/sync-agents-skills.js [--check | --self-test]')
    process.exit(2)
  }
  try {
    if (mode === 'self-test') selfTest()
    else process.exit(run(path.join(__dirname, '..'), mode === 'check'))
  } catch (e) {
    console.error(`[agents-skills] ${e.message}`)
    process.exit(1)
  }
}
