// Shows what a mutation report means in a few lines. The report itself is far too long to read.
//
//     node survivors.mjs REPORT.json [REPORT.json ...] [--top 15] [--lowest 60]
//
// Works with the JSON reports of Stryker.NET and StrykerJS. A mutant is a small fault that Stryker put
// into the code. "Survived" means that every test still passed, so no test would notice that fault.
// Exit code: 0 done, 1 the result is useless or below --lowest, 2 wrong usage.
import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';

const options = { top: 15, lowest: 0 };
const reports = [];
for (let args = process.argv.slice(2); args.length; ) {
  const next = args.shift();
  if (next in { '--top': 1, '--lowest': 1 }) options[next.slice(2)] = Number(args.shift());
  else reports.push(next);
}
if (!reports.length || Object.values(options).some(Number.isNaN)) {
  console.error('Usage: node survivors.mjs REPORT.json [REPORT.json ...] [--top 15] [--lowest 60]');
  process.exit(2);
}

// A changed condition is usually a missing test. A changed text often isn't worth one.
const rank = ({ mutatorName }) =>
  /equality|conditional|logical|boolean|negate|relational/i.test(mutatorName) ? 0
  : /string|object|array|regex|initializer|interpolat/i.test(mutatorName) ? 2 : 1;
const short = text => {
  const line = text.replace(/\s+/g, ' ').trim();
  return line.length > 70 ? `${line.slice(0, 67)}...` : line;
};

const files = [];
const open = [];
for (const report of reports) {
  const { files: found, projectRoot = '.' } = JSON.parse(readFileSync(report, 'utf8'));
  for (const [path, { source, mutants }] of Object.entries(found)) {
    const name = relative(process.cwd(), resolve(projectRoot, path)).replaceAll('\\', '/');
    const lines = source.split('\n');
    const count = { caught: 0, survived: 0, untested: 0 };
    for (const mutant of mutants) {
      const kind = { Killed: 'caught', Timeout: 'caught', Survived: 'survived', NoCoverage: 'untested' }[mutant.status];
      if (!kind) continue; // Ignored, or the fault didn't compile
      count[kind]++;
      if (kind === 'caught') continue;
      const { start, end } = mutant.location;
      const before = start.line === end.line ? lines[start.line - 1].slice(start.column - 1, end.column - 1) : lines[start.line - 1];
      open.push({ kind, rank: rank(mutant), text: `${name}:${start.line}  ${short(before)}  ->  ${short(mutant.replacement || '(removed)')}` });
    }
    const all = count.caught + count.survived + count.untested;
    if (all) files.push({ name, all, score: (100 * count.caught) / all, ...count });
  }
}

const total = key => files.reduce((sum, file) => sum + file[key], 0);
if (!total('all')) {
  console.log('Blocked: the report has no tested mutants.');
  process.exit(1);
}
if (total('survived') && !total('caught')) {
  console.log(`Blocked: none of ${total('all')} faults was caught. Usually this means that Stryker couldn't run the tests, not that they are bad. Check its test runner.`);
  process.exit(1);
}
const score = (100 * total('caught')) / total('all');
console.log(`${score.toFixed(0)}% of ${total('all')} faults were caught. ${total('survived')} survived, ${total('untested')} are in code that no test runs.\n`);
for (const file of files.filter(f => f.score < 100).sort((a, b) => a.score - b.score).slice(0, options.top)) {
  console.log(`${file.score.toFixed(0).padStart(4)}%  ${file.name}  (${file.all - file.caught} of ${file.all} open)`);
}
for (const [kind, title] of [['survived', 'No test noticed'], ['untested', 'No test runs']]) {
  const list = open.filter(mutant => mutant.kind === kind).sort((a, b) => a.rank - b.rank);
  if (!list.length) continue;
  console.log(`\n${title}, conditions first:`);
  for (const mutant of list.slice(0, options.top)) console.log(`  ${mutant.text}`);
  if (list.length > options.top) console.log(`  ... and ${list.length - options.top} more. Use --top ${list.length} to see them.`);
}
if (score < options.lowest) {
  console.log(`\nBlocked: the score is below ${options.lowest}%.`);
  process.exit(1);
}
