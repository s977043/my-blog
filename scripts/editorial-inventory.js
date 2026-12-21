#!/usr/bin/env node
// Read-only catalog. A skill outside the routing fixture is not necessarily missing a test.
const fs = require('node:fs')
const path = require('node:path')
const { frontMatterValue } = require('./check-article-skill-routing-eval')
const fixture = require('../.claude/evals/article-skill-routing.json')
const root = path.resolve(__dirname, '..')
function list(dir, pattern) {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true })
    .filter(entry => entry.isFile() && pattern.test(entry.name))
    .map(entry => dir + '/' + entry.name).sort()
}
const skills = ['.agents/skills', '.claude/skills'].flatMap(dir =>
  fs.readdirSync(path.join(root, dir)).sort().flatMap(folder => {
    const file = dir + '/' + folder + '/SKILL.md'
    if (!fs.existsSync(path.join(root, file))) return []
    const md = fs.readFileSync(path.join(root, file), 'utf8')
    const name = frontMatterValue(md, 'name')
    const description = frontMatterValue(md, 'description')
    if (name !== folder || !description) throw new Error('Check skill metadata: ' + file)
    return [{ file, name, description, routingCandidate: fixture.candidateSkills.includes(file) }]
  }))
const catalog = {
  skills,
  commands: list('.claude/commands', /\.md$/),
  agents: list('.claude/agents', /\.md$/),
  workflows: list('.claude/workflows', /\.js$/),
  scripts: list('scripts', /\.(m?js|sh|py)$/),
  ci: list('.github/workflows', /\.ya?ml$/),
}
const counts = Object.fromEntries(Object.entries(catalog).map(([key, items]) => [key, items.length]))
console.log(JSON.stringify({ counts, ...catalog }, null, 2))
