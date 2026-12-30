// Tests for install.mjs. They install a small made-up kit into a temporary folder.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const record = '.github/qa-kit/installed.json';
const facts = '.github/instructions/qa-project.instructions.md';
const role = '.github/agents/qa-planner.agent.md';
const skill = '.github/skills/qa-plan/SKILL.md';
const vendored = '.agents/skills/vitest/SKILL.md';

class Folder {
  constructor(root) {
    this.root = root;
    fs.mkdirSync(root, { recursive: true });
  }
  path(file) {
    return path.join(this.root, file);
  }
  write(files) {
    for (const [file, text] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(this.path(file)), { recursive: true });
      fs.writeFileSync(this.path(file), text);
    }
  }
  delete(file) {
    fs.rmSync(this.path(file));
  }
  /** Every file and its content, without Git's own files. */
  get contents() {
    return Object.fromEntries(fs.readdirSync(this.root, { recursive: true, withFileTypes: true })
      .filter(entry => entry.isFile())
      .map(entry => path.relative(this.root, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
      .filter(file => !file.startsWith('.git/'))
      .sort()
      .map(file => [file, fs.readFileSync(this.path(file), 'utf8')]));
  }
}

/** A kit, a repository and a function that runs the kit's installer on the repository. */
function setUp(t) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa kit ')); // The space in the path is on purpose.
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const kit = new Folder(path.join(temp, 'kit'));
  const kitFiles = {
    [vendored]: 'vitest 1\n',
    [role]: 'planner 1\n',
    '.github/instructions/qa-tests.instructions.md': 'rules 1\n',
    '.github/qa-kit/START.md': 'start 1\n',
    [skill]: 'plan 1\r\n', // Windows line endings must survive the copy.
    '.github/skills/qa-plan/references/example.md': 'example 1\n',
  };
  kit.write({
    ...kitFiles,
    'plugin.json': '{ "version": "1.0.0", "repository": "https://example.com/kit" }',
    'README.md': 'not part of a copy',
    '.github/skills/.DS_Store': 'not part of a copy',
    '.github/skills/qa-plan/scripts/__pycache__/check.pyc': 'not part of a copy',
  });
  fs.copyFileSync(fileURLToPath(new URL('../install.mjs', import.meta.url)), kit.path('install.mjs'));

  const repository = new Folder(path.join(temp, 'repository'));
  repository.write({ '.git/HEAD': '', 'src/app.ts': 'app', [facts]: 'facts' });

  const run = (args, { exit = 0, target = repository.root } = {}) => {
    const result = spawnSync(process.execPath, [kit.path('install.mjs'), target, ...args], { encoding: 'utf8' });
    assert.equal(result.status, exit, result.stdout + result.stderr);
    return result.stdout + result.stderr;
  };
  return { temp, kit, kitFiles, repository, run };
}

test('without --apply it only shows what would change', t => {
  const { repository, run } = setUp(t);
  const before = repository.contents;
  const output = run([]);
  assert.match(output, /new +\.github\/skills\/qa-plan \(2 files\)\n/);
  assert.match(output, /6 new, 0 changed, 0 removed, 0 unchanged\nNothing was written/);
  assert.deepEqual(repository.contents, before);
});

test('it copies the kit exactly, and a second run changes nothing', t => {
  const { kitFiles, repository, run } = setUp(t);
  run(['--apply']);
  const { [record]: saved, ...files } = repository.contents;
  assert.deepEqual(files, { 'src/app.ts': 'app', [facts]: 'facts', ...kitFiles });
  assert.deepEqual(Object.keys(JSON.parse(saved).files).sort(), Object.keys(kitFiles).sort());

  assert.match(run(['--apply']), /0 new, 0 changed, 0 removed, 6 unchanged/);
  assert.deepEqual(repository.contents, { ...files, [record]: saved });
});

test('an upgrade adds, replaces and removes files', t => {
  const { kit, repository, run } = setUp(t);
  run(['--apply']);
  kit.write({ [skill]: 'plan 2\n', '.github/skills/qa-new/SKILL.md': 'new 2\n' });
  kit.delete(vendored);

  assert.match(run(['--apply']), /1 new, 1 changed, 1 removed, 4 unchanged/);
  const files = repository.contents;
  assert.equal(files[skill], 'plan 2\n');
  assert.equal(files['.github/skills/qa-new/SKILL.md'], 'new 2\n');
  assert.equal(fs.existsSync(repository.path('.agents')), false, 'an empty folder stayed behind');
  assert.match(run([]), /0 new, 0 changed, 0 removed, 6 unchanged/);
});

for (const [name, args] of [['an upgrade', ['--apply']], ['a removal', ['--remove', '--apply']]]) {
  test(`a file that somebody changed stops ${name}`, t => {
    const { kit, repository, run } = setUp(t);
    run(['--apply']);
    kit.write({ [skill]: 'plan 2\n', [role]: 'planner 2\n' });
    repository.write({ [role]: 'our own planner\n' });
    const before = repository.contents;
    assert.match(run(args, { exit: 1 }), /conflict +\.github\/agents\/qa-planner\.agent\.md\n[^]*Nothing was written/);
    assert.deepEqual(repository.contents, before);
  });
}

test("a file that was there before the kit isn't overwritten", t => {
  const { repository, run } = setUp(t);
  repository.write({ [skill]: 'our own plan\n' });
  const before = repository.contents;
  assert.match(run(['--apply'], { exit: 1 }), /conflict +\.github\/skills\/qa-plan\/SKILL\.md\n/);
  assert.deepEqual(repository.contents, before);
});

test('--keep leaves a file or folder alone, also in later upgrades', t => {
  const { kit, repository, run } = setUp(t);
  repository.write({ [role]: 'our own planner\n' });
  run(['--apply', '--keep', role, '--keep', '.agents\\skills\\']); // A path from a Windows shell works too.
  assert.equal(repository.contents[role], 'our own planner\n');
  assert.equal(repository.contents[vendored], undefined);

  kit.write({ [role]: 'planner 2\n', [skill]: 'plan 2\n' });
  assert.match(run(['--apply']), /0 new, 1 changed, 0 removed/);
  assert.equal(repository.contents[role], 'our own planner\n');
  assert.equal(repository.contents[skill], 'plan 2\n');

  run(['--remove', '--apply']);
  assert.deepEqual(repository.contents, { 'src/app.ts': 'app', [facts]: 'facts', [role]: 'our own planner\n' });
});

test('--keep works for the folder that holds the record', t => {
  const { repository, run } = setUp(t);
  run(['--apply', '--keep', '.github/qa-kit']);
  assert.equal(repository.contents['.github/qa-kit/START.md'], undefined);
  assert.match(run(['--apply']), /0 new, 0 changed, 0 removed, 5 unchanged/);
});

test("other line endings aren't a change", t => {
  const { kit, repository, run } = setUp(t);
  run(['--apply']);
  repository.write({ [role]: 'planner 1\r\n', [skill]: 'plan 1\n' });
  assert.match(run([]), /0 new, 0 changed, 0 removed, 6 unchanged/);
  kit.write({ [role]: 'planner 2\n' });
  run(['--apply']);
  assert.equal(repository.contents[role], 'planner 2\n');
});

test('--remove takes out the kit and nothing else', t => {
  const { repository, run } = setUp(t);
  const before = repository.contents;
  run(['--apply']);
  const installed = repository.contents;
  assert.match(run(['--remove']), /0 new, 0 changed, 6 removed, 0 unchanged\nNothing was written/);
  assert.deepEqual(repository.contents, installed);
  run(['--remove', '--apply']);
  assert.deepEqual(repository.contents, before);
  assert.deepEqual(fs.readdirSync(repository.path('.github')), ['instructions']);
  assert.match(run(['--remove', '--apply'], { exit: 1 }), /Nothing to remove/);
});

test('it never writes or deletes through a link', t => {
  const { temp, kit, repository, run } = setUp(t);
  run(['--apply']);
  // Everything inside the linked folder looks like the kit's own, unmodified files.
  const outside = path.join(temp, 'outside');
  fs.renameSync(repository.path('.github/skills'), outside);
  fs.symlinkSync(outside, repository.path('.github/skills'), 'junction');
  const before = new Folder(outside).contents;
  kit.write({ [skill]: 'plan 2\n', '.github/skills/qa-new/SKILL.md': 'new 2\n' });
  for (const args of [['--apply'], ['--remove', '--apply']]) {
    assert.match(run(args, { exit: 1 }), /conflict +\.github\/skills\/qa-plan\/SKILL\.md\n/);
    assert.deepEqual(new Folder(outside).contents, before);
  }
});

test("a record can't make it delete files outside the kit's folders", t => {
  const { repository, run } = setUp(t);
  run(['--apply']);
  const saved = JSON.parse(repository.contents[record]);
  const app = createHash('sha256').update('app').digest('hex');
  saved.files['src/app.ts'] = app;
  saved.files['.github/skills/../../src/app.ts'] = app;
  repository.write({ [record]: JSON.stringify(saved) });
  assert.match(run(['--remove', '--apply']), /6 removed/);
  assert.equal(repository.contents['src/app.ts'], 'app');
});

for (const text of ['<<<<<<< HEAD\n{}', '[]', '{ "keep": [] }']) {
  test(`a damaged record stops it: ${JSON.stringify(text)}`, t => {
    const { repository, run } = setUp(t);
    run(['--apply']);
    repository.write({ [record]: text });
    const before = repository.contents;
    assert.match(run(['--apply'], { exit: 1 }), /installed\.json is damaged/);
    assert.deepEqual(repository.contents, before);
  });
}

test('from a Git checkout it copies only files that Git tracks', t => {
  const { kit, repository, run } = setUp(t);
  const git = (...args) => execFileSync('git', ['-C', kit.root, ...args]);
  git('init', '-q');
  git('add', '.agents', role, skill);
  kit.write({ '.github/qa-kit/notes.md': 'a private note' });
  assert.match(run(['--apply']), /3 new/);
  assert.deepEqual(Object.keys(JSON.parse(repository.contents[record]).files).sort(), [vendored, role, skill].sort());
});

test('it refuses a wrong target or option', t => {
  const { temp, kit, repository, run } = setUp(t);
  kit.write({ '.git/HEAD': '' });
  const before = repository.contents;
  assert.match(run(['--apply'], { target: kit.root, exit: 1 }), /This is the kit itself/);
  assert.match(run(['--apply'], { target: repository.path('src'), exit: 1 }), /isn't the top folder of a Git repository/);
  assert.match(run(['--apply'], { target: path.join(temp, 'missing'), exit: 1 }), /no such file or directory/);
  assert.match(run(['--aply'], { exit: 1 }), /Unknown option '--aply'/);
  assert.match(run(['another', '--apply'], { exit: 1 }), /Usage:/);
  assert.deepEqual(repository.contents, before);
});
