// Both hosts supply findings from a completed review. Never infer approval from CI.
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')

function formatRecord(input, actualHash) {
  const { articleHash, loops, reviewedAt, humanized, readthrough, verifiedReview, must, high } = input
  if (Object.keys(input).length !== 8 ||
      ![humanized, readthrough, verifiedReview].every(v => typeof v === 'boolean') ||
      ![loops, must, high, must + high].every(v => Number.isSafeInteger(v) && v >= 0)) {
    throw new Error('Incomplete or invalid review fields')
  }
  if (articleHash !== actualHash || !/^[a-f0-9]{40}$/.test(articleHash)) {
    throw new Error('Article changed since review')
  }
  if (typeof reviewedAt !== 'string' ||
      new Date(reviewedAt).toISOString().replace('.000Z', 'Z') !== reviewedAt) {
    throw new Error('Use UTC ISO review timestamp')
  }
  const verified = humanized && readthrough && verifiedReview
  const blocked = !readthrough || must > 0 ? 'true' : verified ? 'false' : 'unknown'
  return `<!-- publish-readiness: blocked=${blocked} mustHigh=${must + high} verified=${verified} articleHash=${articleHash} loops=${loops} reviewedAt=${reviewedAt} -->`
}

function recordFor(slug, input) {
  if (!/^[A-Za-z0-9_-]+$/.test(slug)) throw new Error('Invalid slug')
  const hash = execFileSync('git', ['hash-object', '--', 'articles/' + slug + '.md'], { encoding: 'utf8' }).trim()
  return formatRecord(input, hash)
}

if (require.main === module) {
  console.log(recordFor(process.argv[2], JSON.parse(fs.readFileSync(0, 'utf8'))))
}
module.exports = { formatRecord, recordFor }
