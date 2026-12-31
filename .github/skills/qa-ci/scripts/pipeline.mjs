// Writes the checks for pull requests, for the tests that a repository already has.
//
//     node pipeline.mjs [--folder .] [--azure] [--apply]
//
// It finds the .NET test projects, the Angular or Vitest tests and the Playwright folder, and writes a job for each
// to .github/workflows/qa-pr.yml, or to azure-pipelines-qa.yml with --azure. In .github/qa it puts the two checks
// and lists of the cases that must run. The lists come from the case IDs in the test names.
//
// Without --apply it only prints what it found and what it would write. It never overwrites a file. Run it again
// after you added tests, and it tells you what the files don't have yet.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path/posix';
import { fileURLToPath } from 'node:url';

// Every action is pinned to a commit, because a tag can be moved.
const ACTIONS = {
  checkout: 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1',
  node: 'actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0',
  dotnet: 'actions/setup-dotnet@0f4a354dd5547a28c70b7853dbd95d5b67886e73 # v6.1.0',
  upload: 'actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2',
};
const CASE_ID = '[A-Z][A-Z0-9]*(?:[_-][A-Z0-9]+)*[_-][0-9]+';
const DOTNET_TEST = new RegExp(`\\b(?:void|Task|ValueTask)\\s+(${CASE_ID})(?=_[A-Za-z]|\\s*\\()|DisplayName\\s*=\\s*"(${CASE_ID})[ :]`, 'g');
const SCRIPT_TEST = new RegExp(`(?:\\b(?:it|test)(?:\\.\\w+)*|\\))\\(\\s*['"\`](${CASE_ID})[ :]`, 'g');

const options = { folder: '.' };
for (let args = process.argv.slice(2); args.length; ) {
  const next = args.shift();
  if (next === '--apply' || next === '--azure') options[next.slice(2)] = true;
  else if (next === '--folder' && args.length) options.folder = args.shift();
  else stop(`Unknown: ${next}. Usage: node pipeline.mjs [--folder .] [--azure] [--apply]`);
}
function stop(reason) {
  console.error(reason);
  process.exit(2);
}
function gitFiles() {
  try {
    return execFileSync('git', ['-C', options.folder, 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: 'pipe' }).split('\0');
  } catch ({ code, stderr }) {
    return stop(code === 'ENOENT' ? 'This script needs Git, and the command "git" was not found.'
      : /not a git repository/i.test(stderr) ? 'This folder is not in a Git repository.' : `Git can't read this folder.\n${stderr}`.trim());
  }
}
const has = file => existsSync(join(options.folder, file));
const read = file => readFileSync(join(options.folder, file), 'utf8').replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
const tracked = gitFiles().filter(file => file && has(file));
const files = tracked.filter(file => !/(^|\/)(node_modules|bin|obj)\/|^\.(github|agents)\//.test(file));
const named = pattern => files.filter(file => pattern.test(basename(file))).sort((a, b) => a.split('/').length - b.split('/').length || a.length - b.length);
const isIn = (file, folder) => folder === '.' || file.startsWith(`${folder}/`);
const nearest = (name, folder) => (has(join(folder, name)) || folder === '.' ? folder : nearest(name, dirname(folder)));
const findIds = (list, pattern) => [...new Set(list.flatMap(file => [...read(file).matchAll(pattern)].map(match => match[1] ?? match[2])))].sort();
const quote = path => (/[^\w./-]/.test(path) ? `"${path}"` : path);
const label = folder => (folder === '.' ? 'the top folder' : folder);
const some = list => list.slice(0, 5).join(', ') + (list.length > 5 ? ` and ${list.length - 5} more` : '');
const todo = []; // What somebody has to change by hand
const notes = [];

// .NET
const projects = named(/\.csproj$/);
const onlyOnWindows = project => /<TargetFrameworks?>\s*(net4|v4)|<TargetFrameworkVersion>|net\d+\.\d-windows/.test(read(project));
// C++, installers, and database projects in the old format
const needsWindows = file => /\.(vcxproj|wixproj|wapproj)$/.test(file) || (/\.sqlproj$/.test(file) && !/Microsoft\.Build\.Sql|MSBuild\.Sdk\.SqlProj/.test(read(file)));
const codeOf = project => files.filter(file => file.endsWith('.cs') && isIn(file, dirname(project)));
const usesTests = project => /"(xunit|nunit|mstest|tunit)[\w./-]*"/i.test(read(project)) && !/<IsTestProject>\s*false/i.test(read(project));
const hasTests = project => codeOf(project).some(file => /\[(Fact|Theory|Test|TestCase|TestMethod)\b/.test(read(file)));
const isSlow = project => /integration|functional|api/i.test(basename(project));
const testProjects = projects.filter(project => usesTests(project) && hasTests(project)).sort((a, b) => isSlow(a) - isSlow(b) || a.localeCompare(b));
const empty = projects.filter(project => usesTests(project) && !hasTests(project)).map(dirname);
if (empty.length) notes.push(`No tests yet, so not in the pipeline: ${some(empty)}`);
for (const project of testProjects.filter(onlyOnWindows)) todo.push(`${project} runs only on Windows, so it needs a job of its own on a Windows machine.`);
// The shortest name that no other project has: unit, shop-unit or tests-shop-unit
const namesOf = project => [basename(project, '.csproj').split('.').at(-1), basename(project, '.csproj'), dirname(project)]
  .map(name => name.replace(/[._]?Tests?$/i, '').replace(/[^A-Za-z0-9]+/g, '-').toLowerCase());
const suites = testProjects.filter(project => !onlyOnWindows(project)).map((project, _, all) => {
  const name = namesOf(project).find((candidate, index) => candidate && all.filter(other => namesOf(other)[index] === candidate).length === 1) ?? 'dotnet';
  return { project, folder: dirname(project), name, xml: read(project), ids: findIds(codeOf(project), DOTNET_TEST) };
});
// global.json decides which SDK and which test runner the dotnet commands use, so they run in its folder.
const homes = [...new Set(suites.map(({ folder }) => nearest('global.json', folder)))];
const home = homes[0] ?? '.';
if (homes.length > 1) todo.push(`These folders have settings of their own in global.json, but the job "api" uses those of ${label(home)}: ${some(homes.slice(1).map(label))}. If they differ, make a job for each.`);
const globalJson = has(join(home, 'global.json')) ? JSON.parse(read(join(home, 'global.json')).replace(/^\s*\/\/.*$/gm, '')) : {};
const platform = globalJson.test?.runner === 'Microsoft.Testing.Platform';
const props = named(/^Directory\.Build\.props$/).filter(file => suites.some(({ folder }) => isIn(folder, dirname(file)))).map(read).join('\n');
// The SDK builds. The tests and the API also need the runtime of every version that they are made for.
const settingsAbove = folder => (has(join(folder, 'Directory.Build.props')) ? read(join(folder, 'Directory.Build.props')) : '') + (folder === '.' ? '' : settingsAbove(dirname(folder)));
const versionsOf = project => {
  const settings = read(project) + settingsAbove(dirname(project));
  const value = /<TargetFrameworks?>([^<]+)/.exec(settings)?.[1] ?? '';
  return [...value.replace(/\$\((\w+)\)/g, (_, name) => new RegExp(`<${name}>([^<]+)`).exec(settings)?.[1]).matchAll(/net(\d+\.\d)/g)].map(match => match[1]);
};
const apis = projects.filter(project => /Microsoft\.NET\.Sdk\.Web"/.test(read(project)));
const versions = [...new Set([...suites.map(({ project }) => project), ...apis].flatMap(versionsOf))].sort((a, b) => b - a);
const pinned = globalJson.sdk?.version;
// Only the SDK of .NET 10 and newer ones know Microsoft.Testing.Platform.
const sdk = pinned ?? `${versions[0] >= 10 || (versions.length && !platform) ? versions[0] : '10.0'}.x`;
// An SDK brings the runtime of its own version. With "latestMajor", that may be a newer one.
const brings = version => globalJson.sdk?.rollForward !== 'latestMajor' && Number.parseInt(version, 10) === Number.parseInt(sdk, 10);
const installs = [...(pinned ? [] : [sdk]), ...versions.filter(version => !brings(version)).map(version => `${version}.x`)];

// Playwright
const packageOf = folder => {
  const { dependencies, devDependencies, scripts } = has(join(folder, 'package.json')) ? JSON.parse(read(join(folder, 'package.json'))) : {};
  return { names: Object.keys({ ...dependencies, ...devDependencies }), scripts };
};
const browsers = named(/^playwright\.config\.[cm]?[jt]s$/).map(file => {
  const folder = dirname(file);
  const config = read(file);
  const tests = /testDir:\s*['"`]([^'"`]+)/.exec(config)?.[1];
  return { folder, config, tests: tests && join(folder, tests), owner: nearest('package.json', folder) };
});
const belongsTo = ({ folder, tests }, file) => (tests ? isIn(file, tests) : isIn(file, folder) && /@playwright\/test/.test(read(file)));

// Angular, and Vitest or other tools without Angular
const lockOf = folder => ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock'].find(lock => has(join(folder, lock)));
const found = named(/^package\.json$/).map(dirname).map(folder => {
  const angular = has(join(folder, 'angular.json')) ? read(join(folder, 'angular.json')) : undefined;
  const { names } = packageOf(folder);
  const runner = angular ? (/"runner":\s*"karma"|:karma"/.test(angular) ? 'karma' : /unit-test"/.test(angular) ? 'angular' : 'other')
    : names.includes('vitest') ? 'vitest' : names.includes('jest') ? 'other' : undefined;
  const tests = runner ? named(/\.(spec|test)\.[cm]?[jt]sx?$/).filter(file => isIn(file, folder) && !browsers.some(set => belongsTo(set, file))) : [];
  if (tests.length && angular?.split(/unit-test"|:karma"/).length > 2) todo.push(`${join(folder, 'angular.json')} has several projects. Give each one its own step: npx ng test NAME.`);
  return { folder, runner, builds: !!angular, coverage: names.includes('@vitest/coverage-v8'), tests };
}).filter(({ tests }) => tests.length);
const webs = found.filter(({ folder }) => lockOf(folder));
const unlocked = found.filter(web => !webs.includes(web)).map(({ folder }) => folder);
if (unlocked.length) todo.push(`These folders have tests but no lock file, so they aren't in the pipeline: ${some(unlocked)}`);
for (const folder of new Set([...webs.map(web => web.folder), ...browsers.map(set => set.owner)])) {
  if (lockOf(folder) !== 'package-lock.json') todo.push(`The jobs use npm, but ${label(folder)} has ${lockOf(folder) ? `a ${lockOf(folder)}` : 'no package-lock.json'}.`);
}

if (!suites.length && !webs.length && !browsers.length) stop('No tests were found. Set them up with /qa-bootstrap, and write the first ones.');

// The jobs. A step has one command ("run"), one command in several lines ("fold") or several commands ("lines").
const temp = options.azure ? '$AGENT_TEMPDIRECTORY' : '$RUNNER_TEMP';
const jobs = [];
const required = {}; // The cases that must run, for each report
const baseline = {}; // The lowest coverage, for each job
const inQa = (file, from) => relative(from, `.github/qa/${file}`);
const checkCases = (kind, report, name, from) => `python3 ${inQa('check_report.py', from)} ${kind} "${temp}/${report}" ${inQa(`${name}.json`, from)}`;
const checkCoverage = (name, from) => `python3 ${inQa('check_coverage.py', from)} ${inQa('lowest-coverage.json', from)} ${name}`;
const withoutCases = [];
const hasCases = (name, ids) => {
  if (ids.length) required[name] = ids;
  else withoutCases.push(name);
  return ids.length > 0;
};

if (suites.length) {
  const here = path => quote(relative(home, path) || '.');
  const solution = named(/\.slnx?$/).filter(file => isIn(file, home))
    .find(file => suites.every(({ project }) => read(file).replaceAll('\\', '/').includes(relative(dirname(file), project))));
  const builds = solution && !projects.some(onlyOnWindows) && !files.some(needsWindows) ? [solution] : suites.map(({ folder }) => folder);
  const steps = [{ lines: builds.map(path => `dotnet build ${here(path)} --configuration Release`) }];
  const coverage = [];
  for (const { folder, name, xml } of suites) {
    const measured = !platform || /Extensions\.CodeCoverage/.test(xml + props);
    if (measured) coverage.push(platform ? `"${temp}/${name}/coverage.xml"` : `"${temp}/${name}"/*/*.cobertura.xml`);
    const trx = /xunit/i.test(xml) ? 'xunit-trx' : 'trx';
    if (platform && trx === 'trx' && !/TrxReport|MSTest\.Sdk|TUnit/.test(xml + props)) todo.push(`${folder} needs the package Microsoft.Testing.Extensions.TrxReport for its report.`);
    steps.push({
      comment: /Testcontainers/.test(xml) ? 'Testcontainers starts the database. The hosted Linux machines have Docker.' : undefined,
      name: `Run the ${name} tests`,
      fold: platform
        ? [`dotnet test --project ${here(folder)} --no-build --configuration Release`,
          `--results-directory "${temp}/${name}" --report-${trx} --report-${trx}-filename results.trx`,
          ...(measured ? ['--coverage --coverage-output-format cobertura --coverage-output coverage.xml'] : [])]
        : [`dotnet test ${here(folder)} --no-build --configuration Release`,
          `--results-directory "${temp}/${name}" --logger "trx;LogFileName=results.trx"`,
          '--collect "Code Coverage;Format=cobertura" -- RunConfiguration.TreatNoTestsAsError=true'],
    });
  }
  const checked = suites.filter(({ name, ids }) => hasCases(name, ids));
  if (checked.length) steps.push({ name: 'Check the required cases', lines: checked.map(({ name }) => checkCases('trx', `${name}/results.trx`, name, home)) });
  if (coverage.length) {
    baseline.api = 0;
    steps.push({ name: 'Check the coverage', fold: [checkCoverage('api', home), coverage.join(' ')] });
  }
  jobs.push({ id: 'api', comment: 'The .NET tests, from fast to slow. Together they give one number for the coverage.', minutes: 15, folder: home, dotnet: true, steps, results: ['VSTest', '**/*.trx'] });
}

for (const { folder, runner, builds, coverage, tests } of webs) {
  const id = webs.length === 1 || folder === '.' ? 'web' : basename(folder).toLowerCase();
  const vitest = runner === 'angular' || runner === 'vitest';
  const [command, measure] = {
    angular: [`npx ng test --watch=false --reporters=default --reporters=junit --output-file="${temp}/${id}.xml"`, '--coverage --coverage-reporters=cobertura'],
    vitest: [`npx vitest run --reporter=default --reporter=junit --outputFile.junit="${temp}/${id}.xml"`, '--coverage --coverage.reporter=cobertura'],
    karma: ['npx ng test --watch=false --browsers=ChromeHeadless'],
    other: ['npm test'],
  }[runner];
  const steps = [{ run: 'npm ci' }, ...(builds ? [{ run: 'npx ng build' }] : []), { name: 'Run the tests', fold: [command, ...(vitest && coverage ? [measure] : [])] }];
  if (runner === 'other') todo.push(`The job "${id}" runs "npm test". Make sure that this command runs the tests once and ends.`);
  if (!vitest) notes.push(`The job "${id}" doesn't use Vitest, so it checks neither the required cases nor the coverage.`);
  else if (hasCases(id, findIds(tests, SCRIPT_TEST))) steps.push({ name: 'Check the required cases', run: checkCases('junit', `${id}.xml`, id, folder) });
  if (vitest && coverage) {
    baseline[id] = 0;
    steps.push({ name: 'Check the coverage', run: `${checkCoverage(id, folder)} coverage/${runner === 'angular' ? '*/' : ''}cobertura-coverage.xml` });
  }
  jobs.push({ id, comment: builds ? 'Unit and component tests of the Angular application' : `The tests in ${label(folder)}`, minutes: 15, folder, locks: [folder], steps, results: vitest ? ['JUnit', `${id}.xml`] : undefined });
}

/** The first service in a Compose file that is a database */
function databaseIn(file) {
  const [, services = ''] = read(file).split(/^services:.*$/m);
  const depth = /^( +)[^\s#]/m.exec(services)?.[1];
  return services.split(new RegExp(`^${depth}(?=[\\w.-]+:)`, 'm')).find(text => /^\s+image:.*(postgres|postgis|mssql|azure-sql|mysql|mariadb)/m.test(text))?.split(':')[0];
}
const fast = jobs.map(({ id }) => id);
for (const set of browsers) {
  const { folder, config, owner } = set;
  const id = browsers.length === 1 ? 'e2e' : `e2e-${basename(folder).toLowerCase()}`;
  const startsApi = /dotnet (run|watch)/.test(config);
  const others = [...new Set([...config.matchAll(/cwd:\s*['"`]([^'"`]+)/g)].map(match => join(folder, match[1])))].filter(path => path !== owner && has(join(path, 'package.json')));
  const compose = startsApi && named(/^(docker-)?compose\.ya?ml$/)[0];
  const database = compose && databaseIn(compose);
  const steps = [...others, owner].map(path => ({ run: `npm ci${path === '.' ? '' : ` --prefix ${quote(path)}`}` }));
  if (packageOf(owner).scripts?.lint && owner === folder && owner !== '.') steps.push({ name: 'Check the rules for test code', run: `npm run lint --prefix ${quote(owner)}` });
  steps.push({ run: `npx playwright install --with-deps${/firefox|webkit|safari|iphone|ipad/i.test(config) ? '' : ' chromium'}`, folder });
  if (database) steps.push({ name: 'Start the database', run: `docker compose ${dirname(compose) === '.' ? '' : `--file ${quote(compose)} `}up --detach --wait ${database}` });
  steps.push({ name: 'Run the tests', run: 'npx playwright test', folder, report: `${id}.json` });
  const tests = named(/\.(spec|test|e2e)\.[cm]?[jt]s$/).filter(file => belongsTo(set, file));
  if (hasCases(id, findIds(tests, SCRIPT_TEST))) steps.push({ name: 'Check the required cases', run: checkCases('playwright', `${id}.json`, id, '.') });
  const file = `${folder === '.' ? '' : `${folder}/`}playwright.config`;
  if (!/webServer/.test(config)) todo.push(`${file} starts no server. Add webServer, or run these tests after a deployment instead.`);
  if (!/['"]json['"]/.test(config)) todo.push(`${file} writes no JSON report, and the required cases need it. Add ['json'] to the reporters.`);
  if (!/failOnFlakyTests/.test(config)) todo.push(`${file} lets a retry hide a failure. Add failOnFlakyTests: !!process.env.CI.`);
  jobs.push({
    id, comment: 'The whole system in a browser. This job is the slowest, so it starts after the others have passed.', minutes: 20,
    needs: fast, dotnet: startsApi, locks: [...others, owner], steps, keep: join(folder, 'playwright-report'),
  });
}

// Packages from a feed of the company. Azure can sign in to its own feeds by itself.
const addressesIn = file => [...read(file).matchAll(/https?:\/\/([\w.-]+)/g)].map(match => match[1]).filter(host => !/(^|\.)(nuget\.org|npmjs\.org|yarnpkg\.com)$/.test(host));
const isAzureFeed = host => host === 'pkgs.dev.azure.com' || host.endsWith('.pkgs.visualstudio.com');
const feeds = named(/^(nuget\.config|\.npmrc)$/i).filter(file => addressesIn(file).length)
  .filter(file => (/npmrc$/.test(file) ? jobs.some(({ locks }) => locks?.includes(dirname(file))) : jobs.some(({ dotnet }) => dotnet)));
const signedIn = options.azure ? feeds.filter(file => addressesIn(file).every(isAzureFeed)) : [];
if (signedIn.length) notes.push(`The jobs sign in to your package feed: ${some(signedIn)}. A feed of another organization also needs a service connection.`);
const others = feeds.filter(file => !signedIn.includes(file));
if (others.length) todo.push(`Packages come from a feed of your own: ${some(others)}. If it needs a sign-in, copy that step from the pipeline that builds the application today. Use a token that can only read packages.`);

// Machines of the company
const machines = [...new Set(tracked.filter(file => (options.azure ? /(^|\/)azure-pipelines[^/]*\.ya?ml$/ : /^\.github\/workflows\/[^/]+\.ya?ml$/).test(file) && !/qa-|-qa\./.test(basename(file)))
  .flatMap(file => [...read(file).matchAll(options.azure ? /^\s*(?:-\s+)?(?:pool:[ \t]*|pool:\s*\n\s+name:[ \t]*|vmImage:[ \t]*)([^\s#].*)$/gm : /^\s*runs-on:[ \t]*([^\s#].*)$/gm)].map(match => match[1].trim())))];
if (machines.length && !machines.some(machine => /\b(ubuntu|windows|macos)-|\$\{\{|\$\(/i.test(machine))) {
  todo.push(`Your other pipelines run on ${some(machines)}. If these jobs may not run on ubuntu-latest, change ${options.azure ? 'pool' : 'runs-on'}. They need Linux, Docker and Python 3.10 or newer.`);
}

if (withoutCases.length) todo.push(`These tests have no case IDs, so nobody notices when an important one disappears: ${some(withoutCases)}. Start its name with an ID such as DRAFT_API_02.`);

const nodeFile = named(/^\.(node-version|nvmrc)$/)[0] ?? named(/^package\.json$/).find(file => JSON.parse(read(file)).engines?.node);
if (jobs.some(({ locks }) => locks) && !nodeFile) notes.push('No file names the version of Node.js, so the jobs use 24.');
if (files.includes('nx.json')) todo.push('This is an Nx workspace. Let Nx run the tests: npx nx affected --targets=test');

// What both formats share
const indent = (lines, count) => lines.map(line => (line ? ' '.repeat(count) + line : line));
const item = lines => [`- ${lines[0]}`, ...indent(lines.slice(1), 2)];
const folderOf = (key, folder) => (folder && folder !== '.' ? [`${key}: ${folder}`] : []);
function commandOf(key, { run, fold, lines = fold ?? [run] }, first = []) {
  if (lines.length === 1) return [`${key}: ${lines[0]}`];
  return fold ? [`${key}: >`, ...indent(fold, 2)] : [`${key}: |`, ...indent([...first, ...lines], 2)];
}
const stepOf = ({ comment }, lines) => [...(comment ? [`# ${comment}`] : []), ...item(lines)];

function github() {
  const steps = job => [
    ...item([`uses: ${ACTIONS.checkout}`, 'with:', '  persist-credentials: false']),
    ...(job.dotnet ? item([`uses: ${ACTIONS.dotnet}`, 'with:', ...indent([...(pinned ? [`global-json-file: ${join(home, 'global.json')}`] : []),
      ...(installs.length ? commandOf('dotnet-version', { lines: installs }) : [])], 2)]) : []),
    ...(job.locks ? item([`uses: ${ACTIONS.node}`, 'with:', nodeFile ? `  node-version-file: ${nodeFile}` : '  node-version: 24', '  cache: npm',
      ...indent(commandOf('cache-dependency-path', { lines: job.locks.map(folder => join(folder, 'package-lock.json')) }), 2)]) : []),
    ...job.steps.flatMap(step => stepOf(step, [...(step.name ? [`name: ${step.name}`] : []), ...commandOf('run', step), ...folderOf('working-directory', step.folder),
      ...(step.report ? ['env:', `  PLAYWRIGHT_JSON_OUTPUT_FILE: \${{ runner.temp }}/${step.report}`] : [])])),
    ...(job.keep ? item(['name: Keep the report', 'if: ${{ !cancelled() }}', `uses: ${ACTIONS.upload}`, 'with:', `  name: ${job.id}-report`, `  path: ${job.keep}/`, '  if-no-files-found: ignore', '  retention-days: 7']) : []),
  ];
  return `# The checks for every pull request, from fast to slow.
name: QA pull request

on:
  pull_request:
  merge_group:

permissions:
  contents: read

concurrency:
  group: qa-pr-\${{ github.ref }}
  cancel-in-progress: true

jobs:
${jobs.map(job => indent([`# ${job.comment}`, `${job.id}:`, ...indent([
    ...(job.needs?.length ? [`needs: [${job.needs.join(', ')}]`] : []), 'runs-on: ubuntu-latest', `timeout-minutes: ${job.minutes}`,
    ...(folderOf('', job.folder).length ? ['defaults:', '  run:', `    working-directory: ${job.folder}`] : []), 'steps:', ...indent(steps(job), 2),
  ], 2)], 2).join('\n')).join('\n\n')}
`;
}

function azure() {
  const steps = job => [
    ...(job.dotnet ? [...(pinned ? [['useGlobalJson: true', ...folderOf('workingDirectory', home)]] : []), ...installs.map(version => [`version: ${version}`])]
      .flatMap(inputs => item(['task: UseDotNet@2', 'inputs:', ...indent(inputs, 2)])) : []),
    ...(job.locks ? item(['task: UseNode@1', 'inputs:', ...indent(nodeFile?.endsWith('package.json') ? [`version: '${JSON.parse(read(nodeFile)).engines.node}'`]
      : nodeFile ? ['versionSource: fromFile', `versionFilePath: ${nodeFile}`] : ["version: '24.x'"], 2)]) : []),
    ...(job.dotnet && signedIn.some(file => !/npmrc$/.test(file)) ? item(['task: NuGetAuthenticate@1']) : []),
    ...signedIn.filter(file => /npmrc$/.test(file) && job.locks?.includes(dirname(file))).flatMap(file => item(['task: npmAuthenticate@0', 'inputs:', `  workingFile: ${file}`])),
    // Without "set -e", Azure goes on after a line that failed.
    ...job.steps.flatMap(step => stepOf(step, [...commandOf('script', step, ['set -e']), ...(step.name ? [`displayName: ${step.name}`] : []), ...folderOf('workingDirectory', step.folder ?? job.folder),
      ...(step.report ? ['env:', `  PLAYWRIGHT_JSON_OUTPUT_FILE: $(Agent.TempDirectory)/${step.report}`] : [])])),
    ...(job.results ? item(['task: PublishTestResults@2', 'displayName: Show the results', 'condition: succeededOrFailed()', 'inputs:', `  testResultsFormat: ${job.results[0]}`, `  testResultsFiles: '${job.results[1]}'`, '  searchFolder: $(Agent.TempDirectory)']) : []),
    ...(job.keep ? item([`publish: ${job.keep}`, 'displayName: Keep the report', `artifact: ${job.id}-report`, 'condition: failed()']) : []),
  ];
  return `# The checks for every pull request, from fast to slow.
# In Azure Repos, a branch policy starts them: Build validation. A draft of a pull request doesn't start them.
trigger: none

pool:
  vmImage: ubuntu-latest

variables:
  CI: 'true' # Azure doesn't set it, and the test tools ask for it.

jobs:
${jobs.map(job => indent([`# ${job.comment}`, ...item([`job: ${job.id}`, ...(job.needs?.length ? [`dependsOn: [${job.needs.join(', ')}]`] : []), `timeoutInMinutes: ${job.minutes}`, 'steps:', ...indent(steps(job), 2)])], 2).join('\n')).join('\n\n')}
`;
}

// Write, or say what is missing in the files that exist
const json = value => `${JSON.stringify(value, null, 2)}\n`;
const pipeline = options.azure ? ['azure-pipelines-qa.yml', azure()] : ['.github/workflows/qa-pr.yml', github()];
const writes = [
  pipeline,
  ...Object.entries(required).map(([name, ids]) => [`.github/qa/${name}.json`, json({ required: ids })]),
  ...(Object.keys(baseline).length ? [['.github/qa/lowest-coverage.json', json(baseline)], ['.github/qa/check_coverage.py']] : []),
  ...(Object.keys(required).length ? [['.github/qa/check_report.py']] : []),
];
if (has(pipeline[0]) && read(pipeline[0]) !== pipeline[1]) todo.push(`${pipeline[0]} isn't what this script would write now. To renew it, delete it, run the script again and look at "git diff".`);
for (const [name, ids] of Object.entries(required).filter(([name]) => has(`.github/qa/${name}.json`))) {
  const listed = JSON.parse(read(`.github/qa/${name}.json`)).required;
  const added = ids.filter(id => !listed.includes(id));
  const gone = listed.filter(id => !ids.includes(id));
  if (added.length) todo.push(`.github/qa/${name}.json doesn't have these cases yet: ${added.join(', ')}`);
  if (gone.length) todo.push(`.github/qa/${name}.json has cases without a test: ${gone.join(', ')}`);
}
if (Object.keys(baseline).length && !has('.github/qa/lowest-coverage.json')) notes.push('The lowest coverage is 0 for now. After the first run, write the printed numbers into .github/qa/lowest-coverage.json, so that the coverage can\'t fall.');
notes.push(options.azure ? 'Someone with access has to add the pipeline to the branch policy of the main branch: Build validation, required.'
  : `Someone with access has to make every job required: ${jobs.map(({ id }) => id).join(', ')}. GitHub counts a skipped job as passed.`);

const tools = { angular: 'Angular with Vitest', vitest: 'Vitest', karma: 'Angular with Karma', other: 'npm test' };
console.log(`Found: ${[
  ...suites.map(({ folder }) => folder).slice(0, 8), suites.length > 8 && `${suites.length - 8} more .NET test projects`,
  ...webs.map(({ folder, runner }) => `${label(folder)} (${tools[runner]})`), ...browsers.map(({ folder }) => `${label(folder)} (Playwright)`),
].filter(Boolean).join(', ')}${suites.length ? `. dotnet test uses ${platform ? 'Microsoft.Testing.Platform' : 'VSTest'}.` : ''}`);
console.log(`Jobs: ${jobs.map(({ id, needs }) => id + (needs?.length ? ` after ${needs.join(' and ')}` : '')).join(', ')}`);
console.log(`\nFiles\n${writes.map(([file]) => `  ${file}${has(file) ? '  (exists, stays as it is)' : ''}`).join('\n')}`);
const missing = writes.filter(([file]) => !has(file));
if (options.apply) {
  const scripts = dirname(fileURLToPath(import.meta.url)).replaceAll('\\', '/');
  for (const [file, content] of missing) {
    mkdirSync(join(options.folder, dirname(file)), { recursive: true });
    if (content) writeFileSync(join(options.folder, file), content);
    else copyFileSync(join(scripts, basename(file)), join(options.folder, file));
  }
}
if (todo.length) console.log(`\nChange by hand\n${todo.map(line => `  ${line}`).join('\n')}`);
console.log(`\nNotes\n${notes.map(line => `  ${line}`).join('\n')}`);
console.log(options.apply ? `\nDone. ${missing.length} file${missing.length === 1 ? '' : 's'} written.` : '\nNothing was changed. Run it again with --apply to do this.');
