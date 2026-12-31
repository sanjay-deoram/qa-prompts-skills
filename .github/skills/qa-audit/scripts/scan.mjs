// Collects the facts that a test strategy needs, without using any AI credits. It only reads.
//
//     node scan.mjs [FOLDER] [--months 12] [--top 15]
//
// Shows the applications, the tests and pipelines that exist, and the risky files: code with many
// decisions that changes often and was often fixed. Run it in a Git repository with its history.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path/posix';

const options = { months: 12, top: 15 };
let root = '.';
for (let args = process.argv.slice(2); args.length; ) {
  const next = args.shift();
  if (next === '--months' || next === '--top') options[next.slice(2)] = Number(args.shift());
  else root = next;
}
const git = (...args) =>
  execFileSync('git', ['-C', root, '-c', 'core.quotepath=off', ...args], { encoding: 'utf8', maxBuffer: 1 << 30, stdio: 'pipe' });
let tracked;
try {
  tracked = git('ls-files', '-z', '--cached', '--others', '--exclude-standard', '.').split('\0').filter(Boolean);
} catch ({ code, stderr }) {
  console.error(code === 'ENOENT' ? 'This script needs Git, and the command "git" was not found.'
    : /not a git repository/i.test(stderr) ? 'This folder is not in a Git repository.' : `Git can't read this folder.\n${stderr}`.trim());
  process.exit(2);
}

const skip = /(^|\/)(node_modules|bin|obj|dist|wwwroot\/lib|vendor|packages|\.agents|\.github\/skills|Migrations)\/|\.(min\.js|g\.cs|Designer\.cs|d\.ts)$/;
const files = tracked.filter(file => !skip.test(file));
const text = new Map();
const read = file => {
  if (!text.has(file)) {
    try { text.set(file, readFileSync(join(root, file), 'utf8').replace(/^\uFEFF/, '')); } catch { text.set(file, ''); }
  }
  return text.get(file);
};
const count = (pattern, list) => list.reduce((sum, file) => sum + (read(file).match(pattern)?.length ?? 0), 0);
const lines = list => list.reduce((sum, file) => sum + read(file).split('\n').length, 0);
const under = (folder, list) => (folder === '.' ? list : list.filter(file => file.startsWith(`${folder}/`)));
const print = (title, rows) => {
  const shown = rows.slice(0, options.top).map(row => `- ${row}`);
  if (rows.length > options.top) shown.push(`- ... and ${rows.length - options.top} more`);
  console.log(`\n${title}\n${shown.join('\n') || '- none found'}`);
};
const first = (list, limit) => (list.length > limit ? `${list.slice(0, limit).join(', ')} and ${list.length - limit} more` : list.join(', '));

const cs = files.filter(file => file.endsWith('.cs'));
const ts = files.filter(file => /\.(ts|tsx)$/.test(file));

// .NET
const shared = files.filter(file => /(^|\/)Directory\.(Build|Packages)\.props$/.test(file)).map(read).join('\n');
const testTools = /^(xunit(\.v3[\w.-]*)?|nunit|mstest[\w.]*|tunit)$/i;
const projects = files.filter(file => file.endsWith('.csproj')).map(file => {
  const xml = read(file);
  const code = under(dirname(file), cs);
  const frameworks = ((xml.match(/<TargetFrameworks?>([^<]+)</) ?? shared.match(/<TargetFrameworks?>([^<]+)</))?.[1] ?? xml.match(/<TargetFrameworkVersion>([^<]+)</)?.[1] ?? '?')
    .replace(/\$\((\w+)\)/g, (whole, name) => shared.match(new RegExp(`<${name}>([^<]+)<`))?.[1] ?? whole);
  const old = join(dirname(file), 'packages.config'); // .NET Framework
  const packages = [...`${xml}${tracked.includes(old) ? read(old) : ''}`.matchAll(/(?:PackageReference\s+(?:Include|Update)|package\s+id)="([^"]+)"/g)].map(match => match[1]);
  const tool = packages.find(name => testTools.test(name)) ?? xml.match(/Sdk="(MSTest\.Sdk)/)?.[1];
  return { file, name: basename(file, '.csproj'), code, frameworks, packages, tool,
    web: /Sdk="Microsoft\.NET\.Sdk\.Web"|Microsoft\.WebApplication\.targets/.test(xml), exe: /<OutputType>(Exe|WinExe)</i.test(xml) };
});
const tests = projects.filter(project => project.tool);
const testFiles = new Set(tests.flatMap(project => project.code));
const product = cs.filter(file => !testFiles.has(file));
print('.NET projects', projects.filter(project => !project.tool)
  .sort((a, b) => Number(b.web) - Number(a.web) || lines(b.code) - lines(a.code))
  .map(({ file, code, frameworks, web, exe }) => `${file} (${web ? 'web' : exe ? 'program' : 'library'}, ${frameworks}, ${lines(code)} lines)`));
if (product.length) {
  const allPackages = [...new Set(projects.flatMap(project => project.packages))];
  const pick = pattern => allPackages.filter(name => pattern.test(name)).join(', ') || 'none';
  const contexts = product.flatMap(file => [...read(file).matchAll(/class\s+(\w+)[^{;]*:\s*(?:\w+\.)*(?:Identity)?DbContext\b/g)].map(match => `${match[1]} in ${file}`));
  const signIn = product.flatMap(file => [...read(file).matchAll(/\.Add(Cookie|JwtBearer|Negotiate|OpenIdConnect|WsFederation|Saml2|MicrosoftIdentity\w*|Identity(?:Core|ApiEndpoints|Server)?)\b/g)].map(match => match[1]));
  print('What the .NET code does', [
    `endpoints: ${count(/\[Http(Get|Post|Put|Patch|Delete)|\.Map(Get|Post|Put|Patch|Delete)\(/g, product)}, places with permission rules: ${count(/\[Authorize|RequireAuthorization\(/g, product)}, [AllowAnonymous]: ${count(/\[AllowAnonymous|AllowAnonymous\(/g, product)}, sign-in: ${[...new Set(signIn)].join(', ') || 'none found'}`,
    `databases: ${pick(/EntityFrameworkCore\.(SqlServer|Sqlite|InMemory|Cosmos)|Npgsql|MySql|Oracle|MongoDB\.Driver|Dapper|System\.Data\.SqlClient|^EntityFramework$/)}; ${first(contexts, 5) || 'no DbContext'}`,
    `background jobs: ${count(/:\s*(BackgroundService|IHostedService)\b/g, product)}, job and message packages: ${pick(/Hangfire|Quartz|MassTransit|ServiceBus|RabbitMQ|Kafka/)}`,
    `code that is hard to test: ${count(/\bDateTime(Offset)?\.(Utc)?Now\b/g, product)} x the real clock, ${count(/new HttpClient\(/g, product)} x new HttpClient(), ${count(/\bstatic\s+(?!readonly|class|void Main|async Task Main)[\w<>?[\]]+\s+\w+\s*(=|;)/g, product)} x changeable static state`,
  ]);
}

// Angular and other TypeScript
const packages = files.filter(file => basename(file) === 'package.json');
const isSpec = file => /\.(spec|test)\.[jt]sx?$/.test(file);
print('Web projects', packages.map(file => {
  let json;
  try { json = JSON.parse(read(file)); } catch { return ''; }
  const uses = { ...json.dependencies, ...json.devDependencies };
  const framework = ['@angular/core', 'react', 'vue', 'svelte'].filter(name => uses[name]).map(name => `${name} ${uses[name]}`);
  const runner = ['vitest', 'karma', 'jest', '@playwright/test', 'cypress', 'protractor'].filter(name => uses[name]).map(name => `${name} ${uses[name]}`);
  if (!framework.length && !runner.length) return '';
  const signIn = Object.keys(uses).filter(name => /^@azure\/msal-|^angular-(auth-oidc-client|oauth2-oidc)$|^keycloak-|^oidc-client|^@(auth0|okta)\//.test(name));
  const code = under(dirname(file), ts);
  const zone = uses['@angular/core'] ? (uses['zone.js'] ? ', uses zone.js' : ', no zone.js') : '';
  return `${file} (${[...framework, `${lines(code.filter(name => !isSpec(name)))} lines of TypeScript`].join(', ')}${zone}; ${signIn.length ? `sign-in: ${signIn.join(', ')}; ` : ''}test tools: ${runner.join(', ') || 'none'})`;
}).filter(Boolean));

// Tests and pipelines
const specs = files.filter(isSpec);
const e2e = specs.filter(file => /@playwright\/test|cypress|\.\.?\/fixtures/.test(read(file)));
const other = specs.filter(file => !e2e.includes(file));
// Angular's generator writes these for every component and service. Many were never run.
const generated = other.filter(file => count(/^\s*(it|test)(\.\w+)*\s*\(/gm, [file]) === 1 && /\bit\(\s*['"`]should (create|be created)/.test(read(file)));
print('Tests that exist', [
  ...tests.map(project => `${project.file} (${project.tool}, ${project.frameworks}): ${count(/\[(Fact|Theory|Test|TestCase|TestMethod|DataTestMethod)\b/g, project.code)} tests`),
  ...(other.length ? [`${other.length} files with unit or component tests in TypeScript: ${count(/^\s*(it|test)(\.\w+)*\s*\(/gm, other)} tests${generated.length ? `. ${generated.length} of the files only check that something was created` : ''}`] : []),
  ...(e2e.length ? [`${e2e.length} files with browser tests: ${count(/^\s*(it|test)(\.\w+)*\s*\(/gm, e2e)} tests`] : []),
]);
const skipped = count(/\bSkip\s*=\s*"|\[Ignore\b|\b(it|test|describe)\.(skip|fixme|only)\b|\b(xit|xdescribe|fit|fdescribe)\s*\(/g, [...testFiles, ...specs]);
if (skipped) print('Tests that are skipped, or that keep others from running', [String(skipped)]);
const pipelines = tracked.filter(file => /^\.github\/workflows\/.+\.ya?ml$|(^|\/)(azure-pipelines[^/]*|\.gitlab-ci)\.ya?ml$|(^|\/)Jenkinsfile$/i.test(file));
const steps = pipelines.map(file => {
  const runs = [...new Set(read(file).match(/\b(dotnet (test|build|publish)|ng (test|build)|vitest|jest|playwright test|cypress run|VSTest@\d|DotNetCoreCLI@\d|npm (run )?(test|build|e2e)[\w:-]*)/g))];
  return runs.length ? `${file}: ${runs.join(', ')}` : '';
}).filter(Boolean);
print('Pipelines that build or test', steps);
if (pipelines.length > steps.length) console.log(`- ${pipelines.length - steps.length} other pipelines without a build or test command`);
let runner = '';
try {
  const { sdk, test } = JSON.parse(read('global.json') || '{}');
  if (sdk) runner = `.NET SDK ${sdk.version}, test runner ${test?.runner ?? 'VSTest'}`;
} catch { runner = 'global.json has comments. Read it yourself.'; }
print('Set up already', ['global.json', 'Directory.Build.props', 'Directory.Packages.props', 'docs/testing/strategy.md', 'docs/testing/backlog.md', '.github/instructions/qa-project.instructions.md']
  .filter(file => existsSync(join(root, file)))
  .map(file => (file === 'global.json' && runner ? `${file} (${runner})` : file)).concat(tracked.filter(file => /(^|\/)(docker-)?compose[^/]*\.ya?ml$|(^|\/)Dockerfile$/.test(file)).slice(0, 4)));

// Risk: files with many decisions that change often and were often fixed. Wiring has few decisions, so it drops out.
const decisions = file => read(file).replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, '').match(/\b(if|case|catch|for|foreach|while)\b|&&|\|\||\?\?|\s\?\s|@(if|for|switch)\b/g)?.length ?? 0;
const changes = new Map();
let history = '';
try {
  history = git('log', `--since=${options.months}.months`, '--no-merges', '--no-renames', '--format=%x00%s', '--name-only', '--relative');
} catch { /* There are no commits yet. */ }
let fix = false;
for (const line of history.split('\n')) {
  if (line.startsWith('\0')) fix = /\b(fix|fixes|fixed|bug|hotfix|regression|revert)\b/i.test(line);
  else if (line) {
    const change = changes.get(line) ?? { all: 0, fixes: 0 };
    change.all++;
    if (fix) change.fixes++;
    changes.set(line, change);
  }
}
const testText = [...testFiles, ...specs].map(read).join('\n');
const names = new Set(testText.match(/\b[A-Za-z_]\w{3,}\b/g));
const tested = file => {
  if (/\.(ts|tsx)$/.test(file)) return specs.includes(file.replace(/\.(tsx?)$/, '.spec.$1')) || specs.includes(file.replace(/\.(tsx?)$/, '.test.$1'));
  return names.has(basename(file, '.cs'));
};
const risky = [...product, ...ts.filter(file => !isSpec(file))]
  .filter(file => changes.has(file) && !/(^|\/)(e2e|tests?|testing)\/|\.stories\.ts/i.test(file))
  .map(file => ({ file, decisions: decisions(file), ...changes.get(file) }))
  .map(entry => ({ ...entry, score: (entry.all + 2 * entry.fixes) * Math.log2(entry.decisions + 1) }))
  .filter(entry => entry.score)
  .sort((a, b) => b.score - a.score);
print(`Risky files, highest risk first (changes in the last ${options.months} months)`, risky.slice(0, options.top)
  .map(({ file, decisions, all, fixes }) => `${file} (decisions ${decisions}, changes ${all}, fixes ${fixes}, ${tested(file) ? 'a test names it' : 'no test names it'})`));
if (!history) console.log(`\nThere are no commits in the last ${options.months} months, so there is no risk list. Try --months ${options.months * 3}.`);
if (git('rev-parse', '--is-shallow-repository').trim() === 'true') console.log('\nThis copy has only a part of the history. Run "git fetch --unshallow" for a useful risk list.');
