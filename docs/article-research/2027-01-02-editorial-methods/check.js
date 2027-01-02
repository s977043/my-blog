// Run with node check.js. Verifies recorded scores and decisions, not prose semantics.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const read = file => fs.readFileSync(__dirname + '/' + file, 'utf8')
const cases = JSON.parse(read('key.json'))
const dimensions = ['reader', 'language', 'intent', 'fact']
function decide([reader, ...others]) {
  if (others.some(([a,b,c]) => c < Math.max(a,b))) return false
  return reader[2] > Math.max(reader[0], reader[1])
}
assert.equal(cases.length, 6)
const winners = []
cases.forEach(({order, original, standard, trial}, index) => {
  assert.deepEqual([...order].sort(), [0,1,2])
  assert.equal(new Set([original, standard, trial]).size, 3)
  const scores = dimensions.map(name => {
    const lines = read(name + '.md').split('\n')
    const rows = lines.filter(line => line.match(/^\|? *(\d+)/)?.[1] === String(index+1))
    assert.equal(rows.length, 1)
    const match = rows[0].match(name === 'language'
      ? /^\| \d+ \| ([1-5]) \| ([1-5]) \| ([1-5]) \|/
      : /X([1-5]) Y([1-5]) Z([1-5])/)
    assert.ok(match, name)
    return [0,1,2].map(n => Number(match[1 + order.indexOf(n)]))
  })
  if (decide(scores)) winners.push(index+1)
  console.log(index+1, scores.map(row => row.join('/')).join(' '))
})
assert.deepEqual(winners, [1,4])
const win = [3,4,5]
for (const axis of [1,2,3]) {
  const scores = [win,win,win,win]
  scores[axis] = [5,5,4]
  assert.equal(decide(scores), false)
}
assert.equal(decide([[4,5,5],win,win,win]), false)
