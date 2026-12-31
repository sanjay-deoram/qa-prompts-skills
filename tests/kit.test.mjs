// Checks that the parts of the kit fit together: the agent, its skills, provider skills, guides, scripts and examples.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { lock, skillFolder, treeId } from '../scripts/providers.mjs';

const agent = 'qa-automation-engineer';
const skills = [
  'qa-audit', 'qa-strategy', 'qa-bootstrap', // Start
  'qa-plan', 'qa-regression', 'qa-explore', // Decide what to test
  'qa-unit', 'qa-component', 'qa-mock', 'qa-api', 'qa-browser', 'qa-smoke', 'qa-load', 'qa-tdd', 'qa-fixtures', // Write tests
  'qa-review', 'qa-mutation', 'qa-triage', 'qa-ci', // Keep tests reliable
];

const root = fileURLToPath(new URL('../', import.meta.url));
const exists = file => fs.existsSync(path.join(root, file));
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n', '\n');
const list = folder => fs.readdirSync(path.join(root, folder)).filter(name => !name.startsWith('.')).sort();
const markdown = folder => fs.readdirSync(path.join(root, folder), { recursive: true })
  .filter(file => file.endsWith('.md'))
  .map(file => path.posix.join(folder, file.split(path.sep).join('/')));
const matches = (text, pattern) => [...text.matchAll(pattern)].map(match => match[1]);

const skillFile = name => `.github/skills/${name}/SKILL.md`;
const copied = markdown('.github'); // Teams can copy this folder into their own repositories.
const guides = [
  'README.md', 'CONTRIBUTING.md', ...markdown('docs'),
  'examples/draft-editor/README.md', 'examples/drafts/README.md', ...markdown('examples/drafts/docs'),
];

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
  assert.deepEqual(list('.agents/providers'), Object.keys(lock).sort());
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
  // The README shows a few test cases of the example, without the column "Criterion".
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
      if (!target || target.startsWith('docs/testing/')) continue; // docs/testing is a folder of the project
      count++;
      const full = `.agents/providers/${skill}/${target}`;
      assert.ok(exists(full), `${file}: ${skill} has no ${target}`);
      for (const section of sections.filter(Boolean)) {
        assert.match(read(full), new RegExp(`^#+ ${section}\\b`, 'm'), `${file}: ${target} has no section ${section}`);
      }
    }
  }
  assert.ok(count > 50, `Only ${count} references were found. Was the notation changed?`);
});

test('every reference to a file of another skill leads somewhere', () => {
  for (const file of copied.filter(name => name.endsWith('/SKILL.md'))) {
    for (const target of matches(read(file), /`(\.\.\/qa-[^`]+)`/g)) {
      assert.ok(exists(path.posix.join(path.posix.dirname(file), target)), `${file}: there is no ${target}`);
    }
  }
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
    const users = skills.filter(skill => markdown(`.github/skills/${skill}`).some(file => read(file).includes(`\`${name}\``)));
    assert.ok(users.length, `no skill uses ${name}`);
    assert.deepEqual(matches(row, /`\/(qa-[a-z]+)`/g).sort(), users.sort(), `who uses ${name}`);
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

test('no skill makes Copilot read more than it needs', () => {
  // Everything that a skill reads first is paid for again with every step of the chat. 4,000 characters are about 1,000 tokens.
  const limits = { skill: 6200, first: 21_000 };
  for (const name of [...skills, 'qa-rules']) {
    const text = read(skillFile(name));
    assert.ok(text.length <= limits.skill, `${name} has ${text.length} characters. Move details to references/.`);
    const [first = ''] = matches(text, /\n## Read first\n([^]*?)\n## /g);
    let provider;
    let size = 0;
    for (const [, word, chapter, own] of first.matchAll(/`([\w-]+)`|(?<=→ )`([\w./-]+\.(?:md|js))`|\]\((references\/[\w-]+\.md)\)/g)) {
      if (word) provider = word;
      else size += read(chapter ? `.agents/providers/${provider}/${chapter}` : `.github/skills/${name}/${own}`).length;
    }
    assert.ok(size <= limits.first, `${name} reads ${size} characters before it starts`);
  }
  const descriptions = [...skills, 'qa-rules'].reduce((sum, name) => sum + parse(skillFile(name)).settings.description.length, 0);
  assert.ok(descriptions <= 6000, `the descriptions have ${descriptions} characters, and every step of every chat pays for them`);
});

test('text searches in a project do not find the kit', () => {
  for (const folder of ['.agents', '.github/skills', '.github/qa-kit']) assert.match(read(`${folder}/.ignore`), /^\*$/m, folder);
});

/** The files of an example application, without anything that a build or a test run has left behind. */
const filesOf = folder => execFileSync('git', ['-C', root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard', folder], { encoding: 'utf8' })
  .split('\0').filter(file => file && exists(file));

test('the examples show code that exists in the two applications', () => {
  // These examples also have code of their own. It was run separately, in the versions that the example names.
  const own = {
    'qa-ci/references/checks.md': 1, 'qa-ci/references/example-review.md': 1,
    'qa-component/references/example-react.md': 4,
    'qa-fixtures/references/example.md': 1,
    'qa-mock/references/example-contract.md': 2,
    'qa-regression/references/example.md': 1,
    'qa-review/references/example.md': 1,
    'qa-tdd/references/example.md': 1,
    'qa-unit/references/example.md': 2, 'qa-unit/references/example-typescript.md': 4,
  };
  const code = [...filesOf('examples/drafts'), ...filesOf('examples/draft-editor')]
    .filter(file => /\.(cs|ts|mjs|js|html|json)$/.test(file) && !file.endsWith('package-lock.json')).map(read);
  let count = 0;
  for (const file of copied.filter(name => name.includes('/references/'))) {
    // A block in a list is indented.
    const blocks = [...read(file).matchAll(/^( *)```(?:csharp|ts|tsx|js|html|json)\n([^]*?)\n\1```$/gm)]
      .map(([, indent, block]) => block.split('\n').map(line => line.slice(indent.length)).join('\n'));
    count += blocks.length;
    const others = blocks.filter(block => !code.some(text => text.includes(block)));
    const name = file.replace('.github/skills/', '');
    assert.equal(others.length, own[name] ?? 0, `${name} shows code that no application has:\n${others.join('\n\n')}`);
  }
  assert.ok(count > 40, `Only ${count} examples were found`);
});

test('the practice application has a test for every case of its plan', () => {
  const app = file => read(`examples/draft-editor/${file}`);
  const plan = app('specs/saving-a-draft.plan.md');
  const [excerpt] = matches(read('.github/skills/qa-browser/references/live-page.md'), /```markdown\n([^]+?)```/g);
  assert.ok(plan.includes(excerpt), 'live-page.md shows another plan');
  for (const [, id, file] of plan.matchAll(/^\*\*Case ID:\*\* (.+)\n\n\*\*File:\*\* `(.+)`$/gm)) {
    assert.match(app(file), new RegExp(`\\btest\\(['\`]${id} `), `${file} doesn't test ${id}`);
  }
});

test('the examples show the plan, the strategy and the backlog of the reference application', () => {
  const rows = (text, pattern) => text.split('\n').filter(line => pattern.test(line));
  const app = file => read(`examples/drafts/docs/testing/${file}`);
  const show = (skill, pattern, file) => {
    const shown = rows(read(`.github/skills/${skill}/references/example.md`), pattern);
    assert.ok(shown.length, `${skill} shows no rows of ${file}`);
    for (const row of shown) assert.ok(app(file).includes(`${row}\n`), `${skill}: ${file} has no row ${row}`);
  };
  show('qa-plan', /^\| `[A-Z]+_[A-Z0-9_]+`/, 'plans/saving-a-draft.md');
  show('qa-strategy', /^\| (Unit|Integration|Component|End-to-end|Smoke|Mutation) \|/, 'strategy.md');
  show('qa-strategy', /^\| \d+ \|/, 'backlog.md');
});

const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-kit-'));
after(() => fs.rmSync(temporary, { recursive: true, force: true }));

/** A copy of the reference application in a Git repository of its own. */
function project(name, leaveOut = () => false) {
  const folder = path.join(temporary, name);
  for (const file of filesOf('examples/drafts')) {
    const target = path.relative('examples/drafts', file);
    if (leaveOut(target.replaceAll('\\', '/'))) continue;
    fs.mkdirSync(path.dirname(path.join(folder, target)), { recursive: true });
    fs.copyFileSync(path.join(root, file), path.join(folder, target));
  }
  execFileSync('git', ['init', '--quiet', folder]);
  return folder;
}
function run(script, folder, ...options) {
  // Without this limit, Git would find the repository around a temporary folder.
  const env = { ...process.env, GIT_CEILING_DIRECTORIES: temporary, LC_ALL: 'C' };
  const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(root, '.github/skills', script), ...options], { cwd: folder, encoding: 'utf8', env });
  return { status, output: (stdout + stderr).replaceAll('\r\n', '\n') };
}
const scripts = {
  scan: 'qa-audit/scripts/scan.mjs',
  scaffold: 'qa-bootstrap/scripts/scaffold.mjs',
  pipeline: 'qa-ci/scripts/pipeline.mjs',
  survivors: 'qa-mutation/scripts/survivors.mjs',
};

test('the audit script describes the reference application', () => {
  const folder = project('scan');
  const before = run(scripts.scan, folder);
  assert.equal(before.status, 0, before.output);
  assert.match(before.output, /no commits/, 'a repository without commits has no risk list');
  const git = (...options) => execFileSync('git', ['-C', folder, '-c', 'user.name=test', '-c', 'user.email=test@example.invalid', ...options]);
  git('add', '--all');
  git('commit', '--quiet', '--message', 'fix: everything');
  const { output } = run(scripts.scan, folder);
  for (const text of ['src/Drafts.Api/Drafts.Api.csproj (web, net10.0', 'endpoints: 8', 'sign-in: Cookie', 'Npgsql', 'web', 'e2e', '.github/workflows/qa-pr.yml']) {
    assert.ok(output.includes(text), `the scan doesn't show "${text}":\n${output}`);
  }
  assert.match(output, /- src\/Drafts\.Api\/DraftEndpoints\.cs \(decisions \d+, changes 1, fixes 1, /);
  assert.ok(output.length < 6000, `the scan prints ${output.length} characters`);
});

test('the set-up script plans the missing test projects and changes nothing', () => {
  const folder = project('scaffold', file => /^(tests|e2e|\.github)\/|^web\/src\/testing\//.test(file));
  const files = () => fs.readdirSync(folder, { recursive: true }).filter(file => !file.startsWith('.git')).sort();
  const before = files();
  const { status, output } = run(scripts.scaffold, folder, 'unit', 'integration', 'web', 'e2e');
  assert.equal(status, 0, output);
  for (const text of ['application Drafts', 'DraftsDb', 'tests/Drafts.UnitTests', 'tests/Drafts.IntegrationTests', 'web/src/testing/page.ts', 'e2e/playwright.config.ts', 'Nothing was changed.']) {
    assert.ok(output.includes(text), `the plan doesn't show "${text}":\n${output}`);
  }
  assert.deepEqual(files(), before);
});

/** A repository with a few made-up files */
function repository(name, files) {
  const folder = path.join(temporary, name);
  for (const [file, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(folder, file)), { recursive: true });
    fs.writeFileSync(path.join(folder, file), content);
  }
  execFileSync('git', ['init', '--quiet', folder]);
  return folder;
}
const api = (...packages) => `<Project Sdk="Microsoft.NET.Sdk.Web"><PropertyGroup><TargetFramework>net10.0</TargetFramework></PropertyGroup>
  <ItemGroup>${packages.map(name => `<PackageReference Include="${name}" Version="1.0.0" />`).join('')}</ItemGroup></Project>`;

test('the set-up script creates the database from SQL files if there are no migrations', () => {
  const plan = (name, files, ...options) => run(scripts.scaffold, repository(name, { 'Shop.slnx': '<Solution />', ...files }), 'integration', ...options);
  const table = { 'db/tables/001.sql': 'CREATE TABLE orders (id int);', 'db/data/002.sql': 'insert into orders values (1);', 'db/tables/more/003.sql': 'create table lines (id int);' };

  const dapper = plan('dapper', { 'src/Shop.Api/Shop.Api.csproj': api('Dapper', 'Npgsql'), ...table });
  assert.equal(dapper.status, 0, dapper.output);
  assert.match(dapper.output, /plain SQL with postgres/);
  assert.match(dapper.output, /Infrastructure\/SqlDatabase\.cs/);

  // A database project has files that depend on each other, so their names don't give the order.
  const project = plan('sqlproj', { 'src/Shop.Api/Shop.Api.csproj': api('Dapper', 'Microsoft.Data.SqlClient'), 'Database/Shop.sqlproj': '<Project />', ...table });
  assert.match(project.output, /plain SQL with sqlserver/);
  assert.match(project.output, /CHANGE: Database\/Shop\.sqlproj .+\.dacpac/);

  const context = { 'src/Shop.Api/Shop.Api.csproj': api('Microsoft.EntityFrameworkCore.SqlServer'), 'src/Shop.Api/ShopDb.cs': 'namespace Shop; class ShopDb : DbContext { }', ...table };
  const entities = plan('entities', context);
  assert.match(entities.output, /ShopDb with sqlserver/);
  assert.match(entities.output, /CHANGE: there are no migrations\. If the SQL files in db\/tables create your real database, run this again with --context none\./);
  assert.doesNotMatch(entities.output, /SqlDatabase\.cs/);
  assert.match(plan('entities-sql', context, '--context', 'none').output, /Infrastructure\/SqlDatabase\.cs/);

  const hidden = { 'src/Shop.Api/Shop.Api.csproj': api('Company.Data'), ...table };
  assert.match(plan('hidden', hidden).output, /add --database postgres or --database sqlserver/);
  assert.match(plan('hidden-chosen', hidden, '--database', 'sqlserver').output, /plain SQL with sqlserver/);

  const both = { ...context, 'src/Shop.Api/Shop.Api.csproj': api('Microsoft.EntityFrameworkCore.SqlServer', 'Npgsql.EntityFrameworkCore.PostgreSQL') };
  assert.match(plan('both', both).output, /Choose one with --database: postgres, sqlserver/);
  assert.match(plan('both-chosen', both, '--database', 'sqlserver').output, /ShopDb with sqlserver/);
});

test('the set-up script fits older applications', () => {
  const plan = (name, files, ...kinds) => run(scripts.scaffold, repository(name, { 'Shop.slnx': '<Solution />', ...files }), ...kinds).output;
  const project = '<Project Sdk="Microsoft.NET.Sdk.Web"><ItemGroup><PackageReference Include="Npgsql" /></ItemGroup></Project>';
  const old = {
    'global.json': '{ "sdk": { "version": "8.0.100" } }',
    // The version is in a file for all projects and has a name of its own.
    'src/Directory.Build.props': '<Project><PropertyGroup><NetVersion>net8.0</NetVersion><TargetFramework>$(NetVersion)</TargetFramework></PropertyGroup></Project>',
    'src/Shop.Api/Shop.Api.csproj': project,
    'src/Shop.Api/Program.cs': 'namespace Shop.Api;\ninternal class Program { }',
    'web/angular.json': '{ "builder": "@angular-devkit/build-angular:karma" }',
    // A copy of the kit in the repository isn't part of the application.
    '.github/skills/qa-bootstrap/assets/Kit.Api.csproj': api('Microsoft.Data.SqlClient'), '.agents/providers/x/angular.json': '{}',
  };
  const eight = plan('dotnet-8', old, 'unit', 'integration', 'web');
  for (const text of [
    'API src/Shop.Api/Shop.Api.csproj (net8.0), plain SQL with postgres, Angular in web, 0 test projects',
    'dotnet new xunit3 --output tests/Shop.UnitTests --framework net8.0 --test-runner vstest\n',
    'package Microsoft.NET.Test.Sdk --version 17.14.2\n', 'package Microsoft.AspNetCore.Mvc.Testing --version 8.0.',
    'dotnet sln Shop.slnx add tests/Shop.UnitTests\n',
    'an older SDK need VSTest', 'Make the class Program in src/Shop.Api/Program.cs public',
    'npx ng test --watch=false --browsers=ChromeHeadless',
  ]) assert.ok(eight.includes(text), `the plan doesn't show "${text}":\n${eight}`);

  assert.match(run(scripts.scan, path.join(temporary, 'dotnet-8')).output, /\n- src\/Shop\.Api\/Shop\.Api\.csproj \(web, net8\.0, /);

  const newer = { ...old, 'global.json': '{ "sdk": { "version": "10.0.100" } }', 'src/Shop.Api/Program.cs': 'var app = WebApplication.Create(args);' };
  const ten = plan('dotnet-10', newer, 'integration');
  for (const text of [
    '--framework net8.0 --command-line mtp\n', 'dotnet sln Shop.slnx add tests/Shop.IntegrationTests --include-references false\n',
    'Everyone needs the SDK of .NET 10', 'at the end of src/Shop.Api/Program.cs, so that the tests can start the API: public partial class Program { }',
  ]) assert.ok(ten.includes(text), `the plan doesn't show "${text}":\n${ten}`);
  assert.doesNotMatch(ten, /Test\.Sdk/);

  assert.match(plan('dotnet-6', { ...old, 'src/Directory.Build.props': '<TargetFramework>net6.0</TargetFramework>' }, 'integration'), /uses net6\.0\. The integration tests need ASP\.NET Core 8 or newer\./);
  assert.match(plan('dotnet-unknown', { ...old, 'src/Directory.Build.props': '<Project />' }, 'integration'), /uses an unknown version of \.NET\./);
});

test('the set-up script puts the .NET tests next to the solution', () => {
  const plan = (name, files, ...options) => run(scripts.scaffold, repository(name, files), ...options).output;
  const shows = (output, ...texts) => texts.forEach(text => assert.ok(output.includes(text), `the plan doesn't show "${text}":\n${output}`));
  const pin = '{ "sdk": { "version": "10.0.100" } }';

  // A folder for each half of the application
  const halves = plan('halves', {
    'backend/Shop.sln': '"src\\Shop.Api\\Shop.Api.csproj"', 'backend/global.json': pin, 'backend/Directory.Packages.props': '<Project />',
    'backend/src/Shop.Api/Shop.Api.csproj': api('Dapper', 'Npgsql'), 'frontend/angular.json': '{}',
    'backend/tests/Old.Tests/Old.Tests.csproj': api('xunit'), // A test project can use the web SDK too.
  }, 'integration', 'web', 'e2e');
  shows(halves, '\n  cd backend\n  dotnet new install', ' --output tests/Shop.IntegrationTests ', ' reference src/Shop.Api/Shop.Api.csproj\n', 'dotnet sln Shop.sln add tests/Shop.IntegrationTests ',
    'versions of tests/Shop.IntegrationTests/Shop.IntegrationTests.csproj to Directory.Packages.props)\n', '\n  cd ..\n  npm install --prefix e2e\n',
    '\n  backend/tests/Directory.Build.props\n', '\n  frontend/src/testing/page.ts\n', '\n  e2e/playwright.config.ts\n');

  // These solutions are in a place where no tests belong.
  const files = { 'global.json': pin, 'src/Shop.Api/Shop.Api.csproj': api('Dapper', 'Npgsql') };
  for (const [name, more] of Object.entries({
    'in-src': { 'src/Shop.sln': '"Shop.Api\\Shop.Api.csproj"' },
    'in-project': { 'src/Shop.Api/Shop.sln': '"Shop.Api.csproj"' },
    'elsewhere': { 'build/Shop.sln': '"..\\src\\Shop.Api\\Shop.Api.csproj"' },
  })) {
    const output = plan(name, { ...files, ...more }, 'integration');
    shows(output, '\n  tests/Directory.Build.props\n', `dotnet sln ${Object.keys(more)[0]} add tests/Shop.IntegrationTests `);
    assert.doesNotMatch(output, /\n {2}cd |DefaultItemExcludes/);
  }
  // Linux sees "tests" and "Tests" as two folders.
  shows(plan('own-name', { ...files, 'Shop.sln': '', 'Tests/readme.txt': '' }, 'integration'), '\n  Tests/Directory.Build.props\n', '--output Tests/Shop.IntegrationTests ');
  shows(plan('at-the-top', { 'global.json': pin, 'Shop.sln': '"Shop.csproj"', 'Shop.csproj': api('Dapper', 'Npgsql') }, 'integration'),
    'CHANGE: Shop.csproj would compile the tests, because they are below its folder. ', '<DefaultItemExcludes>$(DefaultItemExcludes);tests/**</DefaultItemExcludes>');

  const app = name => `"${name}": { "projectType": "application", "root": "projects/${name}", "sourceRoot": "projects/${name}/src" }`;
  shows(plan('workspace', { 'web/angular.json': `{ "projects": { "ui": { "projectType": "library", "root": "projects/ui" }, ${app('back-office')}, ${app('shop')} } }` }, 'web'),
    '\n  web/projects/shop/src/testing/page.ts\n', 'The Angular workspace has 2 applications. The helper goes into web/projects/shop/src.');

  // Several applications in one repository
  const service = name => ({
    [`${name}/${name}.sln`]: `"src\\${name}.Api\\${name}.Api.csproj" "src\\${name}.Domain\\${name}.Domain.csproj" "src\\Core\\Core.csproj"`, [`${name}/web/angular.json`]: '{}',
    [`${name}/src/${name}.Api/${name}.Api.csproj`]: api('Npgsql.EntityFrameworkCore.PostgreSQL'), [`${name}/src/${name}.Api/${name}Db.cs`]: `class ${name}Db : DbContext { }`,
    [`${name}/src/${name}.Domain/${name}.Domain.csproj`]: '<Project Sdk="Microsoft.NET.Sdk" />', [`${name}/src/Core/Core.csproj`]: '<Project Sdk="Microsoft.NET.Sdk" />',
  });
  const services = { 'global.json': pin, ...service('Orders'), ...service('Payments') };
  shows(plan('services', services, 'unit'), 'There are several web projects. Choose one with --api: Orders/src/Orders.Api/Orders.Api.csproj, Payments/');
  shows(plan('services-web', services, 'web'), 'There are several Angular workspaces. Choose one with --web: Orders/web, Payments/web');
  const payments = plan('services-api', services, 'unit', 'integration', '--api', 'Payments/src/Payments.Api/Payments.Api.csproj');
  shows(payments, 'application Payments', 'PaymentsDb with postgres', '\n  cd Payments\n', 'reference src/Payments.Domain/Payments.Domain.csproj\n', 'reference src/Core/Core.csproj\n', '\n  Payments/tests/BannedSymbols.txt\n');
  assert.doesNotMatch(payments, /Orders/);
});

test('the set-up script writes complete files', { skip: process.platform === 'win32' && 'the stand-ins are shell scripts' }, t => {
  // The stand-ins do what the script needs from the real tools, so this test needs neither .NET nor packages.
  const tools = path.join(temporary, 'tools');
  const tool = (name, text) => fs.writeFileSync(path.join(tools, name), `#!/bin/sh\n${text}\n`, { mode: 0o755 });
  const generated = '<Project Sdk="Microsoft.NET.Sdk"><PackageReference Include="xunit.v3" Version="3.2.0" /></Project>';
  const dotnet = version => tool('dotnet', `echo "$@" >> dotnet.log
if [ "$1" = --version ]; then echo ${version}; fi
if [ "$2" = xunit3 ]; then mkdir -p "$4"; echo '${generated}' > "$4/$(basename "$4").csproj"; echo > "$4/UnitTest1.cs"; fi`);
  fs.mkdirSync(tools);
  tool('npm', 'echo "$@" >> npm.log');
  const { PATH } = process.env;
  t.after(() => { process.env.PATH = PATH; });
  process.env.PATH = `${tools}${path.delimiter}${PATH}`;

  const application = { 'Shop.slnx': '<Solution />', 'web/angular.json': '{ "builder": "@angular/build:unit-test" }' };
  const context = {
    'src/Shop.Api/ShopDb.cs': 'namespace Shop.Data; public class ShopDb : DbContext { }', 'src/Shop.Api/First.cs': 'class First : Migration { }',
    'src/Shop.Api/Program.cs': 'var other = settings.GetConnectionString("Reporting");\noptions.UseSqlServer(\n  settings.GetConnectionString("Orders"));',
    'src/Shop.Api/appsettings.json': `{
      // The addresses of a company, with a comment and a comma that only .NET accepts
      "AllowedHosts": "shop.company.example", "Urls": "http://localhost:5000",
      "ConnectionStrings": { "Orders": "Server=sql.company.example;Password=Secret-1", "Reporting": "Data Source=sql.company.example;Password=Secret-2", "Redis": "redis.company.example:6379,password=Secret-3" },
      "Storage": { "ConnectionString": "AccountName=company;AccountKey=Secret-4" }, "Bus": { "ConnectionString": "Endpoint=sb://company.example/;SharedAccessKey=Secret-5" },
      "Smtp": { "Host": "smtp.company.example", "Port": 25, "From": "shop@company.example" }, "Services": { "Payment": { "Url": "https://pay.company.example/Secret-6" } },
      "Cors": { "Origins": ["https://shop.company.example"] }, "OpensAt": "12:30", "Features": { "Server": true }, "Jwt": { "Key": "" }, /* the end */
    }`,
    'src/Shop.Api/appsettings.Development.json': '{ "Mail": { "Url": "http://localhost:8025" }, "Accounts": [{ "User": "a" }, { "User": "b" }], "Smtp": { "Host": "localhost" } }',
  };
  // Nothing in this code names the setting, but only one looks like a database.
  const sql = {
    'db/001.sql': 'create table orders (id int);', 'src/Shop.Api/Program.cs': 'var app = WebApplication.Create(args);',
    'src/Shop.Api/appsettings.json': '{ "Database": { "Url": "Host=db.company.example;Database=orders;Password=Secret-1" }, "Cache": { "ConnectionString": "cache.company.example" } }',
  };
  const central = '<Project>\n  <ItemGroup>\n    <PackageVersion Include="Npgsql" Version="10.0.0" />\n  </ItemGroup>\n</Project>\n';
  const cases = {
    'written-entities': ['8.0.428', { 'src/Shop.Api/Shop.Api.csproj': api('Microsoft.EntityFrameworkCore.SqlServer'), ...context }],
    'written-sql': ['11.0.101', { 'src/Shop.Api/Shop.Api.csproj': api('Dapper', 'Npgsql'), 'Directory.Packages.props': central, ...sql }],
  };
  for (const [name, [version, files]] of Object.entries(cases)) {
    dotnet(version);
    const folder = repository(name, { ...application, ...files });
    const text = file => fs.readFileSync(path.join(folder, file), 'utf8');
    const { status, output } = run(scripts.scaffold, folder, 'unit', 'integration', 'web', 'e2e', '--apply');
    assert.equal(status, 0, output);
    assert.match(output, /\nDone\. \d+ files written\. Adjust these lines:\n/);
    const written = [...fs.readdirSync(path.join(folder, 'tests'), { recursive: true, withFileTypes: true }), ...fs.readdirSync(path.join(folder, 'e2e'), { recursive: true, withFileTypes: true })]
      .filter(entry => entry.isFile()).map(entry => path.relative(folder, path.join(entry.parentPath, entry.name))).concat('web/src/testing/page.ts');
    assert.ok(written.length >= 18, `only these files were written: ${written.join(', ')}`);
    assert.ok(!written.some(file => file.endsWith('UnitTest1.cs')), 'the sample test of the generator is still there');
    for (const file of written) assert.doesNotMatch(text(file), /__[A-Z]\w*__/, `${file} still has a placeholder`);
    for (const [, file, line, shown] of output.matchAll(/^ {2}([\w./-]+):(\d+) {2}(.+)$/gm)) assert.equal(text(file).split('\n')[line - 1].trim(), shown);

    const fixture = text('tests/Shop.IntegrationTests/Infrastructure/ApiFixture.cs');
    // The tests create and delete databases. Without these lines, that could be a real one.
    for (const guard of ['builder.UseSetting(name, value);', 'ConfigureAppConfiguration(', 'NoNetwork.Check(host.Configuration, settings)']) assert.ok(fixture.includes(guard), guard);
    for (const file of written) assert.doesNotMatch(text(file), /Secret-|company\.example/, `${file} has a password or an address of the application`);
    const replaced = matches(fixture.split('var settings = new')[1].split('// CHANGE')[0], /^ +(\[".+), *$/gm);
    const rules = text('tests/Directory.Build.props');
    if (name === 'written-entities') {
      assert.match(fixture, /^using Shop\.Data;$/m);
      assert.deepEqual(replaced, [
        '["ConnectionStrings:Orders"] = connectionString', '["AllowedHosts"] = "*"', '["ConnectionStrings:Reporting"] = "Data Source=reporting.invalid"',
        '["ConnectionStrings:Redis"] = "redis.invalid:6379,abortConnect=false"',
        '["Storage:ConnectionString"] = "DefaultEndpointsProtocol=https;AccountName=madeup;AccountKey=bWFkZS11cA==;EndpointSuffix=invalid"',
        '["Bus:ConnectionString"] = "Endpoint=sb://bus.invalid/;SharedAccessKeyName=made-up;SharedAccessKey=bWFkZS11cA=="',
        '["Smtp:Host"] = "smtp.invalid"', '["Services:Payment:Url"] = "https://payment.invalid/"', '["Cors:Origins:0"] = "https://cors.invalid"',
      ]);
      // One is empty, and the others are only in appsettings.Development.json, which the tests don't read.
      assert.match(output, /CHANGE: the tests have no value for these settings: Jwt:Key, Mail:Url, Accounts\. /);
      assert.match(fixture, /if \(!name\.StartsWith\("test_", StringComparison\.Ordinal\)\) throw /, 'the fixture deletes a database without looking at its name');
      assert.match(fixture, /WithDatabaseAsync<T>\(Func<ShopDb, Task<T>> use\)/);
      assert.match(rules, /BannedApiAnalyzers" Version="3\.3\.4"/);
      assert.doesNotMatch(rules, /CodeCoverage/, 'VSTest brings its own coverage');
    } else {
      assert.deepEqual(replaced, ['["Database:Url"] = connectionString', '["Cache:ConnectionString"] = "cache.invalid"']);
      assert.match(fixture, /SqlDatabase\.CreateAsync\(connectionString, "db"\)/);
      assert.match(fixture, /WithDatabaseAsync<T>\(Func<NpgsqlConnection, Task<T>> use\)/);
      assert.doesNotMatch(rules + text('tests/Shop.UnitTests/Shop.UnitTests.csproj'), / Version="/, 'Directory.Packages.props names the versions');
      for (const entry of ['Npgsql" Version="10.0.0', 'xunit.v3" Version="3.2.0', 'BannedApiAnalyzers" Version="5.', 'CodeCoverage" Version="1']) {
        assert.equal(text('Directory.Packages.props').split(entry).length, 2, `Directory.Packages.props needs one line with ${entry}`);
      }
    }
    // A second run changes nothing that somebody may have adapted since.
    fs.appendFileSync(path.join(folder, 'tests/BannedSymbols.txt'), 'T:Our.Own;Rule\n');
    const again = run(scripts.scaffold, folder, 'unit', 'integration', 'web', 'e2e', '--apply').output;
    assert.match(again, /\nDone\. 0 files written\./);
    assert.match(text('tests/BannedSymbols.txt'), /T:Our\.Own;Rule\n$/);
    assert.equal(text('dotnet.log').split('new xunit3 ').length - 1, 2, 'each test project is made once');
  }

  // With --folder, some files that count are above that folder, and the tests look for the SQL files from the top of the repository.
  dotnet('10.0.100');
  const halves = repository('written-half', {
    'Directory.Packages.props': central, 'global.json': '{ "test": { "runner": "Microsoft.Testing.Platform" } }', 'backend/Shop.sln': '', 'backend/db/001.sql': 'create table orders (id int);',
    'Directory.Build.props': '<TargetFramework>net9.0</TargetFramework>', 'backend/src/Shop.Api/Shop.Api.csproj': '<Project Sdk="Microsoft.NET.Sdk.Web"><PackageReference Include="Npgsql" /></Project>',
  });
  const { status, output } = run(scripts.scaffold, halves, 'integration', '--folder', 'backend', '--apply');
  assert.equal(status, 0, output);
  assert.match(output, /\(net9\.0\)/);
  assert.doesNotMatch(output, /global\.json gets a new setting/);
  assert.match(fs.readFileSync(path.join(halves, 'Directory.Packages.props'), 'utf8'), /xunit\.v3" Version="3\.2\.0/);
  assert.match(fs.readFileSync(path.join(halves, 'backend/tests/Shop.IntegrationTests/Infrastructure/ApiFixture.cs'), 'utf8'), /CreateAsync\(connectionString, "backend\/db"\)/);
});

test('the pipeline script writes the pipeline of the reference application', () => {
  const folder = project('pipeline', file => file.startsWith('.github/'));
  const written = file => fs.readFileSync(path.join(folder, file), 'utf8');
  const plan = run(scripts.pipeline, folder);
  assert.equal(plan.status, 0, plan.output);
  assert.match(plan.output, /\nNothing was changed\. Run it again with --apply to do this\.\n$/);
  assert.ok(!fs.existsSync(path.join(folder, '.github')), 'without --apply it changes nothing');

  assert.match(run(scripts.pipeline, folder, '--apply').output, /\nDone\. 8 files written\.\n$/);
  for (const file of ['.github/workflows/qa-pr.yml', ...['unit.json', 'integration.json', 'web.json', 'e2e.json', 'check_report.py', 'check_coverage.py'].map(name => `.github/qa/${name}`)]) {
    assert.equal(written(file), read(`examples/drafts/${file}`), `${file} differs from examples/drafts`);
  }
  // It starts at 0, because only a run can show the real numbers.
  assert.deepEqual(JSON.parse(written('.github/qa/lowest-coverage.json')), { api: 0, web: 0 });

  // A second run leaves everything alone and names the cases that the lists don't have yet.
  fs.appendFileSync(path.join(folder, 'tests/Drafts.UnitTests/QuantityPolicyTests.cs'), '\npublic class NewTests { [Fact] public void DRAFT_RULE_77_IsNew() { } }\n');
  fs.appendFileSync(path.join(folder, '.github/workflows/qa-pr.yml'), '# Our own line\n');
  const again = run(scripts.pipeline, folder, '--apply').output;
  assert.match(again, /DRAFT_RULE_77/);
  assert.equal(again.split('(exists, stays as it is)').length - 1, 8, again);
  assert.match(written('.github/workflows/qa-pr.yml'), /\n# Our own line\n$/, 'it never overwrites a file');

  run(scripts.pipeline, folder, '--azure', '--apply');
  const azure = written('azure-pipelines-qa.yml');
  for (const job of ['api', 'web', 'e2e']) assert.ok(azure.includes(`  - job: ${job}\n`), `Azure has no job ${job}`);
  assert.equal(azure.split('timeoutInMinutes:').length, azure.split('- job:').length, 'every job needs a time limit');
  for (const lines of matches(azure, /- script: \|\n((?: {10}.*\n)+)/g)) assert.match(lines, /^ {10}set -e/, 'Azure goes on after a failed line');
});

test('the pipeline script knows package feeds and machines of a company', () => {
  const folder = project('company', file => file.startsWith('.github/'));
  const write = (file, text) => {
    fs.mkdirSync(path.dirname(path.join(folder, file)), { recursive: true });
    fs.writeFileSync(path.join(folder, file), text);
  };
  write('NuGet.config', '<add key="nuget.org" value="https://api.nuget.org/v3/index.json" />');
  write('.github/workflows/build.yml', 'jobs:\n  build:\n    runs-on: windows-latest\n');
  assert.doesNotMatch(run(scripts.pipeline, folder).output, /feed|other pipelines/, 'public packages and hosted machines need no advice');

  write('NuGet.config', '<add key="company" value="https://pkgs.dev.azure.com/contoso/_packaging/shared/nuget/v3/index.json" />');
  write('web/.npmrc', 'registry=https://pkgs.dev.azure.com/contoso/_packaging/shared/npm/registry/\n');
  write('.github/workflows/build.yml', 'jobs:\n  build:\n    runs-on: [self-hosted, linux]\n');
  write('azure-pipelines.yml', 'pool:\n  name: Company Linux\n');
  const github = run(scripts.pipeline, folder).output;
  assert.match(github, /a feed of your own: NuGet\.config, web\/\.npmrc\./);
  assert.match(github, /other pipelines run on \[self-hosted, linux\]\./);

  assert.match(run(scripts.pipeline, folder, '--azure', '--apply').output, /other pipelines run on Company Linux\./);
  const azure = fs.readFileSync(path.join(folder, 'azure-pipelines-qa.yml'), 'utf8').split('\n  - job: ');
  const job = name => azure.find(text => text.startsWith(`${name}\n`));
  assert.match(job('api'), /- task: NuGetAuthenticate@1\n +- script: dotnet build/);
  assert.match(job('web'), /- task: npmAuthenticate@0\n +inputs:\n +workingFile: web\/\.npmrc\n +- script: npm ci/);
});

test('the pipeline script installs every version of .NET that the tests need', () => {
  const tests = version => `<Project><TargetFramework>${version}</TargetFramework><PackageReference Include="xunit" /></Project>`;
  const files = {
    'Shop.sln': '"src\\Shop.Api\\Shop.Api.csproj", "tests\\Shop.UnitTests\\Shop.UnitTests.csproj"',
    'src/Shop.Api/Shop.Api.csproj': api().replace('net10.0', 'net8.0'),
    'tests/Shop.UnitTests/Shop.UnitTests.csproj': tests('net8.0'),
    'tests/Shop.UnitTests/PriceTests.cs': 'public class PriceTests { [Fact] public void SHOP_PRICE_01_IsRounded() { } }',
  };
  const runner = '"test": { "runner": "Microsoft.Testing.Platform" }';
  const cases = {
    'only-8': [{}, ['8.0.x']],
    'tests-in-10': [{ 'tests/Shop.UnitTests/Shop.UnitTests.csproj': tests('net10.0') }, ['10.0.x', '8.0.x']],
    // Only newer SDKs know this test runner.
    'runner': [{ 'global.json': `{ ${runner} }` }, ['10.0.x', '8.0.x']],
    'pinned-8': [{ 'global.json': '{ "sdk": { "version": "8.0.100" } }' }, [], true],
    'pinned-10': [{ 'global.json': `{ "sdk": { "version": "10.0.100" }, ${runner} }` }, ['8.0.x'], true],
    'pinned-latest': [{ 'global.json': '{ "sdk": { "version": "8.0.100", "rollForward": "latestMajor" } }' }, ['8.0.x'], true],
  };
  for (const [name, [changes, versions, pinned = false]] of Object.entries(cases)) {
    const folder = repository(`versions-${name}`, { ...files, ...changes });
    run(scripts.pipeline, folder, '--apply');
    run(scripts.pipeline, folder, '--azure', '--apply');
    const written = file => fs.readFileSync(path.join(folder, file), 'utf8');
    const [step] = matches(written('.github/workflows/qa-pr.yml'), /uses: actions\/setup-dotnet@.+\n([^]+?)\n +- /g);
    assert.deepEqual(step.match(/\d+\.\d+\.x/g) ?? [], versions, `${name}: ${step}`);
    assert.equal(step.includes('global-json-file: global.json'), pinned, name);
    const tasks = matches(written('azure-pipelines-qa.yml'), /task: UseDotNet@2\n +inputs:\n +(.+)/g);
    assert.deepEqual(tasks, [...(pinned ? ['useGlobalJson: true'] : []), ...versions.map(version => `version: ${version}`)], name);
  }

  // Two services with settings of their own
  const other = { 'a/global.json': '{ "sdk": { "version": "8.0.100" } }', 'b/global.json': '{ "sdk": { "version": "10.0.100" } }' };
  for (const name of ['a', 'b']) Object.assign(other, { [`${name}/tests/${name}.Tests/${name}.Tests.csproj`]: tests('net8.0'), [`${name}/tests/${name}.Tests/RuleTests.cs`]: `[Fact] public void ${name.toUpperCase()}_01_Works() { }` });
  assert.match(run(scripts.pipeline, repository('versions-two', other)).output, /settings of their own in global\.json, but the job "api" uses those of a: b\. /);

  // Linux can't build a database project in the old format, so the job builds only what the tests need.
  const built = (name, project) => {
    const folder = repository(name, { ...files, 'db/Shop.sqlproj': project });
    run(scripts.pipeline, folder, '--apply');
    return matches(fs.readFileSync(path.join(folder, '.github/workflows/qa-pr.yml'), 'utf8'), /dotnet build (\S+)/g);
  };
  assert.deepEqual(built('sql-new', '<Project><Sdk Name="Microsoft.Build.Sql" /></Project>'), ['Shop.sln']);
  assert.deepEqual(built('sql-old', '<Project ToolsVersion="4.0" />'), ['tests/Shop.UnitTests']);
});

test('the scripts say what is wrong instead of failing', t => {
  const outside = path.join(temporary, 'outside');
  fs.mkdirSync(outside);
  for (const script of [scripts.scan, scripts.scaffold, scripts.pipeline]) {
    const { status, output } = run(script, outside, ...(script === scripts.scaffold ? ['unit'] : []));
    assert.equal(status, 2, `${script}: ${output}`);
    assert.match(output, /^This folder is not in a Git repository\.\n$/, script);
  }
  // If Git has another reason, people need to see it.
  const broken = repository('broken', { 'a.txt': '' });
  fs.appendFileSync(path.join(broken, '.git/config'), '[core\n');
  const { PATH } = process.env;
  t.after(() => { process.env.PATH = PATH; });
  for (const script of [scripts.scan, scripts.scaffold, scripts.pipeline]) {
    const kinds = script === scripts.scaffold ? ['unit'] : [];
    process.env.PATH = PATH;
    assert.match(run(script, broken, ...kinds).output, /^Git can't read this folder\.\n.*bad config/, script);
    process.env.PATH = outside;
    assert.equal(run(script, broken, ...kinds).output, 'This script needs Git, and the command "git" was not found.\n', script);
  }
  process.env.PATH = PATH;
  const empty = path.join(temporary, 'empty');
  execFileSync('git', ['init', '--quiet', empty]);
  assert.match(run(scripts.pipeline, empty).output, /^No tests were found\./);
  assert.match(run(scripts.pipeline, empty, '--wrong').output, /^Unknown: --wrong\. Usage: /);
  assert.match(run(scripts.survivors, empty).output, /^Usage: /);
});

test('the mutation script shows only the faults that no test noticed', () => {
  const mutant = (status, line, start, end, mutatorName, replacement) =>
    ({ status, mutatorName, replacement, location: { start: { line, column: start }, end: { line, column: end } } });
  const report = (...mutants) => {
    const file = path.join(temporary, 'mutation.json');
    fs.writeFileSync(file, JSON.stringify({ projectRoot: temporary, files: { 'limit.ts': { source: 'if (n < 1 || n > 100) {\n  throw new Error("limit");\n}\n', mutants } } }));
    return file;
  };
  const found = run(scripts.survivors, temporary, report(
    mutant('Survived', 2, 19, 26, 'StringLiteral', '""'), mutant('Survived', 1, 14, 21, 'EqualityOperator', 'n >= 100'),
    mutant('Killed', 1, 5, 10, 'EqualityOperator', 'n <= 1'), mutant('NoCoverage', 2, 3, 27, 'BlockStatement', '{}'), mutant('CompileError', 1, 1, 2, 'X', 'y'),
  ));
  assert.equal(found.status, 0, found.output);
  assert.match(found.output, /^25% of 4 faults were caught\. 2 survived, 1 are in code that no test runs\.\n/);
  assert.match(found.output, /limit\.ts:1 {2}n > 100 {2}-> {2}n >= 100\n.*limit\.ts:2 {2}"limit" {2}-> {2}""/, 'conditions come first');
  // If nothing at all is caught, Stryker couldn't run the tests. That must not look like a result.
  const useless = run(scripts.survivors, temporary, report(mutant('Survived', 1, 5, 10, 'EqualityOperator', 'n <= 1')));
  assert.equal(useless.status, 1);
  assert.match(useless.output, /^Blocked: none of 1 faults was caught\./);
});

test('the templates for new test projects are the tested files of the reference application', () => {
  const template = file => read(`.github/skills/qa-bootstrap/assets/${file}`)
    .replaceAll('__App__', 'Drafts').replaceAll('__Context__', 'DraftsDb').replaceAll('__Connection__', 'ConnectionStrings:Drafts');
  const tested = file => read(`examples/drafts/${file}`);
  const code = text => text.split('\n').map(line => line.replace(/\s*\/\/ .*$/, '')).filter(line => line.trim() && !line.includes('__'));
  const infrastructure = 'tests/Drafts.IntegrationTests/Infrastructure';
  const files = {
    'dotnet/ApiFixture.cs': `${infrastructure}/ApiFixture.cs`,
    'dotnet/DatabaseServer.postgres.cs': `${infrastructure}/DatabaseServer.cs`,
    'dotnet/NoNetwork.cs': `${infrastructure}/NoNetwork.cs`,
    'dotnet/TestSignIn.cs': `${infrastructure}/TestSignIn.cs`,
    'dotnet/BannedSymbols.txt': 'tests/BannedSymbols.txt',
    'dotnet/Directory.Build.props': 'tests/Directory.Build.props',
    'web/src/testing/page.ts': 'web/src/testing/page.ts',
    'e2e/accounts.ts': 'e2e/accounts.ts',
    'e2e/eslint.config.mjs': 'e2e/eslint.config.mjs',
    'e2e/gitignore': 'e2e/.gitignore',
    'e2e/playwright.config.ts': 'e2e/playwright.config.ts',
    'e2e/tsconfig.json': 'e2e/tsconfig.json',
    'e2e/tests/sign-in.setup.ts': 'e2e/tests/sign-in.setup.ts',
  };
  // What only the reference application has: its mail server, and the commands that start it
  const own = { 'dotnet/ApiFixture.cs': /^using Drafts\.|Mail/, 'e2e/playwright.config.ts': /localhost|^ {8}[{}]|^ {10}\w/ };
  for (const [from, to] of Object.entries(files)) {
    const [ours, theirs] = [code(template(from)), code(tested(to))];
    assert.deepEqual(ours.filter(line => !theirs.includes(line)), [], `${from} has lines that ${to} doesn't have`);
    assert.deepEqual(theirs.filter(line => !ours.includes(line) && !own[from]?.test(line)), [], `${from} doesn't have these lines of ${to}`);
  }
  const versions = file => JSON.parse(file).devDependencies;
  assert.deepEqual(versions(template('e2e/package.json')), versions(tested('e2e/package.json')));
});

test('the workflow templates are safe to copy', () => {
  const template = name => read(`.github/skills/qa-ci/assets/${name}`);
  const workflows = {
    'smoke.yml': template('smoke.yml'), 'regression.yml': template('regression.yml'), 'mutation.yml': template('mutation.yml'),
    'qa-pr.yml': read('examples/drafts/.github/workflows/qa-pr.yml'),
  };
  for (const [name, workflow] of Object.entries(workflows)) {
    const count = text => workflow.split(text).length - 1;
    for (const action of matches(workflow, /uses: (.+)/g)) assert.match(action, /^[\w-]+\/[\w-]+@[0-9a-f]{40} # v\d/, name);
    assert.ok(workflow.includes('\npermissions:\n  contents: read\n'), name);
    assert.ok(count('\n    runs-on:') > 0, name);
    assert.equal(count('\n    timeout-minutes:'), count('\n    runs-on:'), `${name}: every job needs a time limit`);
    assert.equal(count('persist-credentials: false'), count('uses: actions/checkout@'), `${name}: don't keep the token`);
    assert.doesNotMatch(workflow, /continue-on-error|\|\| true|pull_request_target/, name);
  }
  assert.doesNotMatch(workflows['qa-pr.yml'], /secrets\./, 'code from a pull request gets no passwords');

  const smoke = workflows['smoke.yml'];
  assert.match(smoke, /\n      build:.*\n.*\n        required: true\n/, 'smoke.yml: the caller must name the build');
  for (const name of ['QA_EDITOR_PASSWORD', 'QA_READER_PASSWORD']) {
    assert.match(smoke, new RegExp(`\\n      ${name}:\\n        required: true\\n`), `smoke.yml: the caller must pass ${name}`);
  }
  assert.match(smoke, /API_BUILD: \$\{\{ inputs\.build \}\}\n[^]+npx playwright test --grep @smoke\n[^]+check_report\.py/);
  // The build is noted before the tests and checked after them. Otherwise a result could belong to another build.
  assert.match(workflows['regression.yml'], /API_BUILD=\$build[^]+--grep @smoke[^]+--grep @regression\n[^]+--grep SMOKE_01[^]+check_report\.py/);

  // The template for mutation tests is the workflow of the reference application, plus notes about what to change.
  const plain = text => text.split('\n').filter(line => !line.startsWith('#')).map(line => line.replace(/ # (?!v\d).*$/, '')).join('\n');
  assert.equal(plain(workflows['mutation.yml']), plain(read('examples/drafts/.github/workflows/qa-mutation.yml')));
  assert.match(workflows['mutation.yml'], /GITHUB_ACTIONS= npx stryker run/, 'the reports of Vitest would bury the result');
  for (const [copy, source] of Object.entries({ 'check_report.py': 'qa-ci', 'check_coverage.py': 'qa-ci', 'survivors.mjs': 'qa-mutation' })) {
    assert.equal(read(`examples/drafts/.github/qa/${copy}`), read(`.github/skills/${source}/scripts/${copy}`), `${copy} in examples/drafts is outdated`);
  }
});
