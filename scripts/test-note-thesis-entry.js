#!/usr/bin/env node
// Run the repository workflow with a stub host. Never invoke an agent or edit an article.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor

async function testEntry(source) {
  const run = new AsyncFunction('args', 'phase', source.replace('export const meta', 'const meta'))
  const reached = new Error('first phase reached')
  const results = []
  for (const loops of [3, 5]) {
    for (const article of ['drafts/x', 'DRAFTS/x.md', 'articles_note/drafts/x.md', './articles_note\\drafts\\x.md', 'new/x', 'articles_note/published/x.md']) {
      const readOnly = /drafts/i.test(article)
      let actual
      try {
        await run({ article, loops }, (name) => {
          assert.equal(name, 'Snapshot')
          throw reached
        })
        actual = 'unexpected return'
      } catch (error) {
        if (error === reached) actual = 'snapshot'
        else if (/drafts は読み取り専用/.test(error.message)) actual = 'blocked'
        else throw error
      }
      const expected = readOnly ? 'blocked' : 'snapshot'
      results.push({ article, loops, expected, actual })
    }
  }
  return results
}

if (require.main === module) {
  const file = path.resolve(__dirname, '../.claude/workflows/note-thesis-review-loop.js')
  testEntry(fs.readFileSync(file, 'utf8')).then((rows) => {
    assert.deepEqual(rows.filter((r) => r.expected !== r.actual), [])
    console.log(`[test:note-thesis-entry] PASS (${rows.length})`)
  }).catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
module.exports = { testEntry }
