// Checks that the parts of the kit fit together: the agent, its skills, provider skills, guides and examples.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { lock, skillFolder, treeId } from '../scripts/providers.mjs';

const agent = 'qa-automation-engineer';
const skills = [
  'qa-audit', 'qa-bootstrap', // Start
  'qa-plan', 'qa-regression', 'qa-explore', // Decide what to test
  'qa-unit', 'qa-component', 'qa-mock', 'qa-api', 'qa-browser', 'qa-smoke', 'qa-load', 'qa-tdd', 'qa-fixtures', // Write tests
  'qa-review', 'qa-triage', 'qa-ci', // Keep tests reliable
];

const root = fileURLToPath(new URL('../', import.meta.url));
const exists = file => fs.existsSync(path.join(root, file));
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n', '\n');
const list = folder => fs.readdirSync(path.join(root, folder)).filter(name => name !== '.DS_Store').sort();
const markdown = folder => fs.readdirSync(path.join(root, folder), { recursive: true })
  .filter(file => file.endsWith('.md'))
  .map(file => path.posix.join(folder, file.split(path.sep).join('/')));
const matches = (text, pattern) => [...text.matchAll(pattern)].map(match => match[1]);

const skillFile = name => `.github/skills/${name}/SKILL.md`;
const copied = markdown('.github'); // Teams can copy this folder into their own repositories.
const guides = ['README.md', 'CONTRIBUTING.md', ...markdown('docs'), 'examples/draft-editor/README.md'];

/** Splits a file into its settings and its text. The kit writes settings as JSON values, one per line. */
function parse(file) {
  const [, head, body] = read(file).match(/^---\n([^]+?)\n---\n([^]*)$/) ?? assert.fail(`${file} has no settings`);
  const settings = Object.fromEntries(head.split('\n').map(line => {
    const [, key, value] = line.match(/^([a-zA-Z-]+): (.+)$/) ?? assert.fail(`${file}: can't read "${line}"`);
    return [key, key === 'name' ? value : JSON.parse(value)];
  }));
  return { settings, body };
}

test('every provider skill is an exact copy of the published version', () => {
  assert.deepEqual(list('.agents/skills'), Object.keys(lock).sort());
  const notices = read('.agents/THIRD_PARTY_NOTICES.md').split('\n## ');
  for (const [name, { tree, repository, license }] of Object.entries(lock)) {
    assert.equal(treeId(skillFolder(name)), tree, `${name} was edited. Run: node scripts/providers.mjs restore ${name}`);
    const notice = notices.find(section => section.includes(`\`${name}\``)) ?? '';
    assert.ok(notice.includes(repository) && notice.includes(`Licence: ${license}`), `the notices don't cover ${name}`);
  }
});

test('there is one agent, and it knows every skill', () => {
  assert.deepEqual(list('.github/agents'), [`${agent}.agent.md`]);
  const { settings: { description, ...rest }, body } = parse(`.github/agents/${agent}.agent.md`);
  assert.deepEqual(rest, {
    name: agent,
    tools: ['read', 'search', 'edit', 'execute'],
    skills: ['qa-rules'],
    'disable-model-invocation': true, // It can change files, so it starts only when a person chooses it.
  });
  assert.match(description, /\bUse for\b/, 'say when to use it');
  assert.deepEqual(matches(body, /^\|.*\| `(qa-[a-z]+)` \|$/gm).sort(), [...skills].sort());
});

test('every skill is complete', () => {
  assert.deepEqual(list('.github/skills'), [...skills, 'qa-rules'].sort());
  assert.equal(parse(skillFile('qa-rules')).settings['user-invocable'], false);
  for (const name of skills) {
    const { settings: { description, 'argument-hint': hint, ...rest }, body } = parse(skillFile(name));
    assert.deepEqual(rest, { name });
    assert.ok(hint, `${name} needs an argument-hint`);
    // Copilot chooses a skill by its description, so it has to say when to use it.
    assert.match(description, /\bUse (when|with|before|for)\b/, name);
    assert.ok(description.length <= 1024, `${name}: the description is too long`);
    assert.ok(body.split('\n').length < 500, `${name}: move details to references/`);
    assert.match(body, /^Load `qa-rules`/m, `${name} doesn't load the shared rules`);
    assert.ok(body.includes('](references/example.md)'), `${name} doesn't link to its example`);
  }
});

test('the README and the prompt library show every skill', () => {
  const overview = read('README.md').split('\n## What you can ask for\n')[1].split('\n## ')[0];
  const [finder, ...rest] = read('.github/qa-kit/PROMPTS.md').split('\n### /');
  const sections = Object.fromEntries(rest.map(text => [text.split('\n')[0], text]));
  assert.deepEqual(Object.keys(sections), skills);
  assert.deepEqual(matches(overview, /\| \[`\/(qa-[a-z]+)`\]\(\.github\/qa-kit\/PROMPTS\.md#\1\) \|/g), skills);
  // The README shows a few test cases of the example, without the column "Rule".
  const plan = read('.github/skills/qa-plan/references/example.md').replace(/^(\| `DRAFT_.+? \| P\d \|) \d \|/gm, '$1');
  for (const row of read('README.md').match(/^\| `DRAFT_.+$/gm)) assert.ok(plan.includes(`${row}\n`), `qa-plan's example has no ${row}`);

  for (const name of skills) {
    const [prompt] = matches(read(skillFile(name)), /\n## Example\n\n`(\/.+)`\n$/g);
    assert.ok(prompt?.startsWith(`/${name} `), `${name}: end the skill with an example prompt`);
    const shown = matches(sections[name], /^```text\n([^]+?)\n```$/gm);
    assert.ok(shown.some(text => text.replaceAll('\n', ' ') === prompt), `${name}: the library shows another prompt than the skill`);
    for (const text of shown) {
      assert.ok(text.startsWith(`/${name} `), `${name}: the library shows the prompt "${text}"`);
      assert.doesNotMatch(text, /^.{97}/m, `${name}: break the prompt into lines, or people have to scroll to read it`);
    }
    for (const file of ['references/example.md', 'SKILL.md']) {
      assert.ok(sections[name].includes(`](../skills/${name}/${file})`), `${name}: the library doesn't link to ${file}`);
    }
    assert.ok(finder.includes(`[\`/${name}\`](#${name})`), `${name} is missing in the first table of the library`);
  }
});

test('the guides name only agents and skills that exist', () => {
  const names = [...skills, 'qa-rules', agent, 'qa-prompts-skills'];
  for (const file of [...guides, ...copied]) {
    for (const name of matches(read(file), /(?<![\w./-])\/(qa-[a-z]+)\b(?![-/.])/g)) {
      assert.ok(skills.includes(name), `${file} names the skill /${name}`);
    }
    for (const name of matches(read(file), /`(qa-[a-z-]+)`/g)) {
      assert.ok(names.includes(name), `${file} names ${name}`);
    }
  }
});

test('every reference to a file of a provider skill leads somewhere', () => {
  const pattern = /`([\w-]+)`|`((?:[a-z][\w-]*\/)+[\w-]+\.md|examples\/[\w-]+\.js|(?<=→ `)[\w-]+\.md)`(?:, sections? (\d+(?:\.\d+)*)(?: and (\d+(?:\.\d+)*))?)?/g;
  let count = 0;
  for (const file of copied) {
    let skill; // A file belongs to the provider skill that was named last before it.
    for (const [, word, target, ...sections] of read(file).matchAll(pattern)) {
      if (Object.hasOwn(lock, word ?? '')) skill = word;
      if (!target) continue;
      count++;
      const full = `.agents/skills/${skill}/${target}`;
      assert.ok(exists(full), `${file}: ${skill} has no ${target}`);
      for (const section of sections.filter(Boolean)) {
        assert.match(read(full), new RegExp(`^#+ ${section}\\b`, 'm'), `${file}: ${target} has no section ${section}`);
      }
    }
  }
  assert.ok(count > 50, `Only ${count} references were found. Was the notation changed?`);
});

test('.github holds only what other repositories can use', () => {
  // Teams copy the whole folder. A workflow for this repository would then run in theirs.
  assert.deepEqual(list('.github'), ['agents', 'instructions', 'qa-kit', 'skills']);
  assert.equal(read('.github/qa-kit/LICENSE'), read('LICENSE'), 'a copy of the kit has to bring its licence');
});

test('every link leads somewhere', () => {
  const text = file => read(file).replace(/^```[^]*?^```/gm, '');
  const anchors = file => matches(text(file), /^#+ (.+)$/gm)
    .map(title => title.toLowerCase().replace(/[^\w\- ]/g, '').replaceAll(' ', '-'));
  for (const file of [...guides, ...copied, 'CHANGELOG.md', '.agents/THIRD_PARTY_NOTICES.md']) {
    for (const link of matches(text(file), /\]\(([^)\s]+)\)/g)) {
      if (link.startsWith('https://')) continue;
      const [name, anchor] = link.split('#');
      const target = name ? path.posix.join(path.posix.dirname(file), name) : file;
      assert.ok(exists(target), `${file}: ${link}`);
      if (anchor) assert.ok(anchors(target).includes(anchor), `${file}: ${link}`);
      // A skill has to work alone, and a copy has no README, docs or practice application.
      const [skill] = file.match(/^\.github\/skills\/[^/]+\//) ?? [];
      if (skill) assert.ok(target.startsWith(skill), `${file}: ${link} leaves the skill`);
      else if (file.startsWith('.github/')) assert.match(target, /^\.(github|agents)\//, `${file}: ${link} isn't copied`);
    }
  }
});

test('SOURCES shows the version of every provider skill and who uses it', () => {
  const rows = read('.github/qa-kit/SOURCES.md').split('\n').filter(line => line.startsWith('| [`'));
  assert.equal(rows.length, Object.keys(lock).length);
  for (const [name, { repository, commit, path: folder }] of Object.entries(lock)) {
    const row = rows.find(line => line.startsWith(`| [\`${name}\`](${repository}/tree/${commit}/${folder}) |`));
    assert.ok(row, `update the link for ${name}`);
    const users = skills.filter(skill => read(skillFile(skill)).includes(`\`${name}\``));
    assert.ok(users.length, `no skill uses ${name}`);
    assert.deepEqual(matches(row, /`\/(qa-[a-z]+)`/g).sort(), users.sort(), `who uses ${name}`);
    assert.ok(read(skillFile('qa-rules')).includes(`\`${name}\``), `qa-rules doesn't mention ${name}`);
  }
});

test('the rules for test files apply to test files only', () => {
  const yes = [
    'tests/saving/saves.spec.ts', 'draft.test.ts', 'src/quantity-form.test.tsx', 'e2e/pages/draft-page.ts',
    'apps/shop/e2e/save.e2e.ts', 'k6/scripts/saving-a-draft.js',
    'tests/Drafts.Tests/DraftApiTests.cs', 'src/Drafts.Tests/Builders/DraftBuilder.cs', 'DraftTest.cs',
  ];
  const no = [
    'src/app/draft.ts', 'src/quantity-form.tsx', 'src/app/testing-guide.ts', 'playwright.config.ts', 'src/app/draft.spec.html',
    'src/Drafts/DraftService.cs', 'Program.cs', 'src/Drafts/TestDataOptions.cs', 'src/Drafts.Tests/Drafts.Tests.csproj',
  ];
  assert.deepEqual(list('.github/instructions'), ['qa-tests.instructions.md']);
  const globs = parse('.github/instructions/qa-tests.instructions.md').settings.applyTo.split(',');
  assert.deepEqual([...yes, ...no].filter(file => globs.some(glob => path.posix.matchesGlob(file, glob))), yes);
});

test('the examples show the files of the practice application', () => {
  const app = file => read(`examples/draft-editor/${file}`);
  const shown = {
    'qa-bootstrap': ['playwright.config.ts', 'tests/fixtures.ts', 'tests/seed.spec.ts', '.gitignore'],
    'qa-unit': ['quantity.mjs', 'quantity.spec.ts'],
    'qa-mock': ['tests/saving/says-when-draft-was-not-saved.spec.ts'],
    'qa-api': ['tests/api/saving-a-draft.spec.ts'],
    'qa-browser': ['tests/fixtures.ts', 'tests/seed.spec.ts', 'tests/saving/keeps-typed-quantity-when-save-is-refused.spec.ts'],
    'qa-load': ['k6/scripts/saving-a-draft.js'],
  };
  for (const [name, files] of Object.entries(shown)) {
    const example = read(`.github/skills/${name}/references/example.md`);
    for (const file of files) assert.ok(example.includes(`\n${app(file)}\`\`\``), `${name} shows another ${file}`);
  }
  const plan = app('specs/saving-a-draft.plan.md');
  const [excerpt] = matches(read('.github/skills/qa-browser/references/example.md'), /```markdown\n([^]+?)```/g);
  assert.ok(plan.includes(excerpt), 'qa-browser shows another plan');
  for (const [, id, file] of plan.matchAll(/^\*\*Case ID:\*\* (.+)\n\n\*\*File:\*\* `(.+)`$/gm)) {
    assert.match(app(file), new RegExp(`\\btest\\(['\`]${id} `), `${file} doesn't test ${id}`);
  }
});

test('the workflow templates are safe to copy', () => {
  const template = name => read(`.github/skills/qa-ci/assets/${name}`);
  for (const name of ['pr.yml', 'smoke.yml', 'regression.yml']) {
    const workflow = template(name);
    const count = text => workflow.split(text).length - 1;
    for (const action of matches(workflow, /uses: (.+)/g)) assert.match(action, /^[\w-]+\/[\w-]+@[0-9a-f]{40} # v\d/, name);
    assert.ok(workflow.includes('\npermissions:\n  contents: read\n'), name);
    assert.ok(count('\n    runs-on:') > 0, name);
    assert.equal(count('\n    timeout-minutes:'), count('\n    runs-on:'), `${name}: every job needs a time limit`);
    assert.equal(count('persist-credentials: false'), count('uses: actions/checkout@'), `${name}: don't keep the token`);
  }
  assert.doesNotMatch(template('pr.yml'), /secrets\.|pull_request_target/);
  assert.match(template('smoke.yml'), /check-build\.sh\n[^]+npx playwright test --grep @smoke\n[^]+check_report\.py/);
  assert.match(template('smoke.yml'), /\n      build:.*\n.*\n        required: true\n/, 'smoke.yml: the caller must name the build');
  assert.match(template('smoke.yml'), /\n      QA_PASSWORD:.*\n        required: true\n/, 'smoke.yml: the caller must pass the password');
  // The build is checked before and after the tests. Otherwise a result could belong to another build.
  assert.match(template('regression.yml'), /check-build\.sh\n[^]+npx playwright test [^]+check-build\.sh\n[^]+check_report\.py/);
});
