// Keeps .agents/providers identical to the providers' own repositories.
//
//   node scripts/providers.mjs verify              offline check of every copy against its pin
//   node scripts/providers.mjs outdated            list skills with a newer version upstream
//   node scripts/providers.mjs update [skill ...]  copy the newest version and pin it
//   node scripts/providers.mjs restore [skill ...] copy the pinned version again
//
// To add a skill, add its provider, repository, path and license to .agents/providers.json, then run update.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const root = fileURLToPath(new URL('../', import.meta.url));
const lockFile = path.join(root, '.agents/providers.json');
export const lock = JSON.parse(fs.readFileSync(lockFile, 'utf8'));
export const skillFolder = name => path.join(root, '.agents/providers', name);

const gitHash = (type, body) =>
  createHash('sha1').update(`${type} ${body.length}\0`).update(body).digest();

function hashFolder(folder) {
  const sortKey = entry => Buffer.from(entry.isDirectory() ? entry.name + '/' : entry.name);
  const entries = fs.readdirSync(folder, { withFileTypes: true })
    .filter(entry => entry.name !== '.DS_Store')
    .sort((a, b) => Buffer.compare(sortKey(a), sortKey(b)));
  return gitHash('tree', Buffer.concat(entries.flatMap(entry => {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) return [Buffer.from(`40000 ${entry.name}\0`), hashFolder(full)];
    if (!entry.isFile()) throw new Error(`${full} is not a regular file`);
    return [Buffer.from(`100644 ${entry.name}\0`), gitHash('blob', fs.readFileSync(full))];
  })));
}

/** Git's own ID for a folder. Two folders share an ID only if every name and byte is the same. */
export const treeId = folder => hashFolder(folder).toString('hex');

const isClean = name => fs.existsSync(skillFolder(name)) && treeId(skillFolder(name)) === lock[name].tree;

/** Downloads the skills that share one repository and ref, then runs `use` for each of them. */
async function fromUpstream(repository, ref, names, use) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-provider-'));
  const git = async (...args) => (await promisify(execFile)('git', ['-C', temp, ...args])).stdout.trim();
  try {
    await git('init', '-q');
    // Ignore the provider's line-ending settings so the copy keeps its exact bytes.
    fs.writeFileSync(path.join(temp, '.git/info/attributes'), '* -text -ident -filter\n');
    await git('remote', 'add', 'origin', repository);
    await git('sparse-checkout', 'set', '--no-cone', ...names.map(name => `/${lock[name].path}/`));
    await git('fetch', '-q', '--depth=1', '--filter=blob:none', 'origin', ref);
    const commit = await git('rev-parse', 'FETCH_HEAD');
    for (const name of names) {
      const tree = await git('rev-parse', `FETCH_HEAD:${lock[name].path}`);
      console.log(`${name}: ${await use(name, {
        commit,
        tree,
        async copy() {
          await git('checkout', '-q', 'FETCH_HEAD');
          fs.rmSync(skillFolder(name), { recursive: true, force: true });
          fs.cpSync(path.join(temp, lock[name].path), skillFolder(name), { recursive: true });
          if (treeId(skillFolder(name)) !== tree) throw new Error(`${name} was not copied exactly. Skills with executable files aren't supported.`);
        },
      })}`);
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

async function eachUpstream(names, refOf, use) {
  const groups = Map.groupBy(names, name => `${lock[name].repository} ${refOf(name)}`);
  const results = await Promise.allSettled([...groups].map(([key, group]) =>
    fromUpstream(...key.split(' '), group, use)));
  const failures = results.filter(result => result.status === 'rejected');
  if (failures.length) throw new Error(failures.map(failure => failure.reason.message).join('\n'));
}

const newest = () => 'HEAD';
const pinned = name => lock[name].commit;

const commands = {
  verify(names) {
    for (const name of names) {
      const clean = isClean(name);
      if (!clean) process.exitCode = 1;
      console.log(`${name}: ${clean ? 'matches its pin'
        : 'DIFFERS from its pin. Run restore, or update to take a newer version.'}`);
    }
  },
  outdated: names => eachUpstream(names, newest, (name, { commit, tree }) =>
    tree === lock[name].tree ? 'up to date' : `newer version at ${commit}`),
  async update(names) {
    const edited = names.filter(name => fs.existsSync(skillFolder(name)) && !isClean(name));
    if (edited.length) throw new Error(`Local edits in ${edited.join(', ')}. Run restore first.`);
    await eachUpstream(names, newest, async (name, { commit, tree, copy }) => {
      if (tree === lock[name].tree && isClean(name)) return 'up to date';
      await copy();
      Object.assign(lock[name], { commit, tree });
      return `updated to ${commit}. Review the diff before you commit it.`;
    }).finally(() => fs.writeFileSync(lockFile, JSON.stringify(lock, null, 2) + '\n'));
  },
  restore: names => eachUpstream(names, pinned, async (name, { tree, copy }) => {
    if (tree !== lock[name].tree) throw new Error(`${name}: the pinned commit has a different tree`);
    await copy();
    return 'restored';
  }),
};

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const [command, ...names] = process.argv.slice(2);
  const unknown = names.filter(name => !Object.hasOwn(lock, name));
  try {
    if (unknown.length) throw new Error(`Unknown skill: ${unknown.join(', ')}`);
    if (!Object.hasOwn(commands, command ?? '')) {
      throw new Error('Usage: node scripts/providers.mjs verify|outdated|update|restore [skill ...]');
    }
    await commands[command](names.length ? names : Object.keys(lock));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
