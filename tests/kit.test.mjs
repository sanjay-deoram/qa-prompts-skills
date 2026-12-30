import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const kit = path.join(root, '.github');
const read = file => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const prompts = read(path.join(kit, 'qa-kit/PROMPTS.md'));
const agents = fs.readdirSync(path.join(kit, 'agents')).map(file => file.replace(/\.agent\.md$/, ''));
const skills = fs.readdirSync(path.join(kit, 'skills'));
const implementers = ['qa-angular', 'qa-browser', 'qa-dotnet'];
const readOnly = ['qa-planner', 'qa-reviewer'];

// The kit deliberately uses a small YAML subset with JSON strings and arrays.
function metadata(file) {
  const match = read(file).match(/^---\n([\s\S]+?)\n---\n/);
  assert.ok(match, `Missing frontmatter in ${file}`);
  const fields = {};
  for (const line of match[1].split('\n')) {
    const pair = line.match(/^([a-z-]+): (.+)$/);
    assert.ok(pair, `Invalid field in ${file}: ${line}`);
    const [, key, raw] = pair;
    assert.ok(!Object.hasOwn(fields, key), `Duplicate ${key} in ${file}`);
    fields[key] = key === 'name' ? raw : JSON.parse(raw);
  }
  assert.match(fields.name, /^qa-[a-z0-9]+(-[a-z0-9]+)*$/);
  assert.ok(fields.name.length <= 64);
  assert.ok(typeof fields.description === 'string' && fields.description.trim() && fields.description.length <= 1024);
  assert.equal(fields['disable-model-invocation'], true);
  assert.notEqual(fields['user-invocable'], false);
  return fields;
}

test('role tool lists stay within their intended scope', () => {
  assert.deepEqual(agents.sort(), [...implementers, ...readOnly, 'qa-ci'].sort());
  for (const name of agents) {
    const fields = metadata(path.join(kit, 'agents', name + '.agent.md'));
    assert.equal(fields.name, name);
    const expected = ['read', 'search'];
    if (!readOnly.includes(name)) expected.push('edit');
    if (implementers.includes(name)) expected.push('execute');
    assert.deepEqual(fields.tools.sort(), expected.sort(), name);
  }
});

test('each skill has a matching command, valid owner and example in the prompt library', () => {
  const sections = prompts.split(/^### /m).slice(1);
  const documented = new Set();
  for (const section of sections) {
    const [heading] = section.split('\n');
    const [, name, owners] = heading.match(/^\[(qa-[a-z-]+)\].* · (.+)$/) ?? [];
    assert.ok(skills.includes(name), heading);
    assert.ok(!documented.has(name), heading);
    documented.add(name);
    const file = path.join(kit, 'skills', name, 'SKILL.md');
    const fields = metadata(file);
    assert.equal(fields.name, name);
    assert.ok(fields['argument-hint']?.trim());
    assert.ok(heading.includes(`(../skills/${name}/SKILL.md)`));
    const roles = owners.match(/qa-[a-z-]+/g);
    assert.ok(roles?.length, heading);
    for (const role of roles) {
      assert.ok(agents.includes(role), role);
      assert.ok(read(file).includes('`' + role + '`'), `${name} does not name ${role}`);
    }
    const commands = [...section.matchAll(/^```text\n\/(qa-[a-z-]+) /gm)];
    assert.ok(commands.length > 0, name);
    for (const command of commands) assert.equal(command[1], name);
  }
  assert.deepEqual(documented, new Set(skills));
});

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? files(file) : [file];
  });
}

test('local Markdown links resolve and distributed docs are self-contained', () => {
  for (const file of [path.join(root, 'README.md'), ...files(kit).filter(p => p.endsWith('.md'))]) {
    for (const [, href] of read(file).matchAll(/\]\(([^)\s]+)\)/g)) {
      if (href.startsWith('https://')) continue;
      const [name, section] = href.split('#');
      const target = name ? path.resolve(path.dirname(file), name) : file;
      assert.ok(target.startsWith(kit + path.sep), `${file} links outside .github to ${href}`);
      assert.ok(fs.statSync(target).isFile(), href);
      if (section) {
        const anchors = [...read(target).matchAll(/^#+ (.*)$/gm)]
          .map(([, title]) => title.toLowerCase().replaceAll(' ', '-'));
        assert.ok(anchors.includes(section), href);
      }
    }
  }
});

function sandbox(t) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa kit '));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const repo = path.join(temp, 'test project');
  fs.mkdirSync(path.join(repo, '.git'), { recursive: true });
  return { temp, repo };
}

function run(repo, { source = root, apply = true, success = true } = {}) {
  const args = [path.join(source, 'install.mjs'), repo, ...(apply ? ['--apply'] : [])];
  const result = spawnSync(process.execPath, args, { encoding: 'utf8' });
  assert.equal(result.status, success ? 0 : 1, result.stderr);
  return result.stdout + result.stderr;
}

test('preview is read-only, installation is byte-exact and repeating it changes nothing', t => {
  const { repo } = sandbox(t);
  const target = path.join(repo, '.github');
  assert.match(run(repo, { apply: false }), /Preview only/);
  assert.equal(fs.existsSync(target), false);
  run(repo);
  assert.equal(files(target).length, files(kit).length);
  for (const file of files(kit)) {
    assert.deepEqual(fs.readFileSync(path.join(target, path.relative(kit, file))), fs.readFileSync(file));
  }
  assert.equal(fs.existsSync(path.join(target, 'workflows')), false);
  assert.match(run(repo), /\n0 new,/);
});

test('an existing conflict prevents every write', t => {
  const { repo } = sandbox(t);
  const file = path.join(repo, '.github/skills/qa-xunit/SKILL.md');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, 'project-owned');
  assert.match(run(repo, { success: false }), /Conflict/);
  assert.deepEqual(files(repo), [file]);
  assert.equal(read(file), 'project-owned');
});

test('linked destination directories are not traversed', t => {
  const { temp, repo } = sandbox(t);
  const outside = path.join(temp, 'unrelated');
  fs.mkdirSync(outside);
  fs.symlinkSync(outside, path.join(repo, '.github'), 'junction');
  assert.match(run(repo, { success: false }), /Linked or invalid/);
  assert.deepEqual(files(outside), []);
});

test('incomplete bundles and unexpected local data cannot be distributed', t => {
  const { temp, repo } = sandbox(t);
  const source = path.join(temp, 'source');
  fs.cpSync(kit, path.join(source, '.github'), { recursive: true });
  fs.copyFileSync(path.join(root, 'install.mjs'), path.join(source, 'install.mjs'));
  const options = { source, success: false };
  for (const name of ['PROJECT.md', '.env', 'result.trx']) {
    const extra = path.join(source, '.github/qa-kit', name);
    fs.writeFileSync(extra, 'local data');
    assert.match(run(repo, options), /Unexpected kit file/);
    fs.unlinkSync(extra);
  }
  fs.unlinkSync(path.join(source, '.github/qa-kit/RULES.md'));
  assert.match(run(repo, options), /Incomplete kit/);
  assert.equal(fs.existsSync(path.join(repo, '.github')), false);
});

test('protected regression checks both builds and releases on failure', {
  skip: process.platform === 'win32' && 'The template runs under Bash on Linux',
}, t => {
  const { repo } = sandbox(t);
  const workflow = read(path.join(kit, 'qa-kit/ci/regression.yml.example'));
  const steps = [...workflow.matchAll(/^        run: \|\n((?:          .*\n)+)/gm)];
  assert.equal(steps.length, 1);
  const script = steps[0][1].replace(/^          /gm, '');
  const adapters = path.join(repo, '.github/qa-adapters');
  fs.mkdirSync(adapters, { recursive: true });
  fs.mkdirSync(path.join(repo, '.github/qa-kit/ci'), { recursive: true });
  // Deliberately use stub adapters and checker. No real services, credentials or browser.
  for (const name of ['preflight', 'acquire', 'confirm-build', 'run-real', 'release']) {
    fs.writeFileSync(path.join(adapters, name + '.sh'), [
      'set -euo pipefail',
      'name=$(basename "$0" .sh)',
      'echo "$name" >> calls',
      'if [[ "$name" = "$INJECT" ]]; then exit 7; fi',
      'if [[ "$name" = confirm-build && -e "$1/qa.json" && "$INJECT" = post ]]; then exit 8; fi',
      'if [[ "$name" = run-real && "$INJECT" != missing ]]; then echo "{}" > "$2"; fi',
    ].join('\n'));
  }
  const stub = 'python3() { [[ "$2" = playwright && -s "$3" ]]; }\n';
  const attempts = ['none', 'preflight', 'acquire', 'confirm-build', 'run-real', 'post', 'release', 'missing'];
  for (const failure of attempts) {
    fs.writeFileSync(path.join(repo, 'calls'), '');
    const result = spawnSync('bash', ['-c', stub + script], {
      cwd: repo, timeout: 5000, encoding: 'utf8',
      env: { PATH: process.env.PATH, TMPDIR: repo, INJECT: failure },
    });
    assert.ifError(result.error);
    assert.equal(result.status === 0, failure === 'none', failure + ' ' + result.stderr);
    const calls = read(path.join(repo, 'calls')).trim().split('\n');
    assert.equal(calls[0], 'preflight');
    if (failure === 'preflight') assert.deepEqual(calls, ['preflight']);
    else assert.equal(calls.at(-1), 'release');
    if (['acquire', 'confirm-build'].includes(failure)) assert.ok(!calls.includes('run-real'));
    if (calls.includes('run-real')) {
      assert.deepEqual(calls, ['preflight', 'acquire', 'confirm-build', 'run-real', 'confirm-build', 'release']);
    }
  }
});
