#!/usr/bin/env node

const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..')
const FIXTURE = '.claude/evals/article-skill-routing.json'
const COMMAND = '.claude/commands/eval-article-skill-routing.md'

function skillNameFromPath(p) {
  const m = typeof p === 'string' && p.match(/^\.(?:claude|agents)\/skills\/([a-z0-9_-]+)\/SKILL\.md$/)
  return m ? m[1] : null
}

function frontMatterValue(markdown, key) {
  const match = String(markdown).match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) return null
  const line = match[1].split(/\r?\n/).find((row) => row.startsWith(`${key}:`))
  if (!line) return null
  // Routing metadata currently uses single-line scalar values only.
  const raw = line.slice(key.length + 1).trim()
  if (/^[>|#]/.test(raw)) return null
  return raw.replace(/^(["'])(.*)\1$/, '$2').trim() || null
}

function validateCandidateFiles(data, files) {
  const errors = []
  for (const file of data.candidateSkills || []) {
    const expectedName = skillNameFromPath(file)
    if (!(file in files)) {
      errors.push(`missing candidate skill file: ${file}`)
      continue
    }
    const actualName = frontMatterValue(files[file], 'name')
    const description = frontMatterValue(files[file], 'description')
    if (actualName !== expectedName) {
      errors.push(`${file}: frontmatter name must be ${expectedName}, found ${actualName || '(missing)'}`)
    }
    if (!description) errors.push(`${file}: frontmatter description is required for semantic routing`)
  }
  return errors
}

function validate(data, command) {
  const errors = []
  if (!data) return ['fixture is required']
  if (data.version !== 1) errors.push('fixture version must be 1')
  if (!Array.isArray(data.candidateSkills) || data.candidateSkills.length < 3) {
    errors.push('candidateSkills must contain at least 3 skills')
  }
  if (!Array.isArray(data.cases) || data.cases.length < 10) {
    errors.push('cases must contain at least 10 fixtures')
  }
  if (errors.length) return errors

  const names = data.candidateSkills.map(skillNameFromPath)
  if (names.some((name) => !name)) errors.push('candidateSkills must point to .claude/skills or .agents/skills/<name>/SKILL.md')
  if (new Set(names).size !== names.length) errors.push('candidateSkills must be unique')

  const ids = new Set()
  const prompts = new Set()
  const positiveCounts = new Map(names.map((name) => [name, 0]))
  let negativeCount = 0

  for (const item of data.cases) {
    if (!item || typeof item !== 'object') {
      errors.push('every case must be an object')
      continue
    }
    const id = typeof item.id === 'string' ? item.id.trim() : ''
    const prompt = typeof item.userPrompt === 'string' ? item.userPrompt.trim() : ''
    if (!id || id !== item.id || ids.has(id)) errors.push(`case id must be unique and non-empty: ${item.id || '(empty)'}`)
    ids.add(id)
    if (!prompt) errors.push(`${item.id}: userPrompt is required`)
    if (prompts.has(prompt)) errors.push(`${item.id}: duplicate userPrompt`)
    prompts.add(prompt)
    const forbiddenSkills = Array.isArray(item.forbiddenSkills) ? item.forbiddenSkills : []
    if (!Array.isArray(item.forbiddenSkills)) errors.push(`${item.id}: forbiddenSkills must be an array`)
    if (!Object.prototype.hasOwnProperty.call(item, 'expectedSkill')) {
      errors.push(`${item.id}: expectedSkill must be present (skill name or null)`)
    }

    if (item.expectedSkill == null) {
      negativeCount += 1
    } else if (!names.includes(item.expectedSkill)) {
      errors.push(`${item.id}: unknown expectedSkill ${item.expectedSkill}`)
    } else {
      positiveCounts.set(item.expectedSkill, positiveCounts.get(item.expectedSkill) + 1)
      if (forbiddenSkills.includes(item.expectedSkill)) {
        errors.push(`${item.id}: expectedSkill must not be forbidden`)
      }
    }

    for (const forbidden of forbiddenSkills) {
      if (!names.includes(forbidden)) errors.push(`${item.id}: unknown forbidden skill ${forbidden}`)
    }
  }

  for (const [name, count] of positiveCounts) {
    if (count < 3) errors.push(`${name}: expected at least 3 positive routing cases, found ${count}`)
  }
  if (negativeCount < 3) errors.push(`expected at least 3 negative routing cases, found ${negativeCount}`)

  for (const token of [
    FIXTURE,
    'frontmatter',
    'fresh reviewer',
    'expectedSkillをReviewerへ見せない',
    'none',
    'UNVERIFIED',
  ]) {
    if (!String(command).includes(token)) errors.push(`routing eval command missing token: ${token}`)
  }

  return errors
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'))
}

function reviewerInput(item, files) {
  const candidates = Object.values(files).map((markdown) => ({
    name: frontMatterValue(markdown, 'name'),
    description: frontMatterValue(markdown, 'description'),
  }))
  return { userPrompt: item.userPrompt, candidates }
}

// Keep missing reviews distinct from an explicit "none". Only score complete pairs.
function compareReviews(fixture, before, after) {
  const ids = new Set(fixture.cases.map(item => item.id))
  const skills = new Set(['none', ...fixture.candidateSkills.map(skillNameFromPath)])
  function index(rows) {
    if (!Array.isArray(rows)) throw new Error('expected an array of {id, actual}')
    const map = new Map()
    for (const row of rows) {
      if (!ids.has(row?.id) || map.has(row.id) || !skills.has(row.actual)) {
        throw new Error('invalid or duplicate review: ' + row?.id)
      }
      map.set(row.id, row.actual)
    }
    return map
  }
  const left = index(before)
  const right = index(after)
  const result = { paired: 0, bothCorrect: 0, gained: 0, lost: 0, bothWrong: 0, missing: [], errors: [],
    negatives: { paired: 0, beforeFalsePositives: 0, afterFalsePositives: 0 } }
  for (const { id, expectedSkill } of fixture.cases) {
    if (!left.has(id) || !right.has(id)) {
      result.missing.push(id)
      continue
    }
    result.paired++
    const expected = expectedSkill ?? 'none'
    const a = left.get(id)
    const b = right.get(id)
    if (expectedSkill === null) {
      result.negatives.paired++
      if (a !== 'none') result.negatives.beforeFalsePositives++
      if (b !== 'none') result.negatives.afterFalsePositives++
    }
    if (a === expected && b === expected) result.bothCorrect++
    else {
      if (a === expected) result.lost++
      else if (b === expected) result.gained++
      else result.bothWrong++
      result.errors.push({ id, expected, before: a, after: b })
    }
  }
  result.netCorrectChange = result.gained - result.lost
  result.status = result.missing.length ? 'UNVERIFIED' : result.lost || result.bothWrong ? 'FAIL' : 'PASS'
  return result
}

function selfTest() {
  const base = {
    version: 1,
    candidateSkills: [
      '.claude/skills/a/SKILL.md',
      '.claude/skills/b/SKILL.md',
      '.claude/skills/c/SKILL.md',
    ],
    cases: [
      ...['a', 'b', 'c'].flatMap((name) => [1, 2, 3].map((n) => ({
        id: `${name}-${n}`,
        userPrompt: `${name} prompt ${n}`,
        expectedSkill: name,
        forbiddenSkills: [],
      }))),
      ...[1, 2, 3].map((n) => ({
        id: `negative-${n}`,
        userPrompt: `negative prompt ${n}`,
        expectedSkill: null,
        forbiddenSkills: ['a', 'b', 'c'],
      })),
    ],
  }
  const command = `${FIXTURE} frontmatter fresh reviewer expectedSkillをReviewerへ見せない none UNVERIFIED`
  const candidateFiles = Object.fromEntries(
    base.candidateSkills.map((file) => {
      const name = skillNameFromPath(file)
      return [file, `---\nname: ${name}\ndescription: route ${name}\n---\n`]
    })
  )

  const valid = [...validate(base, command), ...validateCandidateFiles(base, candidateFiles)]
  if (valid.length) throw new Error(`valid fixture failed: ${valid.join('; ')}`)

  const assert = require('node:assert/strict')
  assert.deepEqual(reviewerInput(base.cases[0], candidateFiles), {
    userPrompt: 'a prompt 1',
    candidates: ['a', 'b', 'c'].map((name) => ({ name, description: 'route ' + name })),
  })
  for (const prefix of ['backup/', '../', '/']) {
    assert.equal(skillNameFromPath(prefix + base.candidateSkills[0]), null)
  }
  assert.equal(skillNameFromPath('.claude/skills/../SKILL.md'), null)
  assert.ok(validate(null, command).length)
  for (const [patch, expected] of [
    [{ id: ' padded ' }, 'case id'],
    [{ id: ' ' }, 'case id'],
    [{ userPrompt: ' ' }, 'userPrompt is required'],
    [{ userPrompt: ' a prompt 2 ' }, 'duplicate userPrompt'],
  ]) {
    const cases = [{ ...base.cases[0], ...patch }, ...base.cases.slice(1)]
    assert.ok(validate({ ...base, cases }, command).some((e) => e.includes(expected)))
  }

  assert.equal(skillNameFromPath('.agents/skills/example/SKILL.md'), 'example')
  assert.equal(skillNameFromPath('.agents/skills/../SKILL.md'), null)
  const collision = { ...base, candidateSkills: [...base.candidateSkills, '.agents/skills/a/SKILL.md'] }
  assert.ok(validate(collision, command).some((e) => e.includes('must be unique')))

  const answers = base.cases.map(({ id, expectedSkill }) => ({ id, actual: expectedSkill ?? 'none' }))
  const wrong = answers.map((row, i) => i === 0 ? { ...row, actual: 'none' } : row)
  assert.equal(compareReviews(base, wrong, answers).gained, 1)
  assert.equal(compareReviews(base, answers, wrong).lost, 1)
  assert.equal(compareReviews(base, wrong, wrong).bothWrong, 1)
  assert.equal(compareReviews(base, answers, answers.slice(0, -1)).status, 'UNVERIFIED')
  assert.equal(compareReviews(base, answers, [...answers].reverse()).status, 'PASS')
  assert.throws(() => compareReviews(base, answers, [...answers, answers[0]]), /duplicate/)
  assert.throws(() => compareReviews(base, answers, [{ id: 'a-1', actual: null }]), /invalid/)
  assert.throws(() => compareReviews(base, [], [{ id: 'unknown', actual: 'none' }]), /invalid/)

  const falsePositive = answers.map(row => row.actual === 'none' ? { ...row, actual: 'a' } : row)
  const regression = compareReviews(base, answers, falsePositive)
  assert.equal(regression.status, 'FAIL')
  assert.equal(regression.netCorrectChange, -3)
  assert.deepEqual(regression.negatives, { paired: 3, beforeFalsePositives: 0, afterFalsePositives: 3 })

  const tooFew = JSON.parse(JSON.stringify(base))
  tooFew.cases = tooFew.cases.filter((item) => item.id !== 'a-3')
  if (!validate(tooFew, command).some((e) => e.includes('a: expected at least 3'))) {
    throw new Error('positive-case minimum was not enforced')
  }

  const leak = validate(base, command.replace('expectedSkillをReviewerへ見せない', ''))
  if (!leak.some((e) => e.includes('expectedSkillをReviewerへ見せない'))) {
    throw new Error('answer-leak guard was not enforced')
  }

  const invalidExpected = JSON.parse(JSON.stringify(base))
  invalidExpected.cases[0].expectedSkill = 'unknown'
  if (!validate(invalidExpected, command).some((e) => e.includes('unknown expectedSkill'))) {
    throw new Error('unknown expectedSkill was not rejected')
  }

  const malformedForbidden = JSON.parse(JSON.stringify(base))
  malformedForbidden.cases[0].forbiddenSkills = 'not-an-array'
  if (!validate(malformedForbidden, command).some((e) => e.includes('forbiddenSkills must be an array'))) {
    throw new Error('malformed forbiddenSkills was not rejected safely')
  }

  for (const value of ['>-', '|', '"   "', '# comment']) {
    assert.equal(frontMatterValue(`---\ndescription: ${value}\n---`, 'description'), null)
  }

  const missingDescription = { ...candidateFiles, [base.candidateSkills[0]]: '---\nname: a\n---\n' }
  if (!validateCandidateFiles(base, missingDescription).some((e) => e.includes('frontmatter description is required'))) {
    throw new Error('missing candidate description was not rejected')
  }

  console.log('[test:article-skill-routing-eval] PASS')
}

function main() {
  if (process.argv.length === 3 && process.argv[2] === '--self-test') {
    selfTest()
    return
  }
  const fixture = readJson(FIXTURE)
  const command = fs.readFileSync(path.join(ROOT, COMMAND), 'utf8')
  const errors = validate(fixture, command)
  if (errors.length) return fail(errors)

  const candidateFiles = {}
  for (const file of fixture.candidateSkills) {
    const absolute = path.join(ROOT, file)
    if (fs.existsSync(absolute)) candidateFiles[file] = fs.readFileSync(absolute, 'utf8')
  }
  const fileErrors = validateCandidateFiles(fixture, candidateFiles)
  if (fileErrors.length) return fail(fileErrors)

  const args = process.argv.slice(2)
  if (args[0] === '--compare') {
    if (args.length !== 3) return fail(['usage: --compare before.json after.json'])
    try {
      const rows = args.slice(1).map(file => JSON.parse(fs.readFileSync(file, 'utf8')))
      const result = compareReviews(fixture, ...rows)
      console.log(JSON.stringify(result, null, 2))
      if (result.status !== 'PASS') process.exitCode = 1
    } catch (error) {
      fail([error.message])
    }
    return
  }
  if (args.length) {
    const [option, id] = args
    const item = fixture.cases.find((entry) => entry.id === id)
    if (args.length !== 2 || option !== '--reviewer-input' || !item) {
      return fail(['usage: --reviewer-input <existing-case-id>'])
    }
    console.log(JSON.stringify(reviewerInput(item, candidateFiles)))
    return
  }
  console.log('[check:article-skill-routing-eval] PASS')
}

function fail(errors) {
  console.error('[check:article-skill-routing-eval] FAIL')
  for (const error of errors) console.error(`- ${error}`)
  process.exitCode = 1
}

if (require.main === module) main()
module.exports = { skillNameFromPath, frontMatterValue, validateCandidateFiles, validate }
