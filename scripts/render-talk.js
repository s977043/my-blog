'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');

const MARP_VERSION = '4.5.1';
const sha256 = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

function execute(run, command, args, cwd, timeout) {
  const result = run(command, args, { cwd, timeout, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], shell: false });
  if (result.error || result.status !== 0) {
    throw new Error(`${command} failed: ${result.error?.message || result.signal || result.status}\n${result.stderr || ''}`);
  }
  return { stdout: result.stdout || '', stderr: result.stderr || '' };
}

function renderTalk({ root, slug, marp = 'marp', allowLocalFiles = false, run = spawnSync }) {
  if (!/^_?[a-z0-9][a-z0-9-]*$/.test(slug || '')) throw new Error('Invalid talk slug');
  const talks = path.join(fs.realpathSync(root), 'talks');
  const talk = path.join(talks, slug);
  const deck = path.join(talk, 'deck.md');
  if (fs.realpathSync(talk) !== talk || !fs.lstatSync(deck).isFile()) {
    throw new Error('Talk and deck must be regular repository paths (no symlinks)');
  }
  const version = execute(run, marp, ['--version'], talk, 10000);
  const versionLine = `${version.stdout}\n${version.stderr}`.trim();
  if (!/^(?:@marp-team\/marp-cli\s+|marp-cli\s+|marp\s+)?v?4\.5\.1(?:\s|$)/m.test(versionLine)) {
    throw new Error(`Expected Marp CLI ${MARP_VERSION}, got ${versionLine}`);
  }
  const build = path.join(talk, 'build');
  fs.mkdirSync(build, { recursive: true });
  if (fs.realpathSync(build) !== build) throw new Error('Build path must not be a symlink');
  const directory = fs.mkdtempSync(path.join(build, 'render-'));
  const pdf = path.join(directory, 'deck.pdf');
  const args = ['--no-config-file', '--no-stdin', '--pdf', '--output', pdf];
  if (allowLocalFiles) args.push('--allow-local-files');
  args.push(deck);
  const sourceHash = sha256(deck);
  const result = execute(run, marp, args, talk, 120000);
  if (!fs.existsSync(pdf) || !fs.lstatSync(pdf).isFile() || fs.readFileSync(pdf).subarray(0, 5).toString() !== '%PDF-') {
    throw new Error('Renderer did not produce a PDF');
  }
  if (sourceHash !== sha256(deck)) throw new Error('Deck changed during rendering');
  const manifest = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    source: `talks/${slug}/deck.md`,
    sourceSha256: sourceHash,
    artifact: 'deck.pdf',
    artifactSha256: sha256(pdf),
    marpVersion: versionLine,
    nodeVersion: process.version,
    platform: `${process.platform}/${process.arch}`,
    command: [marp, ...args],
    allowLocalFiles,
    stdout: result.stdout,
    stderr: result.stderr,
    generation: 'SUCCEEDED',
    sourceVerification: 'UNVERIFIED',
    renderVerification: 'UNVERIFIED',
    rehearsalVerification: 'UNVERIFIED'
  };
  fs.writeFileSync(path.join(directory, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' });
  return directory;
}

function selfTest() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'talk-render-test-'));
  try {
    const talk = path.join(fs.realpathSync(root), 'talks', 'fixture');
    fs.mkdirSync(talk, { recursive: true });
    const deck = path.join(talk, 'deck.md');
    fs.writeFileSync(deck, '# Fixture\n');
    let mode = 'success';
    let renderArgs;
    const run = (_command, args) => {
      if (args[0] === '--version') {
        if (mode === 'missing-cli') return { error: new Error('ENOENT') };
        return { status: 0, stdout: `@marp-team/marp-cli v${mode === 'version' ? '4.4.0' : MARP_VERSION}\n` };
      }
      renderArgs = args;
      if (mode === 'failure') return { status: 1, stderr: 'render failed' };
      if (mode !== 'missing-pdf') fs.writeFileSync(args[args.indexOf('--output') + 1], mode === 'invalid-pdf' ? 'not a PDF' : '%PDF-1.7\n');
      if (mode === 'drift') fs.appendFileSync(deck, 'changed\n');
      return { status: 0, stderr: 'fixture warning' };
    };
    const options = { root, slug: 'fixture', run };
    const first = renderTalk(options);
    const manifest = JSON.parse(fs.readFileSync(path.join(first, 'manifest.json'), 'utf8'));
    assert.equal(manifest.generation, 'SUCCEEDED');
    assert.equal(manifest.renderVerification, 'UNVERIFIED');
    assert.equal(manifest.sourceSha256, sha256(deck));
    assert.equal(manifest.artifactSha256, sha256(path.join(first, 'deck.pdf')));
    assert.equal(manifest.stderr, 'fixture warning');
    assert(!renderArgs.includes('--allow-local-files'));
    assert(renderArgs.includes('--no-config-file'));
    const second = renderTalk({ ...options, allowLocalFiles: true });
    assert.notEqual(first, second);
    assert(renderArgs.includes('--allow-local-files'));
    assert.throws(() => renderTalk({ ...options, slug: '../fixture' }), /Invalid talk slug/);
    for (const [value, error] of [['missing-cli', /ENOENT/], ['version', /Expected Marp/], ['failure', /render failed/], ['missing-pdf', /did not produce/], ['invalid-pdf', /did not produce/], ['drift', /changed during rendering/]]) {
      mode = value;
      assert.throws(() => renderTalk(options), error);
    }
    assert.equal(fs.readdirSync(path.join(talk, 'build')).filter(dir => fs.existsSync(path.join(talk, 'build', dir, 'manifest.json'))).length, 2);
    console.log('render-talk self-test passed (mock renderer; no actual PDF QA)');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    if (args.length === 1 && args[0] === '--self-test') selfTest();
    else {
      if (args.length < 1 || args.length > 2 || (args.length === 2 && args[1] !== '--trusted-local-assets')) {
        throw new Error('Usage: npm run render:talk -- <slug> [--trusted-local-assets]');
      }
      if (args[1]) console.warn('Local file access enabled. Only render trusted sources in an isolated environment.');
      const directory = renderTalk({ root: path.resolve(__dirname, '..'), slug: args[0], marp: process.env.MARP_BIN || 'marp', allowLocalFiles: Boolean(args[1]) });
      console.log(`Generated: ${directory}\nRender QA: UNVERIFIED`);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
