// Runs the script in the regression workflow template with stand-ins for the four scripts that a team
// writes. No browser, network or test environment is used.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const template = fs.readFileSync(new URL('../.github/skills/qa-ci/assets/regression.yml', import.meta.url), 'utf8')
  .replaceAll('\r\n', '\n');
const script = template.match(/^ {8}run: \|\n((?: {10}.*\n)+)/m)[1].replace(/^ {10}/gm, '');

const [check, reserve, run, report, release] = ['check-target.sh', 'reserve.sh', 'run.sh', 'check_report.py', 'release.sh'];

/** Runs the script. `fail` maps "script" or "script:n-th call" to an exit code. */
function regression(t, fail = {}) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'qa regression '));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  const scripts = path.join(folder, '.github/qa');
  fs.mkdirSync(scripts, { recursive: true });
  for (const name of [check, reserve, run, release]) {
    const exits = Object.entries(fail)
      .filter(([key]) => key.split(':')[0] === name)
      .map(([key, code]) => `if [ "$call" = ${key.split(':')[1] ?? '"$call"'} ]; then exit ${code}; fi`);
    fs.writeFileSync(path.join(scripts, name),
      [`echo ${name} >> calls`, `call=$(grep -c '^${name}$' calls)`, ...exits, 'exit 0'].join('\n'));
  }
  // Notes the arguments, so that a swapped report and list of cases would be noticed.
  fs.writeFileSync(path.join(scripts, report), [
    'import sys',
    'assert sys.argv[1:] == ["playwright", "regression.json", ".github/qa/regression.json"], sys.argv',
    `open("calls", "a").write("${report}\\n")`,
    `sys.exit(${fail[report] ?? 0})`,
  ].join('\n'));
  const result = spawnSync('bash', ['-c', script], {
    cwd: folder,
    encoding: 'utf8',
    timeout: 20_000,
    env: { PATH: process.env.PATH, PLAYWRIGHT_JSON_OUTPUT_FILE: 'regression.json' },
  });
  assert.ifError(result.error);
  const calls = fs.readFileSync(path.join(folder, 'calls'), 'utf8').trim().split('\n');
  return { exit: result.status, calls };
}

const cases = [
  ['everything works', {}, 0, [check, reserve, check, run, check, report, release]],
  ['the wrong build is deployed', { [check]: 1 }, 1, [check]],
  ['the environment is already booked', { [reserve]: 1 }, 1, [check, reserve, release]],
  ['the build changes after booking', { [`${check}:2`]: 1 }, 1, [check, reserve, check, release]],
  ['a test fails', { [run]: 3 }, 3, [check, reserve, check, run, check, release]],
  ['the build changes during the tests', { [`${check}:3`]: 1 }, 1, [check, reserve, check, run, check, release]],
  ['a required case is missing', { [report]: 1 }, 1, [check, reserve, check, run, check, report, release]],
  ['the clean-up fails', { [release]: 1 }, 1, [check, reserve, check, run, check, report, release]],
  ['a test and the clean-up fail', { [run]: 3, [release]: 1 }, 1, [check, reserve, check, run, check, release]],
];

for (const [name, fail, exit, calls] of cases) {
  test(`regression run: ${name}`, { skip: process.platform === 'win32' && 'The workflow runs in Bash' }, t => {
    assert.deepEqual(regression(t, fail), { exit, calls });
  });
}
