// Sets up test projects for a .NET API, an Angular application and browser tests.
//
//     node scaffold.mjs KIND [KIND ...] [--folder .] [--app NAME] [--api PROJECT.csproj] [--context DBCONTEXT]
//                       [--connection NAME] [--database postgres|sqlserver] [--web FOLDER] [--apply]
//
//     KIND   unit         tests/NAME.UnitTests, made by xUnit's own template
//            integration  tests/NAME.IntegrationTests: the real API with a real database in a container
//            web          a helper for component tests in the Angular application
//            e2e          e2e/: Playwright with roles, smoke tests and rules for test code
//
//     --context none      The tests create the database with your SQL files and read it with SQL. This is also what
//                         happens when the application doesn't use Entity Framework Core.
//     --connection NAME   The setting that leads to the database: a name under ConnectionStrings, or a full name
//                         such as Database:ConnectionString
//
// Without --apply it only prints what it found and what it would do. It never overwrites a file.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path/posix';
import { fileURLToPath } from 'node:url';

const VERSIONS = {
  'Testcontainers.PostgreSql': '4.17.0', 'Testcontainers.MsSql': '4.17.0', NSubstitute: '6.2.0',
  'Microsoft.CodeAnalysis.BannedApiAnalyzers': '5.6.0', 'Microsoft.Testing.Extensions.CodeCoverage': '18.12.0',
};
// This package has to match the version of ASP.NET Core that the API uses.
const MVC_TESTING = { 'net8.0': '8.0.34', 'net9.0': '9.0.23', 'net10.0': '10.0.16', 'net11.0': '11.0.1' };
// Connection strings and addresses of these forms are checked when the application starts, so made-up ones need the same form.
const KEY = 'bWFkZS11cA=='; // "made-up"
const FORMS = [
  [/^([a-z][\w+.-]*):\/\/[^/]*(\/?)/i, (host, scheme, slash) => `${scheme}://${host}${slash}`],
  [/InstrumentationKey=/i, host => `InstrumentationKey=00000000-0000-0000-0000-000000000000;IngestionEndpoint=https://${host}/`],
  [/AccountEndpoint=/i, host => `AccountEndpoint=https://${host}/;AccountKey=${KEY}`], // Azure Cosmos DB
  [/Endpoint=sb:/i, host => `Endpoint=sb://${host}/;SharedAccessKeyName=made-up;SharedAccessKey=${KEY}`], // Azure Service Bus and Event Hubs
  [/AccountKey=/i, () => `DefaultEndpointsProtocol=https;AccountName=madeup;AccountKey=${KEY};EndpointSuffix=invalid`], // Azure Storage
  [/^(UseDevelopmentStorage=true)/i, (_, local) => local], // Its emulator on this computer
  [/(?:^|;)\s*(server|data source|host)\s*=/i, (host, name) => `${name}=${host}`], // Databases
];
const KINDS = ['unit', 'integration', 'web', 'e2e'];
const assets = join(dirname(fileURLToPath(import.meta.url)).replaceAll('\\', '/'), '../assets');

const options = { folder: '.' };
const kinds = [];
for (let args = process.argv.slice(2); args.length; ) {
  const next = args.shift();
  if (next === '--apply') options.apply = true;
  else if (/^--(folder|app|api|context|connection|database|web)$/.test(next)) options[next.slice(2)] = args.shift();
  else if (KINDS.includes(next)) kinds.push(next);
  else stop(`Unknown: ${next}. Kinds: ${KINDS.join(', ')}.`);
}
if (!kinds.length) stop(`Say what to set up: ${KINDS.join(', ')}.`);

function stop(reason) {
  console.error(reason);
  process.exit(2);
}
const some = list => list.slice(0, 8).join(', ') + (list.length > 8 ? ` and ${list.length - 8} more` : '');
const at = file => join(options.folder, file);
const has = file => existsSync(at(file));
const read = file => readFileSync(at(file), 'utf8').replace(/^\uFEFF/, '');
function git(...args) {
  try {
    return execFileSync('git', ['-C', options.folder, ...args], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: 'pipe' });
  } catch ({ code, stderr }) {
    return stop(code === 'ENOENT' ? 'This script needs Git, and the command "git" was not found.'
      : /not a git repository/i.test(stderr) ? 'This folder is not in a Git repository.' : `Git can't read this folder.\n${stderr}`.trim());
  }
}
// A copy of the kit in the repository isn't part of the application.
const files = git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0').filter(file => file && has(file) && !/(^|\/)(node_modules|bin|obj)\/|^\.(github|agents)\//.test(file));

// What is there
const notes = [];
const projects = files.filter(file => file.endsWith('.csproj'));
const isTest = project => /"(xunit|nunit|mstest|tunit)[\w./-]*"/i.test(read(project));
const web = projects.filter(project => /Microsoft\.NET\.Sdk\.Web"/.test(read(project)) && !isTest(project));
const api = options.api ?? (web.length === 1 ? web[0] : undefined);
const isIn = folder => file => folder === '.' || file.startsWith(`${folder}/`);
const hasProject = (solution, project) => read(solution).replaceAll('\\', '/').includes(relative(dirname(solution), project));
const solutions = files.filter(file => /\.slnx?$/.test(file)).sort((a, b) => a.length - b.length);
const solution = solutions.find(file => api && hasProject(file, api)) ?? solutions[0];
// The .NET tests belong next to the solution, and the dotnet commands run there. But they don't belong into src,
// and never into the folder of a project, because that would compile them.
let base = solution ? dirname(solution) : '.';
while (base !== '.' && (/^src$/i.test(basename(base)) || (api && !isIn(base)(api)) || projects.some(project => dirname(project) === base))) base = dirname(base);
const here = file => relative(base, file);
// Linux sees "tests" and "Tests" as two folders, so keep the name that is there.
const tests = join(base, files.filter(isIn(base)).map(here).find(file => /^tests?\//i.test(file))?.split('/')[0] ?? 'tests');
const app = options.app ?? (solution ? basename(solution).replace(/\.slnx?$/, '') : api && basename(api, '.csproj').replace(/\.(Api|Web|WebApi)$/i, ''));
// Some files apply to all folders below them. With --folder, they can also be above that folder, up to the top of the repository.
const levels = git('rev-parse', '--show-cdup').split('/').length - 1;
const above = folder => (/^\.\.?(\/|$)/.test(folder) ? join('..', folder) : dirname(folder));
const foldersFrom = folder => (folder.split('/').filter(part => part === '..').length > levels ? [] : [folder, ...foldersFrom(above(folder))]);
const nearest = name => foldersFrom(base).map(folder => join(folder, name)).find(has);
const settingsAbove = folder => foldersFrom(folder).map(parent => join(parent, 'Directory.Build.props')).filter(has).map(read).join('');
const framework = api && frameworkOf(read(api) + settingsAbove(dirname(api)));
const central = nearest('Directory.Packages.props');
const globalFile = nearest('global.json');
const globalJson = globalFile ? parseJson(read(globalFile)) : {};
// The SDK that does the work in this folder. If it isn't installed here, global.json names it.
const installed = spawnSync('dotnet', ['--version'], { cwd: at(base), encoding: 'utf8' });
const newSdk = !(Number.parseInt(installed.status === 0 ? installed.stdout : globalJson.sdk?.version, 10) < 10);
// The newest versions that also work with older SDKs: the rule needs a compiler that can load it, and the coverage its libraries.
if (!newSdk) Object.assign(VERSIONS, { 'Microsoft.CodeAnalysis.BannedApiAnalyzers': '3.3.4', 'Microsoft.NET.Test.Sdk': '17.14.2' });
// Microsoft.Testing.Platform is a setting for all projects below global.json. Older test projects may not support it.
const oldTests = projects.filter(isTest).filter(isIn(globalFile && !globalFile.startsWith('..') ? dirname(globalFile) : '.'));
const platform = globalJson.test?.runner === 'Microsoft.Testing.Platform' || (!oldTests.length && newSdk);
// A repository can have several applications. What isn't found in this one may be in a shared folder.
const nearby = (list, find) => [list.filter(isIn(base)), list].map(find).find(({ length }) => length) ?? [];
const cs = files.filter(file => file.endsWith('.cs'));
const allProjects = projects.filter(isIn(base)).map(read).join('\n') + (central ? read(central) : '');
const databases = [/Npgsql/.test(allProjects) && 'postgres', /EntityFrameworkCore\.SqlServer|Data\.SqlClient/.test(allProjects) && 'sqlserver'].filter(Boolean);
const database = options.database ?? (databases.length === 1 ? databases[0] : undefined);
const contexts = nearby(cs, list => list.flatMap(file => [...read(file).matchAll(/class\s+(\w+)[^{;]*:\s*(?:\w+\.)*(?:Identity)?DbContext\b/g)]
  .map(match => ({ name: match[1], namespace: /namespace\s+([\w.]+)/.exec(read(file))?.[1] }))));
const plainSql = options.context === 'none' || !contexts.length;
const context = plainSql ? undefined : contexts.find(({ name }) => name === options.context) ?? (contexts.length === 1 ? contexts[0] : undefined);
const settings = new Map([...settingsIn('appsettings.json'), ...settingsIn('appsettings.Testing.json')]);
const ownSettings = new Map(settingsIn('appsettings.Development.json').filter(([name]) => !settings.has(name))); // The tests don't read this file.
const connection = findConnection();
const workspaces = files.filter(file => basename(file) === 'angular.json').map(dirname);
const angulars = api ? nearby(workspaces, list => list) : workspaces;
const angular = options.web ?? angulars[0];
const launch = api && join(dirname(api), 'Properties/launchSettings.json');
const apiUrl = launch && has(launch) && /http:\/\/(localhost|127\.0\.0\.1):\d+/.exec(read(launch))?.[0];

/** Also finds a version that has a name of its own, such as $(NetVersion) */
function frameworkOf(settings) {
  const value = /<TargetFrameworks?>\s*([^<;\s]+)/.exec(settings)?.[1];
  const name = /^\$\((\w+)\)$/.exec(value)?.[1];
  return name ? new RegExp(`<${name}>\\s*([^<;\\s]+)`).exec(settings)?.[1] : value;
}

/** Reads JSON with comments and with a comma after the last entry, as .NET does. */
function parseJson(text) {
  const keep = (_, string) => string ?? ''; // A comment sign in a string, as in "https://...", is no comment.
  return JSON.parse(text.replace(/("(?:\\.|[^"\\])*")|\/\/.*|\/\*[^]*?\*\//g, keep).replace(/("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g, keep));
}

/** The settings in a file of the API, as pairs such as "Mail:Url" and "https://..." */
function settingsIn(name) {
  const file = api && join(dirname(api), name);
  if (!file || !has(file)) return [];
  const flat = (value, path) => (value && typeof value === 'object' ? Object.entries(value).flatMap(([key, part]) => flat(part, [...path, key])) : [[path.join(':'), `${value ?? ''}`]]);
  try {
    return flat(parseJson(read(file)), []);
  } catch (error) {
    notes.push(`CHANGE: ${file} can't be read (${error.message}). Look for addresses in it yourself.`);
    return [];
  }
}

function isConnection([name, value]) {
  return value && (/^ConnectionStrings:|ConnectionString$/i.test(name) || /(^|;)\s*(server|data source|host)\s*=/i.test(value));
}

/** The full name of the setting that leads to the database */
function findConnection() {
  const code = [...cs].sort((a, b) => b.startsWith(`${dirname(api ?? '')}/`) - a.startsWith(`${dirname(api ?? '')}/`)).map(read);
  const first = pattern => code.map(text => pattern.exec(text)?.[1]).find(Boolean);
  const name = options.connection ?? first(/Use(?:SqlServer|Npgsql)\s*\([^;]*?GetConnectionString\("([^"]+)"\)/) ?? first(/GetConnectionString\("([^"]+)"\)/);
  if (name) return name.includes(':') ? name : `ConnectionStrings:${name}`;
  const all = [...settings, ...ownSettings].filter(isConnection);
  const databases = all.filter(([, value]) => /(^|;)\s*(database|initial catalog)\s*=/i.test(value));
  return [all, databases, all.filter(([key]) => /sql|database|db/i.test(key))].find(list => list.length === 1)?.[0][0];
}

/** A value of the same form that leads nowhere, or nothing if the setting is harmless. Names under ".invalid" never exist. */
function madeUp([name, value]) {
  if (!value || /^(Kestrel:|urls$|\$schema$)/i.test(name)) return undefined;
  if (/^AllowedHosts$/i.test(name)) return value === '*' ? undefined : '*'; // The tests call the API as "localhost".
  const topic = name.split(':').findLast(word => !/^(\d+|args|(base|service|server|api)?(url|uri|address|endpoint)|host|hostname|server|authority|instance|configuration|connectionstrings?|fullyqualifiednamespace|bootstrapservers|origins)$/i.test(word));
  const host = `${(topic ?? 'server').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.invalid`;
  for (const [pattern, form] of FORMS) {
    const match = pattern.exec(value);
    if (match) return form(host, ...match.slice(1));
  }
  const isAddress = /^(?=[\w.-]*[a-z])[\w.-]+:\d{2,5}(,|$)/i.test(value) || (/(host|hostname|servers?|smtp|namespace)$/i.test(name) && /^(?=.*[a-z])(?!true$|false$)[\w.-]+$/i.test(value));
  if (!isAddress && !isConnection([name, value])) return undefined;
  return /redis/i.test(name) || /,\s*(password|ssl|abortConnect)=/i.test(value) ? `${host}:6379,abortConnect=false` : host;
}

// What to do
const commands = [];
const writes = [];
const samples = []; // The generator adds a test that checks nothing.
const run = (command, ...args) => commands.push([command, ...args]);
// Git for Windows changes the line ends of a clone.
const template = file => readFileSync(join(assets, file), 'utf8').replaceAll('\r\n', '\n');
const write = (target, source, values = {}, adapt = text => text) => {
  let content = adapt(template(source));
  for (const [key, value] of Object.entries(values)) content = content.replaceAll(`__${key}__`, () => value);
  writes.push([target, content]);
};
const dotnetProject = (name, uses, packages) => {
  const project = `${tests}/${app}.${name}`;
  if (has(`${project}/${app}.${name}.csproj`)) return notes.push(`${project} exists already, so its project file stays as it is.`);
  samples.push(`${project}/UnitTest1.cs`);
  run('dotnet', 'new', 'xunit3', '--output', here(project), '--framework', framework ?? 'net10.0', ...(platform ? ['--command-line', 'mtp'] : ['--test-runner', 'vstest']));
  if (central) commands.push([moveVersions, `${project}/${app}.${name}.csproj`]);
  for (const use of uses) run('dotnet', 'add', here(project), 'reference', here(use));
  if (!newSdk) packages.unshift(['Microsoft.NET.Test.Sdk', VERSIONS['Microsoft.NET.Test.Sdk']]);
  for (const [name, version] of packages) run('dotnet', 'add', here(project), 'package', name, '--version', version);
  // Without the option, the SDK of .NET 11 fails to add a project that refers to one in the solution. .NET 9 doesn't know it.
  if (solution) run('dotnet', 'sln', here(solution), 'add', here(project), ...(newSdk ? ['--include-references', 'false'] : []));
};

/** With central package management, a project file names its packages and Directory.Packages.props their versions. */
function moveVersions(project) {
  const packages = [];
  writeFileSync(at(project), read(project).replace(/(<PackageReference Include="([^"]+)") Version="([^"]+)"/g, (_, start, name, version) => {
    packages.push([name, version]);
    return start;
  }));
  addVersions(packages);
}

function addVersions(packages) {
  const current = read(central);
  const missing = packages.filter(([name]) => !new RegExp(`Include="${name.replaceAll('.', '\\.')}"`, 'i').test(current));
  if (!missing.length) return;
  const lines = missing.map(([name, version]) => `    <PackageVersion Include="${name}" Version="${version}" />\n`).join('');
  const added = `  <ItemGroup>\n${lines}  </ItemGroup>\n</Project>\n`;
  writeFileSync(at(central), current.replace(/<\/Project>\s*$/, current.includes('\r\n') ? added.replaceAll('\n', '\r\n') : added));
}

/** Dapper, ADO.NET and stored procedures have no DbContext. The tests then use a connection of the database's driver. */
function withoutEntityFramework(fixture) {
  const changes = [
    ['using Microsoft.EntityFrameworkCore;\n', ''],
    ['using Microsoft.Extensions.Hosting;\n', 'using Microsoft.Extensions.Hosting;\nusing __Namespace__;\n'],
    [`        // The migrations create the database, so every run tests them too.
        await WithDatabaseAsync(db => db.Database.MigrateAsync());`, `        // CHANGE: the folder with the SQL files that create your real database. They run in the order of their names.
        // If the application uses DbUp, FluentMigrator or a .dacpac, call that here instead.
        await SqlDatabase.CreateAsync(connectionString, "__Scripts__");`],
    [/ {12}\/\/ Before EF Core creates.*\n.*Database\.Connection.*\n/, ''],
    ['a new DbContext', 'a new connection'],
    [/Func<__Context__, Task/g, 'Func<__Driver__Connection, Task'],
    [/ {8}await using var scope = Services\.CreateAsyncScope\(\);\n[\s\S]*?return await use\(db\);/, `        await using var db = new __Driver__Connection(connectionString);
        await db.OpenAsync();
        return await use(db);`],
    ['await WithDatabaseAsync(db => db.Database.EnsureDeletedAsync())', 'await SqlDatabase.DropAsync(connectionString)'],
  ];
  return changes.reduce((text, [from, to]) => {
    const changed = text.replace(from, () => to);
    if (changed === text) throw new Error(`ApiFixture.cs in assets/ has changed. This part is missing: ${from}`);
    return changed;
  }, fixture);
}

/** The folder that holds all SQL files which create a table */
function findScripts() {
  const folders = files.filter(file => /\.sql$/i.test(file) && /\bcreate\s+table\b/i.test(read(file))).map(file => dirname(file).split('/'));
  if (!folders.length) return undefined;
  const [first] = folders;
  const end = first.findIndex((part, index) => folders.some(folder => folder[index] !== part));
  return first.slice(0, end < 0 ? first.length : end).join('/') || '.';
}

const show = ([command, ...args]) => (command === moveVersions ? `(move the package versions of ${here(args[0])} to ${here(central)})` : [command, ...args].join(' '));

if (kinds.includes('unit') || kinds.includes('integration')) {
  if (!app) stop('No solution found. Give the name of the application with --app.');
  if (web.length > 1 && !options.api) stop(`There are several web projects. Choose one with --api: ${web.join(', ')}`);
  if (projects.some(project => dirname(project) === base)) {
    const [first] = projects.filter(project => dirname(project) === base);
    notes.push(`CHANGE: ${first} would compile the tests, because they are below its folder. Add this to its first PropertyGroup: <DefaultItemExcludes>$(DefaultItemExcludes);${here(tests)}/**</DefaultItemExcludes>`);
  }
  run('dotnet', 'new', 'install', 'xunit.v3.templates');
  let settings = template('dotnet/Directory.Build.props').replace(/(BannedApiAnalyzers" Version=")[^"]+/, (_, start) => start + VERSIONS['Microsoft.CodeAnalysis.BannedApiAnalyzers']);
  if (!platform) settings = settings.replace(/.*Extensions\.CodeCoverage.*\n/, '');
  if (central) settings = settings.replace(/ Version="[\d.]+"/g, '');
  const older = oldTests.filter(project => project.startsWith(`${tests}/`) && !project.startsWith(`${tests}/${app}.UnitTests/`) && !project.startsWith(`${tests}/${app}.IntegrationTests/`)).map(project => basename(project, '.csproj'));
  if (older.length) {
    settings = settings.replace('\n  <PropertyGroup>\n    <IsPackable>', `
  <PropertyGroup>
    <!-- These older projects don't follow the rules below yet. Remove a name when its project does. -->
    <OlderTests>;${older.join(';')};</OlderTests>
    <NewTests Condition="!\$(OlderTests.Contains(';\$(MSBuildProjectName);'))">true</NewTests>
  </PropertyGroup>

  <PropertyGroup Condition="'\$(NewTests)' == 'true'">
    <IsPackable>`).replace('\n  <ItemGroup>', `\n  <ItemGroup Condition="'\$(NewTests)' == 'true'">`);
    notes.push(`The rules for test code don't apply to the older projects: ${older.join(', ')}.`);
  }
  writes.push([`${tests}/Directory.Build.props`, settings]);
  write(`${tests}/BannedSymbols.txt`, 'dotnet/BannedSymbols.txt');
  if (!platform) notes.push('Older test projects or an older SDK need VSTest, so the new projects use it too.');
  else if (!globalJson.test?.runner) notes.push('global.json gets a new setting: Microsoft.Testing.Platform runs all .NET tests of this repository. Everyone needs the SDK of .NET 10 or newer for it.');
}
if (kinds.includes('unit')) {
  const domain = projects.filter(project => (!solution || hasProject(solution, project)) && /(^|[./])(Domain|Core|Application|Business\w*|Services?|Logic)\.csproj$/i.test(project) && !isTest(project));
  dotnetProject('UnitTests', domain.length ? domain : api ? [api] : [], [['NSubstitute', VERSIONS.NSubstitute]]);
}
if (kinds.includes('integration')) {
  if (!api) stop('No ASP.NET Core project found. Test a deployed API with the kind "e2e" instead.');
  if (!MVC_TESTING[framework]) stop(`${api} uses ${framework ?? 'an unknown version of .NET'}. The integration tests need ASP.NET Core 8 or newer.`);
  if (!context && !plainSql) stop(`Choose the DbContext with --context: ${contexts.map(({ name }) => name).join(', ')}`);
  if (databases.length > 1 && !database) stop(`There are several kinds of databases. Choose one with --database: ${databases.join(', ')}`);
  if (!['postgres', 'sqlserver'].includes(database)) {
    stop('This template needs PostgreSQL or SQL Server, and no driver for them was found. If a package of your own brings it, add --database postgres or --database sqlserver. For another database, use its Testcontainers module.');
  }
  const container = database === 'postgres' ? 'Testcontainers.PostgreSql' : 'Testcontainers.MsSql';
  dotnetProject('IntegrationTests', [api], [['Microsoft.AspNetCore.Mvc.Testing', MVC_TESTING[framework]], [container, VERSIONS[container]]]);
  const folder = `${tests}/${app}.IntegrationTests/Infrastructure`;
  // An older Program class is in a namespace. The Program of newer projects isn't.
  const start = cs.filter(file => file.startsWith(`${dirname(api)}/`) && /\bclass Program\b/.test(read(file)));
  const usings = [...new Set([context?.namespace, ...start.map(file => /namespace\s+([\w.]+)/.exec(read(file))?.[1])].filter(Boolean))].sort().map(name => `using ${name};\n`).join('');
  // Older applications use the driver from before .NET Core.
  const old = /System\.Data\.SqlClient/.test(allProjects) && !/EntityFrameworkCore\.SqlServer|Microsoft\.Data\.SqlClient/.test(allProjects);
  const driver = database === 'postgres' ? 'Npgsql' : old ? 'System.Data.SqlClient' : 'Microsoft.Data.SqlClient';
  const scripts = plainSql && findScripts();
  const isMain = ([name]) => name.toLowerCase() === connection?.toLowerCase();
  const replaced = [...settings].filter(setting => !isMain(setting)).map(setting => [setting[0], madeUp(setting)]).filter(([, value]) => value);
  const lines = replaced.map(([name, value]) => `            [${JSON.stringify(name)}] = ${JSON.stringify(value)},\n`).join('');
  const values = {
    App: app, Context: context?.name, Connection: connection ?? 'ConnectionStrings:Default', Usings: usings, Namespace: driver, Scripts: join(git('rev-parse', '--show-prefix').trim(), scripts || 'database'),
    Settings: lines && `            // The other addresses in appsettings.json. Nothing under ".invalid" exists, so the tests can't reach a real server.\n${lines}`,
    ...(database === 'postgres' ? { Driver: 'Npgsql', MainDatabase: 'postgres', Drop: 'drop database {NameOf(connectionString)} with (force)' }
      : { Driver: 'Sql', MainDatabase: 'master', Drop: 'alter database {NameOf(connectionString)} set single_user with rollback immediate; drop database {NameOf(connectionString)}' }),
  };
  write(`${folder}/ApiFixture.cs`, 'dotnet/ApiFixture.cs', values, plainSql ? withoutEntityFramework : undefined);
  write(`${folder}/DatabaseServer.cs`, `dotnet/DatabaseServer.${database}.cs`, values);
  if (plainSql) write(`${folder}/SqlDatabase.cs`, 'dotnet/SqlDatabase.cs', values);
  write(`${folder}/TestSignIn.cs`, 'dotnet/TestSignIn.cs', values);
  write(`${folder}/NoNetwork.cs`, 'dotnet/NoNetwork.cs', values);
  if (!connection) notes.push('CHANGE: the setting that leads to the database was not found. Run this again with --connection and its name, or correct the first setting in ApiFixture.cs.');
  if (replaced.length) notes.push(`ApiFixture.cs gives made-up values to these addresses of appsettings.json: ${some(replaced.map(([name]) => name))}.`);
  const missing = [...new Set([...[...settings].filter(([, value]) => !value), ...ownSettings]
    .filter(setting => !isMain(setting) && !/^(Logging|Serilog|Kestrel|AllowedHosts|DetailedErrors|urls|\$schema)(:|$)/i.test(setting[0])).map(([name]) => name.replace(/:\d+(:.*)?$/, '')))];
  if (missing.length) notes.push(`CHANGE: the tests have no value for these settings: ${some(missing)}. If the start needs them, add made-up ones in ApiFixture.cs.`);
  const databaseProject = files.find(file => file.endsWith('.sqlproj'));
  if (plainSql) {
    notes.push(`The tests create the database with SQL files and read it with SQL, because ${contexts.length ? 'you chose --context none' : 'there is no DbContext'}.`);
    if (databaseProject) notes.push(`CHANGE: ${databaseProject} describes the database. Its files depend on each other, so deploy its .dacpac in ApiFixture.cs instead of running them one by one.`);
    else if (!scripts) notes.push('CHANGE: no SQL file creates a table. Find out how the real database gets its tables, and correct InitializeAsync in ApiFixture.cs.');
  } else if (!cs.some(file => /:\s*Migration\b/.test(read(file)))) {
    notes.push(`CHANGE: there are no migrations. ${databaseProject || findScripts() ? `If ${databaseProject ?? `the SQL files in ${findScripts()}`} create your real database, run this again with --context none. If not, replace` : 'Replace'} MigrateAsync with EnsureCreatedAsync in ApiFixture.cs.`);
  }
  if (start.length ? !start.some(file => /\bpublic\s[\w ]*class Program\b/.test(read(file))) : /^net[89]\./.test(framework)) {
    notes.push(start.length ? `Make the class Program in ${start[0]} public, so that the tests can start the API.`
      : `Add this line at the end of ${dirname(api)}/Program.cs, so that the tests can start the API: public partial class Program { }`);
  }
}
if ((kinds.includes('web') || kinds.includes('e2e')) && angulars.length > 1 && !options.web) stop(`There are several Angular workspaces. Choose one with --web: ${angulars.join(', ')}`);
if (kinds.includes('web')) {
  if (!angular) stop('No angular.json found. Give the folder with --web.');
  const settings = read(join(angular, 'angular.json'));
  // A workspace with several projects has their sources in folders such as projects/shop/src.
  const apps = Object.values(parseJson(settings).projects ?? {}).filter(({ projectType, root }) => projectType === 'application' && !/e2e/.test(root)).sort((a, b) => a.root.length - b.root.length);
  const source = apps[0]?.sourceRoot ?? join(apps[0]?.root ?? '', 'src');
  write(join(angular, source, 'testing/page.ts'), 'web/src/testing/page.ts');
  if (apps.length > 1) notes.push(`The Angular workspace has ${apps.length} applications. The helper goes into ${join(angular, source)}. The others can import it from there.`);
  notes.push(/"runner":\s*"karma"|:karma"/.test(settings) ? 'Angular runs Karma: npx ng test --watch=false --browsers=ChromeHeadless'
    : /unit-test"/.test(settings) ? 'Angular runs Vitest: npx ng test --watch=false'
    : `CHANGE: angular.json has no tests with Vitest or Karma${/jest/.test(settings) ? ', but Jest' : ''}. Try testing/page.ts with one test first.`);
}
if (kinds.includes('e2e')) {
  const start = [
    api && ['api', `dotnet run --project ${base === '.' ? '../' : ''}${here(dirname(api))}`, base === '.' ? undefined : relative('e2e', base), `${apiUrl || 'http://localhost:5000'}/health`],
    angular && ['web', 'npm start', relative('e2e', angular), 'http://localhost:4200'],
  ].filter(Boolean).map(([name, command, cwd, url]) =>
    `        {\n          name: '${name}',\n          command: '${command}',\n${cwd ? `          cwd: '${cwd}',\n` : ''}          url: '${url}',\n          timeout: 120_000,\n          reuseExistingServer: !ci,\n        },`);
  const values = { WebUrl: angular ? 'http://localhost:4200' : apiUrl || 'http://localhost:5000', Servers: start.join('\n') };
  for (const file of ['package.json', 'tsconfig.json', 'eslint.config.mjs', 'playwright.config.ts', 'accounts.ts', 'fixtures.ts', 'tests/sign-in.setup.ts', 'tests/smoke.spec.ts']) {
    write(`e2e/${file}`, `e2e/${file}`, values);
  }
  write('e2e/.gitignore', 'e2e/gitignore');
  if (angular && has(join(angular, '.npmrc')) && !has('e2e/.npmrc')) notes.push(`${join(angular, '.npmrc')} names where packages come from. If that also applies to e2e, copy the file there first.`);
  run('npm', 'install', '--prefix', 'e2e');
  run('npm', 'exec', '--prefix', 'e2e', '--', 'playwright', 'install', 'chromium');
}

console.log(`Found: ${[app && `application ${app}`, api && `API ${api} (${framework})`,
  (contexts.length || databases.length || database) && `${plainSql ? 'plain SQL' : context?.name ?? `${contexts.length} DbContexts`} with ${database ?? (databases.join(' and ') || 'an unknown database')}`,
  angular !== undefined && `Angular in ${angular}`, `${oldTests.length} test projects`].filter(Boolean).join(', ')}`);
const shown = notes.length ? `\n\nNotes\n${notes.map(note => `  ${note}`).join('\n')}` : '';
if (!options.apply) {
  const [dotnet, npm] = [false, true].map(isNpm => commands.filter(([command]) => (command === 'npm') === isNpm).map(show));
  const elsewhere = base !== '.' && dotnet.length > 0;
  const lines = [...(elsewhere ? [`cd ${base}`] : []), ...dotnet, ...(elsewhere && npm.length ? [`cd ${here('.')}`] : []), ...npm];
  console.log(`\nCommands\n${lines.map(line => `  ${line}`).join('\n') || '  none'}`);
  console.log(`\nFiles\n${writes.map(([file]) => `  ${file}${has(file) ? '  (exists, stays as it is)' : ''}`).join('\n')}`);
  console.log(`${shown.slice(1)}\n\nNothing was changed. Run it again with --apply to do this.`);
  process.exit(0);
}

// The generators run before the files are written, because they need an empty folder. npm needs e2e/package.json first.
const execute = list => {
  for (const [command, ...args] of list) {
    if (command === moveVersions) {
      moveVersions(...args);
      continue;
    }
    const { status, stdout, stderr } = spawnSync(command, args, { cwd: command === 'dotnet' ? at(base) : options.folder, encoding: 'utf8', shell: command === 'npm' && process.platform === 'win32' });
    if (status !== 0) {
      stop(`\nThis command failed: ${command} ${args.join(' ')}\n${`${stdout}${stderr}`.trim().split('\n').slice(-15).join('\n')}
\nCorrect the cause. Then delete the new files, which "git status" shows, and run this again.`);
    }
  }
};
if (central && writes.some(([file]) => file === `${tests}/Directory.Build.props`)) {
  addVersions(Object.entries(VERSIONS).filter(([name]) => /Analyzers/.test(name) || (platform && /CodeCoverage/.test(name))));
}
execute(commands.filter(([command]) => command !== 'npm'));
for (const sample of samples) rmSync(at(sample), { force: true });
const written = writes.filter(([file]) => !has(file));
for (const [file, content] of written) {
  mkdirSync(dirname(at(file)), { recursive: true });
  writeFileSync(at(file), content);
}
execute(commands.filter(([command]) => command === 'npm'));
const todo = written.flatMap(([file, content]) => content.split('\n').flatMap((line, index) => (line.includes('CHANGE') ? [`  ${file}:${index + 1}  ${line.trim()}`] : [])));
console.log(`\nDone. ${written.length} file${written.length === 1 ? '' : 's'} written.${todo.length ? ` Adjust these lines:\n${todo.join('\n')}` : ''}${shown}`);
