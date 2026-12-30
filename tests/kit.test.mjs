// Checks that the parts of the kit fit together: roles, commands, provider skills, guides and examples.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { lock, skillFolder, treeId } from '../scripts/providers.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const exists = file => fs.existsSync(path.join(root, file));
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n', '\n');
const list = folder => fs.readdirSync(path.join(root, folder)).filter(name => name !== '.DS_Store').sort();
const markdown = folder => fs.readdirSync(path.join(root, folder), { recursive: true })
  .filter(file => file.endsWith('.md'))
  .map(file => path.posix.join(folder, file.split(path.sep).join('/')));
const matches = (text, pattern) => [...text.matchAll(pattern)].map(match => match[1]);
const sorted = values => [...new Set(values)].sort();

// What each role may do, and the skills it starts with. Other agents can start the first two.
// Copilot CLI then lets them load more skills only if "skill" is in the list.
const roles = {
  'qa-planner': { tools: ['read', 'search', 'skill'], skills: ['qa-rules'] },
  'qa-reviewer': { tools: ['read', 'search', 'skill'], skills: ['qa-rules', 'test-review'] },
  'qa-angular': { tools: ['read', 'search', 'edit', 'execute'], skills: ['qa-rules', 'angular-developer', 'vitest'] },
  'qa-dotnet': { tools: ['read', 'search', 'edit', 'execute'], skills: ['qa-rules', 'test-authoring', 'dotnet-test-runner'] },
  'qa-browser': { tools: ['read', 'search', 'edit', 'execute'], skills: ['qa-rules', 'playwright-cli', 'playwright-best-practices'] },
  'qa-ci': { tools: ['read', 'search', 'edit'], skills: ['qa-rules', 'qa-ci'] },
};

// Which roles each command is for.
const testers = ['qa-angular', 'qa-dotnet', 'qa-browser'];
const commands = {
  'qa-audit': ['qa-planner'],
  'qa-plan': ['qa-planner'],
  'qa-contract': ['qa-planner'],
  'qa-fixtures': ['qa-planner'],
  'qa-regression': ['qa-planner'],
  'qa-environment': ['qa-planner'],
  'qa-bootstrap': testers,
  'qa-tdd': testers,
  'qa-vitest': ['qa-angular'],
  'qa-angular': ['qa-angular'],
  'qa-http': ['qa-angular'],
  'qa-xunit': ['qa-dotnet'],
  'qa-api': ['qa-dotnet'],
  'qa-explore': ['qa-browser'],
  'qa-browser': ['qa-browser'],
  'qa-review': ['qa-reviewer'],
  'qa-triage': ['qa-reviewer', ...testers],
  'qa-ci': ['qa-ci'],
};

const skillFile = name => `.github/skills/${name}/SKILL.md`;
const copied = markdown('.github'); // These files also end up in other repositories.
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

test('every role has the agreed tools and skills', () => {
  assert.deepEqual(list('.github/agents'), Object.keys(roles).map(name => `${name}.agent.md`).sort());
  for (const [name, { tools, skills }] of Object.entries(roles)) {
    const { settings: { description, ...rest }, body } = parse(`.github/agents/${name}.agent.md`);
    // A role that can change files starts only when a person chooses it.
    const onlyByHand = tools.includes('edit') ? { 'disable-model-invocation': true } : {};
    assert.deepEqual(rest, { name, tools, skills, ...onlyByHand });
    assert.match(description, /\bUse\b/, `${name}: say when to use it`);

    if (name === 'qa-ci') continue; // It has one command and needs no table.
    const table = matches(body, /^\|.*\| `(qa-[a-z]+)` \|$/gm);
    assert.deepEqual(table.sort(), Object.keys(commands).filter(command => commands[command].includes(name)).sort(), name);
  }
});

test('every command is complete', () => {
  assert.deepEqual(list('.github/skills'), [...Object.keys(commands), 'qa-rules'].sort());
  assert.equal(parse(skillFile('qa-rules')).settings['user-invocable'], false);
  for (const [name, users] of Object.entries(commands)) {
    const { settings: { description, 'argument-hint': hint, ...rest }, body } = parse(skillFile(name));
    assert.deepEqual(rest, { name });
    assert.ok(hint, `${name} needs an argument-hint`);
    // Copilot chooses a skill by its description, so it has to say when to use it.
    assert.match(description, /\bUse (when|with|before|for)\b/, name);
    assert.ok(description.length <= 1024, `${name}: the description is too long`);
    assert.ok(body.split('\n').length < 500, `${name}: move details to references/`);
    assert.ok(body.includes('](references/example.md)'), `${name} doesn't link to its example`);
    const [line] = body.match(/^Role: .+$/m) ?? assert.fail(`${name} doesn't name its role`);
    assert.deepEqual(sorted(matches(line, /`(qa-[a-z]+)`/g).filter(word => word in roles)), [...users].sort(), name);
  }
});

test('the README and the prompt library show every command', () => {
  const choose = read('README.md').split('\n## Choose a role\n')[1].split('\n## ')[0];
  const [finder, ...rest] = read('.github/qa-kit/PROMPTS.md').split('\n### /');
  const sections = Object.fromEntries(rest.map(text => [text.split('\n')[0], text]));
  assert.deepEqual(Object.keys(sections).sort(), Object.keys(commands).sort());

  for (const [name, users] of Object.entries(commands)) {
    const [prompt] = matches(read(skillFile(name)), /\n## Example\n\n`(\/.+)`\n$/g);
    assert.ok(prompt?.startsWith(`/${name} `), `${name}: end the skill with an example prompt`);
    assert.ok(sections[name].includes(`\n${prompt}\n`), `${name}: the library shows another prompt than the skill`);
    assert.ok(sections[name].includes(`](../skills/${name}/references/example.md)`), `${name}: link the example`);
    assert.ok(finder.includes(`[\`/${name}\`](#${name})`), `${name} is missing in the first table of the library`);
    assert.ok(choose.includes(`\`/${name}\``), `${name} is missing in the README`);
    if (users.length > 1) continue;
    assert.ok(sections[name].split('```')[0].includes(`Role \`${users[0]}\``), `${name}: the library names another role`);
    assert.match(choose, new RegExp(`^\\| \`${users[0]}\` .*\`/${name}\``, 'm'), `${name}: the README names another role`);
  }
  for (const [name, { tools }] of Object.entries(roles)) {
    const can = tools.filter(tool => !['search', 'skill'].includes(tool)).join(', ').replace('execute', 'run');
    assert.ok(choose.includes(`| \`${name}\` | ${can} |`), `README: what ${name} can do`);
  }
});

test('the guides name only commands, roles and skills that exist', () => {
  const names = [...Object.keys(commands), ...Object.keys(roles), 'qa-rules', 'qa-marketplace'];
  for (const file of [...guides, ...copied]) {
    for (const name of matches(read(file), /(?<![\w./-])\/(qa-[a-z]+)\b(?![-/.])/g)) {
      assert.ok(name in commands, `${file} names the command /${name}`);
    }
    for (const name of matches(read(file), /`(qa-[a-z]+)`/g)) {
      assert.ok(names.includes(name), `${file} names ${name}`);
    }
  }
});

test('every reference to a file of a provider skill leads somewhere', () => {
  const pattern = /`([\w-]+)`|`((?:[a-z][\w-]*\/)+[\w-]+\.md)`(?:, sections? (\d+(?:\.\d+)*)(?: and (\d+(?:\.\d+)*))?)?/g;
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
  assert.ok(count > 60, `Only ${count} references were found. Was the notation changed?`);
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
      // A skill has to work alone, and a copy of the kit has no README, docs or practice application.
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
    const users = Object.keys(commands).filter(command => read(skillFile(command)).includes(`\`${name}\``));
    assert.deepEqual(matches(row, /`\/(qa-[a-z]+)`/g).sort(), users.sort(), `who uses ${name}`);
    assert.ok(read(skillFile('qa-rules')).includes(`\`${name}\``), `qa-rules doesn't mention ${name}`);
  }
});

test('the plugin, its marketplace and the changelog have the same version', () => {
  const plugin = JSON.parse(read('plugin.json'));
  const [entry] = JSON.parse(read('.github/plugin/marketplace.json')).plugins;
  assert.deepEqual([entry.name, entry.version, entry.description], [plugin.name, plugin.version, plugin.description]);
  assert.equal(matches(read('CHANGELOG.md'), /^## (.+)$/gm)[0], plugin.version);
  for (const folder of [plugin.agents, plugin.rules, ...plugin.skills]) assert.ok(exists(folder), folder);
});

test('the rules for test files apply to test files only', () => {
  const cases = {
    'qa-typescript-tests': {
      yes: ['src/app/draft.spec.ts', 'draft.test.ts', 'e2e/pages/draft-page.ts', 'apps/shop/e2e/save.e2e.ts'],
      no: ['src/app/draft.ts', 'src/app/testing-guide.ts', 'vitest.config.ts', 'src/app/draft.spec.html'],
    },
    'qa-dotnet-tests': {
      yes: ['tests/Drafts.Tests/DraftApiTests.cs', 'src/Drafts.Tests/Builders/DraftBuilder.cs', 'DraftTest.cs'],
      no: ['src/Drafts/DraftService.cs', 'Program.cs', 'src/Drafts/TestDataOptions.cs', 'src/Drafts.Tests/Drafts.Tests.csproj'],
    },
  };
  assert.deepEqual(list('.github/instructions'), Object.keys(cases).map(name => `${name}.instructions.md`).sort());
  for (const [name, { yes, no }] of Object.entries(cases)) {
    const globs = parse(`.github/instructions/${name}.instructions.md`).settings.applyTo.split(',');
    assert.deepEqual([...yes, ...no].filter(file => globs.some(glob => path.posix.matchesGlob(file, glob))), yes, name);
  }
});

test('the Playwright examples show the files of the practice application', () => {
  const app = file => read(`examples/draft-editor/${file}`);
  const spec = 'tests/saving/keeps-typed-quantity-when-save-is-refused.spec.ts';
  const shown = {
    'qa-bootstrap': ['playwright.config.ts', 'tests/fixtures.ts', 'tests/seed.spec.ts', '.gitignore'],
    'qa-browser': ['tests/fixtures.ts', 'tests/seed.spec.ts', spec],
  };
  for (const [name, files] of Object.entries(shown)) {
    const example = read(`.github/skills/${name}/references/example.md`);
    for (const file of files) assert.ok(example.includes(`\n${app(file)}\`\`\``), `${name} shows another ${file}`);
  }
  const plan = app('specs/saving-a-draft.plan.md');
  const [excerpt] = matches(read('.github/skills/qa-browser/references/example.md'), /```markdown\n([^]+?)```/g);
  assert.ok(plan.includes(excerpt), 'qa-browser shows another plan');
  for (const [, id, file] of plan.matchAll(/^\*\*Case ID:\*\* (.+)\n\n\*\*File:\*\* `(.+)`$/gm)) {
    assert.ok(app(file).includes(`test('${id} `), `${file} doesn't test ${id}`);
  }
});

test('the workflow templates are safe to copy', () => {
  for (const name of ['pr.yml', 'regression.yml']) {
    const workflow = read(`.github/skills/qa-ci/assets/${name}`);
    const count = text => workflow.split(text).length - 1;
    for (const action of matches(workflow, /uses: (.+)/g)) assert.match(action, /^[\w-]+\/[\w-]+@[0-9a-f]{40} # v\d/, name);
    assert.ok(workflow.includes('\npermissions:\n  contents: read\n'), name);
    assert.ok(count('\n    runs-on:') > 0, name);
    assert.equal(count('\n    timeout-minutes:'), count('\n    runs-on:'), `${name}: every job needs a time limit`);
    assert.equal(count('persist-credentials: false'), count('uses: actions/checkout@'), `${name}: don't keep the token`);
  }
  assert.doesNotMatch(read('.github/skills/qa-ci/assets/pr.yml'), /secrets\.|pull_request_target/);
});
