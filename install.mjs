// Copies the kit into a repository. Also upgrades or removes a copy that was made earlier.
//
//   node install.mjs <repository>                    show what would change
//   node install.mjs <repository> --apply            make the changes
//   node install.mjs <repository> --keep <path>      leave this file or folder alone, now and in later upgrades
//   node install.mjs <repository> --remove --apply   take the kit out again
//
// A file that somebody changed is never overwritten or deleted.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const kit = path.dirname(fileURLToPath(import.meta.url));
const folders = ['.agents', '.github/agents', '.github/instructions', '.github/qa-kit', '.github/skills'];
const recordFile = '.github/qa-kit/installed.json';

/** The kit's own files. In a Git checkout, files that were never committed are left out. */
function kitFiles() {
  if (fs.existsSync(path.join(kit, '.git'))) {
    return execFileSync('git', ['-C', kit, 'ls-files', '-z', '--', ...folders], { encoding: 'utf8' })
      .split('\0').filter(Boolean);
  }
  return folders
    .flatMap(folder => fs.readdirSync(path.join(kit, folder), { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile())
    .map(entry => path.relative(kit, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
    .filter(file => !/(^|\/)(\.DS_Store$|__pycache__\/)/.test(file));
}

/** Identifies the content. Windows line endings don't count as a change. */
function fingerprint(root, file) {
  const text = fs.readFileSync(path.join(root, file), 'latin1').replaceAll('\r\n', '\n');
  return createHash('sha256').update(text, 'latin1').digest('hex');
}

/** What the repository has at this path now: a fingerprint, 'other' for a link or folder, or undefined. */
function current(target, file) {
  const parts = file.split('/');
  for (let i = 1; i <= parts.length; i++) {
    const stat = fs.lstatSync(path.join(target, ...parts.slice(0, i)), { throwIfNoEntry: false });
    if (!stat) return undefined;
    // Never follow a link, because it can lead out of the repository.
    if (i < parts.length ? !stat.isDirectory() : !stat.isFile()) return 'other';
  }
  return fingerprint(target, file);
}

/** What an earlier run installed. */
function readRecord(target) {
  try {
    const { keep, files } = JSON.parse(fs.readFileSync(path.join(target, recordFile), 'utf8'));
    if (Array.isArray(keep) && files instanceof Object) return { keep, files };
  } catch {}
  throw new Error(`${recordFile} is damaged, perhaps by a merge. Restore it with Git and try again.`);
}

function report(plan) {
  for (const [label, files] of Object.entries(plan)) {
    // A conflict needs the exact path. Everything else is shown once for each skill.
    const unit = file => label === 'conflict' ? file : file.split('/').slice(0, 3).join('/');
    for (const group of Object.values(Object.groupBy(files, unit))) {
      console.log(`  ${label.padEnd(9)} ${group.length > 1 ? `${unit(group[0])} (${group.length} files)` : group[0]}`);
    }
  }
}

function install() {
  const { values: options, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      apply: { type: 'boolean' },
      remove: { type: 'boolean' },
      keep: { type: 'string', multiple: true, default: [] },
    },
  });
  if (positionals.length !== 1) {
    throw new Error('Usage: node install.mjs <repository> [--apply] [--keep <path>] [--remove]');
  }
  const target = fs.realpathSync(positionals[0]);
  if (!fs.existsSync(path.join(target, '.git'))) throw new Error(`${target} isn't the top folder of a Git repository.`);
  if (target === fs.realpathSync(kit)) throw new Error('This is the kit itself. Name the repository that should get it.');

  const { version, repository } = JSON.parse(fs.readFileSync(path.join(kit, 'plugin.json'), 'utf8'));
  const plan = { new: [], changed: [], removed: [], conflict: [] };
  let record = { keep: [], files: {} };
  const recordState = current(target, recordFile);
  if (recordState === 'other') plan.conflict.push(recordFile);
  else if (recordState) record = readRecord(target);
  else if (options.remove) throw new Error(`Nothing to remove. ${target} has no ${recordFile}.`);
  // The record comes from the repository, so it may only name files in the kit's folders.
  const installed = Object.keys(record.files).filter(file =>
    path.posix.normalize(file) === file && folders.some(folder => file.startsWith(folder + '/')));
  const keep = [...new Set([...record.keep, ...options.keep.map(file => file.replaceAll('\\', '/').replace(/\/+$/, ''))])];
  const kept = file => keep.some(entry => file === entry || file.startsWith(entry + '/'));

  const wanted = Object.fromEntries((options.remove ? [] : kitFiles())
    .filter(file => !kept(file))
    .map(file => [file, fingerprint(kit, file)]));
  let unchanged = 0;
  for (const file of new Set([...Object.keys(wanted), ...installed])) {
    if (kept(file)) continue;
    const now = current(target, file);
    if (now === wanted[file]) unchanged += now ? 1 : 0;
    else if (!now) plan.new.push(file);
    else if (now !== record.files[file]) plan.conflict.push(file);
    else plan[file in wanted ? 'changed' : 'removed'].push(file);
  }

  console.log(`QA Copilot Kit ${version} in ${target}`);
  report(plan);
  console.log(`${plan.new.length} new, ${plan.changed.length} changed, ${plan.removed.length} removed, ${unchanged} unchanged`);
  if (plan.conflict.length) {
    throw new Error('Nothing was written. The files marked "conflict" have content that isn\'t from the kit.\n' +
      'Move them away, or leave them as they are with --keep <path>.');
  }
  if (!options.apply) return console.log('Nothing was written. Add --apply to make these changes.');

  for (const file of [...plan.new, ...plan.changed]) {
    fs.mkdirSync(path.dirname(path.join(target, file)), { recursive: true });
    fs.copyFileSync(path.join(kit, file), path.join(target, file));
  }
  for (const file of options.remove ? [...plan.removed, recordFile] : plan.removed) {
    fs.rmSync(path.join(target, file), { force: true });
    for (let folder = path.dirname(file); folder !== '.'; folder = path.dirname(folder)) {
      const full = path.join(target, folder);
      if (!fs.existsSync(full)) continue;
      if (fs.readdirSync(full).length) break;
      fs.rmdirSync(full);
    }
  }
  if (options.remove) return console.log('The kit was removed. Review the result with git status.');
  fs.mkdirSync(path.dirname(path.join(target, recordFile)), { recursive: true });
  fs.writeFileSync(path.join(target, recordFile),
    JSON.stringify({ kit: repository, version, keep, files: wanted }, null, 1) + '\n');
  console.log('Done. Review the files with git status and commit them. Then open .github/qa-kit/START.md.');
}

try {
  install();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
